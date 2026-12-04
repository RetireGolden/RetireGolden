# Security Scanning: SAST (Semgrep) + DAST (OWASP ZAP)

How RetireGolden's automated application-security scanning works and how it plugs into the
GitHub Actions / Azure Static Web Apps pipeline described in [ci-cd-and-deploy.md](ci-cd-and-deploy.md).

Two complementary, fully open-source scanners cover the pipeline:

- **Semgrep — SAST** (Static Application Security Testing): analyzes the **source code** without running it.
- **OWASP ZAP — DAST** (Dynamic Application Security Testing): scans the **running app** at an authorized
  same-repository PR preview URL.

Both **report every finding** but **gate (block) the merge only on high-severity issues**, so low/medium
noise never breaks the pipeline.

---

## At a glance

| | Semgrep (SAST) | OWASP ZAP (DAST) |
|---|---|---|
| Workflow | [`.github/workflows/semgrep.yml`](../../.github/workflows/semgrep.yml) | [`.github/workflows/zap.yml`](../../.github/workflows/zap.yml) (reusable) |
| What it inspects | Source code (static) | The deployed app (dynamic, black-box) |
| When it runs | Every `push` and `pull_request` to `main` | Only an authorized same-repository PR preview, after deploy; never production pushes |
| Target | The repo checkout | The PR preview/staging URL (read from CI/CD, see below) |
| Ruleset / scan | `p/default` (OSS, local) | Passive **baseline** scan (non-intrusive) |
| Reports everything to | `semgrep-sarif` workflow artifact; pushes to `main` also publish to code scanning | `zap-baseline-report` artifact (HTML/MD/JSON) + job log |
| **Blocks the merge on** | **ERROR**-severity findings only | **High-risk** alerts (`riskcode 3`) — or a missing `report_json.json`, which fails closed |
| Secrets required | None (pure OSS local scan) | None (built-in `GITHUB_TOKEN`) |
| Required status check | `Scan (p/default)` | `ZAP DAST / ZAP Baseline` |

---

## 1. SAST vs DAST — why both

They catch different classes of problems and are strongest together:

- **SAST (Semgrep)** reads the code and flags insecure patterns — injection sinks, dangerous APIs,
  hardcoded secrets, unsafe React patterns — early, before anything is deployed. It sees the code but
  not the running behavior.
- **DAST (ZAP)** drives the live, deployed app and observes real responses — missing security headers,
  cookie flags, information disclosure, XSS reflected at runtime. It sees behavior but not source.

Running both on each authorized same-repository PR gives coverage from both directions.

---

## 2. Semgrep (SAST)

**Workflow:** [`.github/workflows/semgrep.yml`](../../.github/workflows/semgrep.yml)

- **Triggers** on `push` and `pull_request` to `main`.
- Runs the Semgrep CLI on a `setup-python` runner. The workflow installs the exact
  `semgrep==1.186.0` pin directly rather than executing dependency input from the checked-out tree.
  `.github/requirements.txt` is only the Dependabot update marker. Its automated PR is expected to
  wait for the inline workflow pin and this guide to be aligned on the same branch; a contract test
  requires all three values to match.
- Uses the **`p/default`** ruleset — Semgrep's curated, low-false-positive set. This is a **purely local,
  open-source** scan: no Semgrep account or token is involved. Note that the ruleset itself is *not*
  pinned: `p/default` is fetched from the registry at scan time, so an upstream rule change can still
  alter this check's findings with no repo change. Pinning it would mean vendoring the rules, which
  this repo does not do today.

**Two-phase behavior (report, then gate):**

1. **Report** — `semgrep scan --config=p/default --sarif --output=semgrep.sarif` runs without `--error`,
   so it exits `0` regardless of findings. The SARIF is uploaded as the **`semgrep-sarif`** build artifact.
   The pull-request job keeps read-only repository permissions and does not publish to code scanning.
   On a push to `main`, a separate job downloads that artifact and publishes it with
   `security-events: write`; it never runs for a pull-request event.
2. **Gate** — a final step re-runs scoped to high severity:
   `semgrep scan --config=p/default --severity=ERROR --error`. `--error` makes the job (and therefore the
   required check) fail **only when an ERROR-severity finding exists**. WARNING/INFO findings remain
   visible in the report but do not block.

---

## 3. OWASP ZAP (DAST)

**Workflow:** [`.github/workflows/zap.yml`](../../.github/workflows/zap.yml) — a **reusable** workflow
(`workflow_call`), also runnable manually (`workflow_dispatch`).

- **How it's invoked:** the trusted default-branch Azure controller calls it from a PR-only `dast` job
  *after* an authorized same-repository preview deploy completes (see §4), then publishes the exact-head
  required check. It can also be run on demand from **Actions → OWASP ZAP
  DAST → Run workflow** against any URL.
- **Target — read from CI/CD, never hardcoded:** the `dast` job passes
  `target_url: ${{ needs.deploy_preview.outputs.preview_url }}`, which is wired to the controller deploy step's
  **`static_web_app_url`** output. Azure creates a fresh per-PR preview environment (e.g.
  `https://calm-forest-xxxxxxxxx-<PR#>.<region>.azurestaticapps.net`), and that URL changes per PR — so it
  must be read dynamically, which this does.
- **Scan type:** the **baseline** scan — passive only, non-intrusive, safe to run against a live
  environment, and fast.

**Two-phase behavior (report, then gate):**

1. **Report** — the action runs with `fail_action: false`, so the scan never fails on its own (otherwise it
   would block on Low/Informational noise like missing headers). It writes `report_json.json`,
   `report_md.md`, and `report_html.html` to the workspace and uploads them as the
   **`zap-baseline-report`** artifact. (`allow_issue_writing` is off — review via the artifact.)
2. **Gate** — a follow-up step parses `report_json.json` and fails the job when a High-risk alert is
   present (`riskcode == "3"`). Low/Medium/Informational alerts are reported but never block. Because the
   artifact is uploaded before the gate runs, the full report stays available for review even when the gate
   fails.

   The gate also **fails closed on a missing report**: because phase 1 never fails on its own, this step
   is the entire enforcement of the required check, so a run that produced no `report_json.json` — the
   scan crashed, the target never came up — exits `1` rather than warning and passing. A red gate with
   "report not found" in the log means the scan did not happen; go read the `dast` job log rather than
   the (absent) report.

---

## 4. How it fits the CI/CD pipeline

The base pipeline is the Azure Static Web Apps source workflow
([`azure-static-web-apps-retiregolden.yml`](../../.github/workflows/azure-static-web-apps-retiregolden.yml))
plus its trusted default-branch deployment owner
([`azure-static-web-apps-controller.yml`](../../.github/workflows/azure-static-web-apps-controller.yml)):
`authorize` releases `lint`, three coverage shards (aggregated as required check `test`), `e2e`, and
`build` in parallel; the controller accepts the successful source run and exact `dist` artifact. The security scanners attach like this:

- **Semgrep** is an **independent workflow** that runs in parallel on pushes to `main` and PRs targeting `main` —
  it needs no deployment.
- **ZAP** is wired into the controller `dast` job. The controller downloads the exact `dist` artifact,
  rechecks live authorization, deploys a named preview, invokes `zap.yml`, and publishes the required context
  on the source head. It is **PR-only** (it does not run on push-to-`main`/production) and runs **after** deploy, so
  it can never affect or roll back the deployment.

Current source-workflow and controller layout:

```mermaid
flowchart TD
    PR([Pull request → main]) --> SEM[Semgrep SAST<br/>semgrep.yml]
    PR --> AUTH[authorize]
    AUTH --> LINT[lint]
    AUTH --> SHARDS[three coverage shards]
    AUTH --> E2E[e2e]
    AUTH --> BUILD[build]
    SHARDS --> TEST[aggregate test]
    LINT --> SOURCE[successful source run]
    TEST --> SOURCE
    E2E --> SOURCE
    BUILD --> SOURCE
    SOURCE --> DEPLOY[controller deploy → named PR preview]
    DEPLOY --> DAST[ZAP DAST baseline<br/>zap.yml]

    SEM --> SGATE{ERROR-severity<br/>finding?}
    DAST --> ZGATE{High-risk<br/>alert?}
    SGATE -- yes --> BLOCK[Required check fails → merge blocked]
    ZGATE -- yes --> BLOCK
    SGATE -- no --> OK[Checks green]
    ZGATE -- no --> OK
```

The source workflow ends at the `dist` artifact. The trusted default-branch controller
rechecks the live head, deploys the named preview, runs the same reusable ZAP workflow, and publishes the
explicit exact-head `ZAP DAST / ZAP Baseline` check. A later source run may replace an earlier result; an
older controller run cannot overwrite a newer successful result.

`authorize`, `lint`, the three coverage shards, `test`, `e2e`, and `build` are jobs in the Azure source
workflow. Preview deploy, `dast`, and exact-head ZAP publication are controller jobs; Semgrep is separate.

---

## 5. Gating & branch protection

A red check only blocks a merge if it is a **required status check**. After the
OpenRouter cutover, the repo's **"Main Guard"** ruleset (applies to the default
branch) requires all four contexts:

- `Scan (p/default)` (Semgrep job)
- `authorize` (Azure authorization gate)
- `ZAP DAST / ZAP Baseline` (the exact-head check published by the default-branch controller)
- `review / openrouter-first-pass-gate` (independent OpenRouter full-PR review)

Configuration: `strict` policy is **off** (PRs don't need to be rebased before merging, to keep friction
low), enforcement is **active**, and the existing PR-review requirement and admin bypass are preserved.

Net effect: a PR is blocked when Semgrep finds an **ERROR** issue, ZAP finds a
**High-risk** alert, OpenRouter has not published a usable full-PR first-pass
review, or an explicitly requested CI path fails live authorization. Low/medium/informational
security findings are surfaced but never block.

> [!NOTE]
> **Authorization gate.** For pushes to `main` and PRs targeting `main`, **Semgrep always runs** (cheap scan,
> real required-check result), while ZAP runs only after live exact-head `run-ci` + trusted-clean-review
> authorization and a successful preview deploy. For an unauthorized source run, the controller publishes a failed exact-head
> ZAP context instead of starting a preview or scan, while the broker-classified expensive jobs stay skipped. For manual recovery or a same-repository Dependabot PR,
> apply `run-ci`, then rerun the existing exact-head Azure workflow; the label alone does not start CI. See
> [Label-gated PR CI](ci-cd-and-deploy.md#label-gated-pr-ci). A temporary allowlist can admit a listed PR's
> size-only partial review in place of a clean review; see
> [Temporary size-only partial exception](ci-cd-and-deploy.md#temporary-size-only-partial-exception). The list
> is empty now that #880 (its only entry) has merged; the mechanism is retained for future
> maintainer-approved entries, each removed after its PR merges.

> [!WARNING]
> **Renaming coupling.** The required checks are keyed to **job/display names**. If you rename the Semgrep
> job (`Scan (p/default)`), the controller-published ZAP context, the OpenRouter caller job (`review`), or its reusable gate
> (`openrouter-first-pass-gate`), you must update the "Main Guard" ruleset's
> required-check contexts to match — otherwise every merge to `main` will block
> forever, waiting on a check that never reports under the old name.

---

## 6. Where to find results

| | Location |
|---|---|
| Semgrep findings | Actions run → **Artifacts → `semgrep-sarif`**; pushes to `main` also publish the SARIF to **Security → Code scanning** |
| ZAP findings | Actions run → **Artifacts → `zap-baseline-report`** (open `report_html.html`); the `dast` job log lists every rule `PASS`/`WARN`/`FAIL` and the High-risk gate result |

---

## 7. Configuration & secrets

**No new secrets are required.** Semgrep runs fully local (no token); ZAP uses the built-in
`GITHUB_TOKEN`; the Azure deploy continues to use the existing `AZURE_STATIC_WEB_APPS_API_TOKEN`.

- **Optional — Semgrep dashboard:** to send results to Semgrep Cloud (managed rules, triage UI), add a
  `SEMGREP_APP_TOKEN` repo secret and switch the scan command to `semgrep ci`. Not needed for the
  OSS-local setup.
- **Code scanning publication:** the pull-request scan intentionally keeps only read access. The companion
  publisher runs only for pushes to `main`, downloads that run's SARIF artifact, and holds the write permission.

---

## 8. Running & extending

- **Run ZAP manually:** Actions → **OWASP ZAP DAST** → **Run workflow**, providing a `target_url` (handy for
  scanning production or an arbitrary environment).
- **Tune Semgrep coverage:** add rulesets to `--config` (e.g. `p/security-audit`, language packs), or change
  the gate threshold by editing the `--severity` value in the gate step.
- **Tune ZAP signal:** add a `.zap/rules.tsv` file to set specific rules to `WARN`/`IGNORE`/`FAIL` — the
  baseline action does **not** auto-discover this file, so you must also point the action at it by adding
  `rules_file_name: .zap/rules.tsv` to the `zaproxy/action-baseline` step in
  [`zap.yml`](../../.github/workflows/zap.yml). Or change the `riskcode` threshold in the gate step
  (`3` = High, `2` = Medium, …).
- **Scan production too:** add a `push`-triggered job that calls `zap.yml` with the production URL
  (`https://retiregolden.app/`) for a post-merge smoke scan. (Intentionally omitted today — the
  goal is to catch issues on the PR preview *before* approval.)

---

## 9. Troubleshooting

| Symptom | Likely cause / fix |
|---|---|
| A required check sits on "Expected — waiting for status to be reported" and the PR can't merge | A job was renamed but the ruleset context wasn't updated (see §5 warning). Realign the names. |
| ZAP scans an empty/wrong URL | The controller's `deploy_preview` output was empty or stale; confirm that job deployed the exact-head named preview and passed its URL to `dast`. |
| Pull-request Semgrep results are not shown in code scanning | The pull-request job is read-only; use the `semgrep-sarif` artifact. Pushes to `main` publish there separately. |
| ZAP gate fails but you expected a pass | Open `report_html.html` in the `zap-baseline-report` artifact and look for **High** risk alerts; the `dast` job log prints which alert(s) tripped the gate. |

---

## References

- Pipeline basics: [ci-cd-and-deploy.md](ci-cd-and-deploy.md)
- Workflows: [`semgrep.yml`](../../.github/workflows/semgrep.yml) · [`zap.yml`](../../.github/workflows/zap.yml) · [`azure-static-web-apps-retiregolden.yml`](../../.github/workflows/azure-static-web-apps-retiregolden.yml) · [`azure-static-web-apps-controller.yml`](../../.github/workflows/azure-static-web-apps-controller.yml)
- [Semgrep — GitHub Actions](https://semgrep.dev/docs/semgrep-ci/sample-ci-configs) · [`p/default` ruleset](https://semgrep.dev/p/default)
- [OWASP ZAP Baseline Scan](https://www.zaproxy.org/docs/docker/baseline-scan/) · [`zaproxy/action-baseline`](https://github.com/zaproxy/action-baseline)
- [Azure SWA preview environments](https://learn.microsoft.com/en-us/azure/static-web-apps/preview-environments) · [GitHub repository rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/about-rulesets)
