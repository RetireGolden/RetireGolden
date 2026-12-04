/**
 * Shared CI predicates and API authorization helpers.
 * Review bodies are parsed as data only; the ledger payload is never executed.
 */

export const CI_ACCELERATION_HELPER_PATH = '.github/scripts/ci-acceleration.mjs'
export const REVIEW_LEDGER_MARKER_PREFIX = '<!-- openrouter-review-ledger:v1:'
export const REVIEW_LEDGER_HEADING = '## OpenRouter pull-request review'
export const TRUSTED_REVIEW_AUTHOR = 'github-actions[bot]'
export const TRUSTED_REVIEW_AUTHOR_ID = 41898282
export const TRUSTED_REVIEW_AUTHOR_TYPE = 'Bot'
export const DEPENDABOT_LOGIN = 'dependabot[bot]'
export const TRUSTED_REVIEW_WORKFLOW_ID = 341686683
export const TRUSTED_OPENROUTER_CALLER_PATH = '.github/workflows/openrouter-code-review.yml'
export const TRUSTED_RECOVERY_WORKFLOW_PATH = '.github/workflows/openrouter-review-recovery.yml'
export const TRUSTED_RECOVERY_WORKFLOW_BLOB_SHA = 'b75512aeaa05369a7fc6595d54764bdedd8da903'
export const TRUSTED_REUSABLE_REVIEW_WORKFLOW =
  'RetireGolden/.github/.github/workflows/openrouter-code-review.yml@cb192b3e6ae8f12cb7081a0b6a3de95098d4ffaf'
export const TRUSTED_REUSABLE_REVIEW_WORKFLOW_SHA = 'cb192b3e6ae8f12cb7081a0b6a3de95098d4ffaf'
export const TRUSTED_PROFILE_CONSUMER_OWNER = 'RetireGolden'
export const TRUSTED_PROFILE_CONSUMER_REPO = '.github'
export const TRUSTED_PROFILE_CONSUMER_PATH = 'scripts/profile_consumer.mjs'
export const PROFILE_CONSUMER_MAX_BYTES = 128 * 1024
export const TRUSTED_LEGACY_AZURE_SOURCE_WORKFLOW_BLOB_SHA =
  '6312c24c51dc70786cae31734f68bb5ec7a87918'
// A controller-staging PR may add the exact blob for one planned source-workflow
// follow-up. Remove the entry after that source change reaches the default branch.
export const TRUSTED_STAGED_AZURE_SOURCE_WORKFLOW_BLOB_SHAS = new Set()
// Temporary, maintainer-accepted CI authorization for a PR whose only review
// gap is a size-truncated OpenRouter diff. Remove each entry after its PR merges.
// Empty since #880 merged; the mechanism stays available for future entries.
export const SIZE_PARTIAL_CI_EXCEPTIONS = Object.freeze([])
export const OPENROUTER_FIRST_PASS_STATUS_CONTEXT = 'openrouter-first-pass'
// Written by the first-pass gate when it carries an ancestor review onto a new head.
export const OPENROUTER_FIRST_PASS_CARRIED_FORWARD_DESCRIPTION = 'OpenRouter first-pass completed; carried forward'
/** Primary ledger producer: openrouter-pr-review-action@0d6a05e41616281368c1f6bb7fb5a47ddf41375d. */
const LEDGER_FINDING_ID_RE = /^r\p{Decimal_Number}{1,3}-\p{Decimal_Number}{1,3}$/u
// Mirrors Python str.strip(); U+FEFF (BOM) is not whitespace there (schema.py valid_review_path).
const PYTHON_STRIP_RE = /^[\t-\r\u001C-\u0020\u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]+|[\t-\r\u001C-\u0020\u0085\u00A0\u1680\u2000-\u200A\u2028\u2029\u202F\u205F\u3000]+$/gu
const LEDGER_SEVERITIES = new Set(['bug', 'risk', 'nit'])
const LEDGER_MAX_TITLE = 300
const LEDGER_MAX_EVIDENCE = 616
const LEDGER_MAX_MODELS = 8
const LEDGER_MAX_FILE = 500
export const EXPENSIVE_AZURE_JOB_NAMES = new Set([
  'lint',
  'test engine',
  'test planner-ui',
  'test web',
  'test',
  'e2e',
  'build',
])
export const REQUIRED_EXPENSIVE_AZURE_JOB_NAMES = new Set([
  'lint',
  'test engine',
  'test planner-ui',
  'test web',
  'test',
  'e2e',
  'build',
])
export const REQUIRED_AZURE_CONTROLLER_JOB_NAMES = new Set([
  'authorize',
  'lint',
  'test',
  'e2e',
  'build',
])

export function classifyAzureControllerSourceJobs(jobs, runConclusion) {
  const legacy = jobs.some((job) => job?.name === 'deploy')
  const conclusions = new Map(jobs.map((job) => [job?.name, job?.conclusion]))
  const failed = [...REQUIRED_AZURE_CONTROLLER_JOB_NAMES]
    .filter((name) => conclusions.get(name) !== 'success')
  return {
    legacy,
    failed,
    ready: !legacy && runConclusion === 'success' && failed.length === 0,
  }
}

export function azureControllerPrResultSuccess({
  newerConclusion,
  legacyResult,
  legacyGateSuccess,
  sourceReady,
  deployResult,
  dastResult,
}) {
  if (newerConclusion !== undefined) return newerConclusion === 'success'
  if (legacyResult) return legacyGateSuccess
  return sourceReady && deployResult === 'success' && dastResult === 'success'
}

export function azureSourceWorkflowBlobAllowed(
  headFile,
  defaultBranchFile,
  legacyBackstop = false,
  stagedBlobShas = TRUSTED_STAGED_AZURE_SOURCE_WORKFLOW_BLOB_SHAS,
) {
  if (workflowBlobMatchesDefaultBranch(headFile, defaultBranchFile)) return true
  if (headFile?.data?.type !== 'file' || typeof headFile.data.sha !== 'string') return false
  if (stagedBlobShas.has(headFile.data.sha)) return true
  return legacyBackstop && headFile.data.sha === TRUSTED_LEGACY_AZURE_SOURCE_WORKFLOW_BLOB_SHA
}

export function azureSourceCheckExternalId(runId, runAttempt) {
  if (!Number.isSafeInteger(runId) || runId <= 0 ||
      !Number.isSafeInteger(runAttempt) || runAttempt <= 0) {
    throw new Error('source run identity must use positive integers')
  }
  return `azure-source:${runId}:${runAttempt}`
}

export function azureSourceCheckIsNewer(check, runId, runAttempt) {
  if (typeof check?.external_id !== 'string') return false
  const match = /^azure-source:(\d+):(\d+)$/.exec(check.external_id)
  if (!match) return false
  const checkRunId = Number(match[1])
  const checkAttempt = Number(match[2])
  return checkRunId > runId || (checkRunId === runId && checkAttempt > runAttempt)
}

export function newestAzureSourceCheck(checks) {
  let newest
  let newestRunId = 0
  let newestAttempt = 0
  for (const check of checks ?? []) {
    if (check?.status !== 'completed' || !['success', 'failure'].includes(check?.conclusion) ||
        typeof check?.external_id !== 'string') continue
    const match = /^azure-source:(\d+):(\d+)$/.exec(check.external_id)
    if (!match) continue
    const runId = Number(match[1])
    const runAttempt = Number(match[2])
    if (!newest || runId > newestRunId || (runId === newestRunId && runAttempt > newestAttempt)) {
      newest = check
      newestRunId = runId
      newestAttempt = runAttempt
    }
  }
  return newest
}

export function sourceWorkflowHasLegacyClose(source) {
  return typeof source === 'string' && /^  close_pull_request:\s*$/m.test(source)
}

export function sourceWorkflowHasLegacyDeploy(source) {
  return typeof source === 'string' && /^  deploy:\s*$/m.test(source)
}

export function previewDeploymentSkipReason(
  pullRequest,
  { repository, defaultBranch, expectedHeadSha },
) {
  if (pullRequest?.state !== 'open') return 'pull request is not open'
  if (pullRequest?.head?.sha !== expectedHeadSha) return 'pull request head changed'
  if (pullRequest?.head?.repo?.full_name !== repository?.full_name) {
    return 'pull request is not from this repository'
  }
  if (pullRequest?.base?.ref !== defaultBranch) return 'pull request no longer targets the default branch'
  if (!pullRequest?.labels?.some((label) => label?.name === 'run-ci')) return 'run-ci label is absent'
  return undefined
}

export function productionDeploymentSkipReason(liveHeadSha, expectedHeadSha) {
  return liveHeadSha === expectedHeadSha
    ? undefined
    : 'a newer default-branch commit superseded this production run'
}

function codepointLength(value) {
  return Array.from(value).length
}

function pythonStrip(value) {
  return value.replace(PYTHON_STRIP_RE, '')
}

function posixPathParts(path) {
  const parts = []
  for (const segment of path.split('/')) {
    if (segment === '' || segment === '.') continue
    parts.push(segment)
  }
  return parts
}

function validFindingId(ident) {
  const match = LEDGER_FINDING_ID_RE.exec(ident)
  return match !== null && match[0] === ident
}

function validReviewPath(value) {
  const path = pythonStrip(value)
  if (!path || codepointLength(path) > LEDGER_MAX_FILE) return false
  if (path.includes('\\') || path.includes('`')) return false
  for (const character of path) {
    const code = character.codePointAt(0)
    if (code < 32 || code === 127) return false
  }
  if (path.startsWith('/')) return false
  return posixPathParts(path).every((part) => part !== '..')
}

function isValidLedgerFinding(item) {
  if (item === null || typeof item !== 'object' || Array.isArray(item)) return false
  const { id: ident, sev: severity, file: fileValue, line, title, ev: evidence, st: status, m: models } = item
  if (typeof ident !== 'string' || !validFindingId(ident)) return false
  if (!LEDGER_SEVERITIES.has(severity)) return false
  if (fileValue !== undefined && fileValue !== null &&
    (typeof fileValue !== 'string' || !validReviewPath(fileValue))) return false
  if (line !== undefined && line !== null &&
    (typeof line === 'boolean' || !Number.isInteger(line) || line <= 0)) return false
  if (typeof title !== 'string' || !pythonStrip(title) || codepointLength(title) > LEDGER_MAX_TITLE) return false
  if (typeof evidence !== 'string' || codepointLength(evidence) > LEDGER_MAX_EVIDENCE) return false
  if (status !== 'open' && status !== 'disputed') return false
  if (!Array.isArray(models) || models.length > LEDGER_MAX_MODELS) return false
  return models.every((model) => typeof model === 'string' && codepointLength(model) <= 100)
}

function decodeLedgerPayload(encoded) {
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(encoded)) {
    return undefined
  }
  try {
    const decoded = Buffer.from(encoded, 'base64').toString('utf8')
    if (Buffer.from(decoded, 'utf8').toString('base64') !== encoded) return undefined
    const payload = JSON.parse(decoded)
    return payload !== null && typeof payload === 'object' && !Array.isArray(payload) ? payload : undefined
  } catch {
    return undefined
  }
}

function trustedLedger(body, { repository, pullNumber, headSha, workflowRunUrls }) {
  const lines = body.split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  const marker = /^<!-- openrouter-review-ledger:v1:([A-Za-z0-9+/=]+) -->$/.exec(lines[1] ?? '')
  const payload = marker && decodeLedgerPayload(marker[1])

  const verdict = /^\*\*Verdict:\*\* `(clean|issues)`$/.exec(lines[3] ?? '')?.[1]
  // Producer: openrouter-pr-review-action@0d6a05e41616281368c1f6bb7fb5a47ddf41375d
  // apply_round drops fixed entries; clean means zero open findings (_decode_finding shape).
  const cleanFindings =
    Array.isArray(payload?.findings) &&
    payload.findings.every((finding) => isValidLedgerFinding(finding) && finding.st === 'disputed')
  const validPayload =
    payload?.lv === 1 &&
    payload.repo === repository.full_name &&
    payload.pr === pullNumber &&
    payload.sha === headSha &&
    typeof payload.gen === 'string' && /^[a-f0-9]{12}$/.test(payload.gen) &&
    Number.isSafeInteger(payload.round) && payload.round > 0 &&
    Array.isArray(payload.findings) &&
    ((verdict === 'clean' && cleanFindings) ||
      (verdict === 'issues' && payload.findings.length > 0))

  return (
    lines[0] === REVIEW_LEDGER_HEADING &&
    lines[2] === '' &&
    verdict !== undefined &&
    lines[4]?.startsWith('**Scope:** `') &&
    lines[5]?.startsWith('**Mode:** `') &&
    lines[6] === `**Commit:** \`${headSha}\`` &&
    workflowRunUrls.some((url) => lines.at(-1) === `[Workflow run](${url})`) &&
    validPayload
  ) ? { verdict, workflowUrl: lines.at(-1) } : undefined
}

export function workflowRunUrl(owner, repo, runId) {
  return `https://github.com/${owner}/${repo}/actions/runs/${runId}`
}

export function parseWorkflowRunIdFromUrl(url) {
  const match = /^https:\/\/github\.com\/[^/]+\/[^/]+\/actions\/runs\/(\d+)$/.exec(url)
  return match ? Number(match[1]) : undefined
}

export function newestWorkflowRun(runs) {
  return [...runs].sort((left, right) => {
    for (const [leftValue, rightValue] of [
      [Date.parse(left.created_at ?? '') || -Infinity, Date.parse(right.created_at ?? '') || -Infinity],
      [Number.isSafeInteger(left.run_number) ? left.run_number : -Infinity, Number.isSafeInteger(right.run_number) ? right.run_number : -Infinity],
      [Number.isSafeInteger(left.run_attempt) ? left.run_attempt : -Infinity, Number.isSafeInteger(right.run_attempt) ? right.run_attempt : -Infinity],
      [Number.isSafeInteger(left.id) ? left.id : -Infinity, Number.isSafeInteger(right.id) ? right.id : -Infinity],
    ]) {
      if (leftValue !== rightValue) return rightValue > leftValue ? 1 : -1
    }
    return 0
  })[0]
}

export function exactHeadBotReview(review, headSha) {
  return review.user?.login === TRUSTED_REVIEW_AUTHOR &&
    review.user?.id === TRUSTED_REVIEW_AUTHOR_ID &&
    review.user?.type === TRUSTED_REVIEW_AUTHOR_TYPE &&
    typeof review.commit_id === 'string' &&
    review.commit_id === headSha
}

export function reviewReferencesAuthoritativeRun(review, workflowRunUrl) {
  const body = typeof review.body === 'string' ? review.body : ''
  return body.includes(`[Workflow run](${workflowRunUrl})`)
}

export function findTrustedCleanReview(reviews, context) {
  const workflowRunUrls = context.workflowRunUrl
    ? [context.workflowRunUrl]
    : (context.workflowRunUrls ?? [])
  if (workflowRunUrls.length === 0 || workflowRunUrls.some((url) => typeof url !== 'string')) return undefined

  const latest = reviews.reduce((newest, review, index) => {
    if (!exactHeadBotReview(review, context.headSha) ||
      !workflowRunUrls.some((url) => reviewReferencesAuthoritativeRun(review, url))) return newest
    const candidate = { review, index }
    if (!newest) return candidate
    const newestTime = Date.parse(newest.review.submitted_at ?? '') || -Infinity
    const candidateTime = Date.parse(candidate.review.submitted_at ?? '') || -Infinity
    if (candidateTime !== newestTime) return candidateTime > newestTime ? candidate : newest
    const newestId = newest.review.id ?? -Infinity
    const candidateId = candidate.review.id ?? -Infinity
    return candidateId > newestId || (candidateId === newestId && candidate.index > newest.index)
      ? candidate
      : newest
  }, undefined)
  if (!latest) return undefined

  const ledger = latest.review.state === 'COMMENTED' &&
    trustedLedger(typeof latest.review.body === 'string' ? latest.review.body : '', {
      ...context,
      workflowRunUrls,
    })
  return ledger?.verdict === 'clean' ? latest.review : undefined
}

function trustedOpenRouterRunProvenance(workflowRun, repository) {
  if (workflowRun.workflow_id !== TRUSTED_REVIEW_WORKFLOW_ID) {
    return 'workflow run id is not the trusted OpenRouter workflow'
  }
  // Run names are presentation data; workflow ID, path and pinned source establish trust.
  if (workflowRun.path !== TRUSTED_OPENROUTER_CALLER_PATH) {
    return 'workflow run path is not the trusted OpenRouter caller'
  }
  if (!Array.isArray(workflowRun.referenced_workflows) || !workflowRun.referenced_workflows.some(
    (workflow) => workflow?.path === TRUSTED_REUSABLE_REVIEW_WORKFLOW &&
      workflow?.sha === TRUSTED_REUSABLE_REVIEW_WORKFLOW_SHA,
  )) {
    return 'workflow run does not reference the trusted reusable OpenRouter workflow'
  }
  if (workflowRun.head_repository?.full_name !== repository.full_name) {
    return 'review run head repository is not the trusted repository'
  }
  return undefined
}

export function reviewRunSkipReason(workflowRun, repository) {
  const provenanceReason = trustedOpenRouterRunProvenance(workflowRun, repository)
  if (provenanceReason) return provenanceReason
  if (workflowRun.event !== 'pull_request_target') {
    return 'review run event is not pull_request_target'
  }
  return undefined
}

export function reviewDispatchRunSkipReason(workflowRun, repository) {
  const provenanceReason = trustedOpenRouterRunProvenance(workflowRun, repository)
  if (provenanceReason) return provenanceReason
  if (!['workflow_dispatch', 'repository_dispatch'].includes(workflowRun.event)) {
    return 'review run event is not workflow_dispatch or repository_dispatch'
  }
  return undefined
}

export function workflowBlobMatchesDefaultBranch(headFile, defaultBranchFile) {
  const head = headFile?.data
  const defaultBranch = defaultBranchFile?.data
  return (
    !Array.isArray(head) && head?.type === 'file' && typeof head.sha === 'string' &&
    !Array.isArray(defaultBranch) && defaultBranch?.type === 'file' && typeof defaultBranch.sha === 'string' &&
    head.sha === defaultBranch.sha
  )
}

export function azureRunSkipReason(workflowRun) {
  if (workflowRun.name !== 'Azure Static Web Apps CI/CD') return 'workflow run name is not Azure Static Web Apps CI/CD'
  if (workflowRun.event !== 'pull_request') return 'Azure run event is not pull_request'
  if (workflowRun.path !== '.github/workflows/azure-static-web-apps-retiregolden.yml') {
    return 'Azure run path is not the trusted CI workflow'
  }
  return undefined
}

export function pullRequestSkipReason(pullRequest, repository, expectedHeadSha) {
  if (pullRequest.state !== 'open') return 'associated pull request is not open'
  if (pullRequest.base?.ref !== 'main') return 'associated pull request does not target main'
  if (pullRequest.head?.repo?.full_name !== repository.full_name) return 'associated pull request is from a fork'
  if (pullRequest.head?.sha !== expectedHeadSha) return 'live pull-request head SHA no longer matches the review run'
  return undefined
}

export function isDependabotPullRequest(pullRequest) {
  return pullRequest.user?.login === DEPENDABOT_LOGIN
}

export function isCiRequested({ runAttempt, hasRunCiLabel }) {
  if (runAttempt > 1) return true
  if (hasRunCiLabel) return true
  return false
}

function authorizationResult(authorized, reason) {
  return { authorized, failJob: !authorized, reason }
}

export function terminalSameRepositoryWorkflowRunUrl(review, repository) {
  const body = typeof review.body === 'string' ? review.body : ''
  const lines = body.split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  const urlLine = lines.at(-1)
  const urlMatch = /^\[Workflow run\]\((https:\/\/github\.com\/[^/]+\/[^/]+\/actions\/runs\/\d+)\)$/.exec(urlLine ?? '')
  if (!urlMatch) return undefined
  if (!urlMatch[1].startsWith(`https://github.com/${repository.full_name}/actions/runs/`)) return undefined
  return urlMatch[1]
}

export function ledgerWorkflowRunUrlsFromReview(review, { repository, pullNumber, headSha }) {
  const workflowRunUrl = terminalSameRepositoryWorkflowRunUrl(review, repository)
  if (!workflowRunUrl) return []
  const body = typeof review.body === 'string' ? review.body : ''
  return trustedLedger(body, {
    repository,
    pullNumber,
    headSha,
    workflowRunUrls: [workflowRunUrl],
  }) ? [workflowRunUrl] : []
}

async function readDefaultBranchCaller(github, owner, repo, defaultBranch) {
  return github.rest.repos.getContent({
    owner,
    repo,
    path: TRUSTED_OPENROUTER_CALLER_PATH,
    ref: defaultBranch,
  })
}

async function proveCallerBlobMatchesDefault(github, owner, repo, run, defaultCaller) {
  try {
    const headCaller = await github.rest.repos.getContent({
      owner,
      repo,
      path: TRUSTED_OPENROUTER_CALLER_PATH,
      ref: run.head_sha,
    })
    return workflowBlobMatchesDefaultBranch(headCaller, defaultCaller)
  } catch (error) {
    if (error !== null && typeof error === 'object' && error.status === 404) return false
    throw error
  }
}

async function proveTargetRunBase(
  github,
  { owner, repo, repository, defaultBranch, expectedHeadSha, pullNumber, run },
) {
  if (run.head_sha !== expectedHeadSha) return false
  const consumer = await loadTrustedProfileConsumer(github)
  if (typeof consumer.verifyTargetBase !== 'function') {
    throw new Error('trusted profile consumer is missing verifyTargetBase')
  }
  const pullNumbers = await consumer.verifyTargetBase(
    github,
    { owner, repo, repository, defaultBranch },
    run.head_branch,
  )
  if (!pullNumbers.includes(pullNumber)) return false
  const { data: livePr } = await github.rest.pulls.get({ owner, repo, pull_number: pullNumber })
  return livePr.head?.sha === expectedHeadSha && livePr.head?.ref === run.head_branch
}

async function proveRecoveryWorkflow(github, owner, repo, run, repository, defaultBranch) {
  if (run.name !== 'OpenRouter review recovery' || run.path !== TRUSTED_RECOVERY_WORKFLOW_PATH ||
      run.event !== 'workflow_dispatch' || run.head_branch !== defaultBranch ||
      run.head_repository?.full_name !== repository.full_name ||
      !Number.isSafeInteger(run.workflow_id) || run.workflow_id <= 0 ||
      !/^[a-f0-9]{40}$/.test(run.head_sha ?? '')) return false
  try {
    const [workflow, defaultFile, runFile] = await Promise.all([
      github.rest.actions.getWorkflow({ owner, repo, workflow_id: 'openrouter-review-recovery.yml' }),
      github.rest.repos.getContent({ owner, repo, path: TRUSTED_RECOVERY_WORKFLOW_PATH, ref: defaultBranch }),
      github.rest.repos.getContent({ owner, repo, path: TRUSTED_RECOVERY_WORKFLOW_PATH, ref: run.head_sha }),
    ])
    return workflow.data?.id === run.workflow_id && workflow.data?.path === TRUSTED_RECOVERY_WORKFLOW_PATH &&
      workflow.data?.state === 'active' && defaultFile?.data?.sha === TRUSTED_RECOVERY_WORKFLOW_BLOB_SHA &&
      workflowBlobMatchesDefaultBranch(runFile, defaultFile)
  } catch (error) {
    if (error !== null && typeof error === 'object' && error.status === 404) return false
    throw error
  }
}

export async function collectProvenanceReviewRuns(github, {
  owner,
  repo,
  repository,
  defaultBranch,
  expectedHeadSha,
  pullNumber,
  reviews,
  allowDispatch = false,
}) {
  let defaultCaller
  try {
    defaultCaller = await readDefaultBranchCaller(github, owner, repo, defaultBranch)
  } catch {
    return { provenanceReviewRuns: [], defaultCaller: undefined, error: 'cannot read trusted default-branch OpenRouter caller' }
  }

  const provenanceReviewRuns = []
  const seenRunIds = new Set()
  const verificationFailures = []

  // GitHub indexes pull_request_target workflow runs under the reviewed PR head SHA even
  // though the workflow definition and token execute from the default branch. The shared
  // verifyTargetBase helper independently binds that API result to the live branch and its
  // immutable default-branch history.
  const pullRequestRuns = await github.paginate(github.rest.actions.listWorkflowRuns, {
    owner,
    repo,
    workflow_id: 'openrouter-code-review.yml',
    head_sha: expectedHeadSha,
    per_page: 100,
  })
  for (const run of pullRequestRuns) {
    if (!Number.isSafeInteger(run.id) || run.head_sha !== expectedHeadSha) continue
    if (reviewRunSkipReason(run, repository)) continue
    try {
      if (!(await proveTargetRunBase(github, {
        owner,
        repo,
        repository,
        defaultBranch,
        expectedHeadSha,
        pullNumber,
        run,
      }))) continue
    } catch (error) {
      verificationFailures.push({
        run,
        error: safeProfileConsumerFailureReason(new Error(
          `cannot verify pull_request_target provenance: ${error instanceof Error ? error.message : String(error)}`,
        )),
      })
      continue
    }
    provenanceReviewRuns.push(run)
    seenRunIds.add(run.id)
  }

  if (allowDispatch) {
    const dispatchRunIds = new Set()
    for (const review of reviews) {
      if (!exactHeadBotReview(review, expectedHeadSha)) continue
      const workflowRunUrl = terminalSameRepositoryWorkflowRunUrl(review, repository)
      const runId = workflowRunUrl && parseWorkflowRunIdFromUrl(workflowRunUrl)
      if (Number.isSafeInteger(runId)) dispatchRunIds.add(runId)
    }
    for (const runId of dispatchRunIds) {
      if (seenRunIds.has(runId)) continue
      let run
      try {
        ;({ data: run } = await github.rest.actions.getWorkflowRun({ owner, repo, run_id: runId }))
      } catch (error) {
        if (error !== null && typeof error === 'object' && error.status === 404) continue
        return {
          provenanceReviewRuns: [],
          defaultCaller,
          error: 'cannot inspect a linked OpenRouter workflow run',
        }
      }
      if (!Number.isSafeInteger(run.id) || run.id !== runId) continue
      try {
        if (run.path === TRUSTED_RECOVERY_WORKFLOW_PATH) {
          if (!(await proveRecoveryWorkflow(github, owner, repo, run, repository, defaultBranch))) continue
          const started = Date.parse(run.created_at ?? '')
          if (!Number.isFinite(started) || pullRequestRuns.some((ordinary) =>
            ordinary.head_sha === expectedHeadSha && ordinary.workflow_id === TRUSTED_REVIEW_WORKFLOW_ID &&
            (ordinary.status !== 'completed' || !Number.isFinite(Date.parse(ordinary.updated_at ?? '')) ||
              Date.parse(ordinary.updated_at) > started))) {
            return { provenanceReviewRuns: [], defaultCaller,
              error: 'recovery started before the exact-head OpenRouter review completed; dispatch recovery again after reviews finish' }
          }
        } else {
          if (reviewDispatchRunSkipReason(run, repository)) continue
          if (run.head_branch !== defaultBranch) continue
          if (!(await proveCallerBlobMatchesDefault(github, owner, repo, run, defaultCaller))) continue
        }
      } catch {
        return {
          provenanceReviewRuns: [],
          defaultCaller,
          error: run.path === TRUSTED_RECOVERY_WORKFLOW_PATH
            ? 'cannot inspect the linked OpenRouter recovery workflow'
            : 'cannot inspect the linked OpenRouter caller',
        }
      }
      provenanceReviewRuns.push(run)
      seenRunIds.add(run.id)
    }
  }

  if (verificationFailures.length > 0) {
    // Recovery must itself be authoritative. An unrelated older dispatch must
    // never hide a newer review whose provenance could not be verified.
    const newestCandidate = newestWorkflowRun([
      ...provenanceReviewRuns,
      ...verificationFailures.map(failure => failure.run),
    ])
    const newestFailure = verificationFailures.find(failure => failure.run.id === newestCandidate?.id)
    if (newestFailure) {
      return { provenanceReviewRuns: [], defaultCaller, error: newestFailure.error }
    }
  }

  return { provenanceReviewRuns, defaultCaller, error: undefined }
}

function safeProfileConsumerFailureReason(error) {
  const reason =
    error instanceof Error && error.message ? error.message : 'profile consumer load failed'
  return reason.replace(/[\r\n]/g, ' ').slice(0, 500)
}

async function loadTrustedProfileConsumer(github) {
  let response
  try {
    response = await github.rest.repos.getContent({
      owner: TRUSTED_PROFILE_CONSUMER_OWNER,
      repo: TRUSTED_PROFILE_CONSUMER_REPO,
      path: TRUSTED_PROFILE_CONSUMER_PATH,
      ref: TRUSTED_REUSABLE_REVIEW_WORKFLOW_SHA,
    })
  } catch {
    throw new Error('cannot load trusted profile consumer')
  }

  const file = response?.data
  if (Array.isArray(file) || file?.type !== 'file' || typeof file.content !== 'string') {
    throw new Error('trusted profile consumer response is not a file')
  }

  const normalized = file.content.replace(/\n/g, '')
  if (!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(normalized)) {
    throw new Error('trusted profile consumer content is not valid base64')
  }

  let source
  try {
    source = Buffer.from(normalized, 'base64')
    if (Buffer.from(source).toString('base64') !== normalized) {
      throw new Error('invalid base64')
    }
  } catch {
    throw new Error('trusted profile consumer content is not valid base64')
  }
  if (source.byteLength > PROFILE_CONSUMER_MAX_BYTES) {
    throw new Error('trusted profile consumer exceeds size bound')
  }

  const module = await import(`data:text/javascript;base64,${source.toString('base64')}`)
  if (typeof module.authorizeProfileReceipt !== 'function') {
    throw new Error('trusted profile consumer is missing required exports')
  }
  return module
}

export async function authorizeReviewProfile(
  github,
  { owner, repo, repository, defaultBranch, headSha, pullNumber, review, reviewRun },
) {
  try {
    const consumer = await loadTrustedProfileConsumer(github)
    const result = await consumer.authorizeProfileReceipt(github, {
      owner,
      repo,
      repository,
      defaultBranch,
      orgWorkflowSha: TRUSTED_REUSABLE_REVIEW_WORKFLOW_SHA,
      headSha,
      pullNumber,
      review,
      reviewRun,
    })
    return {
      authorized: result?.authorized === true,
      reason:
        typeof result?.reason === 'string' && result.reason
          ? result.reason.replace(/[\r\n]/g, ' ').slice(0, 500)
          : 'profile review authorization failed',
    }
  } catch (error) {
    return {
      authorized: false,
      reason: safeProfileConsumerFailureReason(error),
    }
  }
}

// Producer: openrouter-pr-review-action@0d6a05e41616281368c1f6bb7fb5a47ddf41375d
// publish.py truncation block and collect.py Truncation.notice (stub-only branch).
const SIZE_PARTIAL_TRUNCATION_LINE =
  '> This is a **partial** review. The embedded diff was truncated. It must not be treated as a clean review.'
const SIZE_PARTIAL_NOTICE_RE = new RegExp(
  '^The diff is (\\d+\\.\\d) KB against a (\\d+) KB embed budget \\(max_diff_kb\\)\\. ' +
  'Diff-budget triage embedded (\\d+\\.\\d) KB; [1-9]\\d* file\\(s\\) kept only a stub — diff header, ' +
  '\\+/- counts, and a first-hunk reference, with no reviewable hunks: .+\\. ' +
  "Each stubbed file's content may be available through the read-only tools, but stub accounting " +
  'does not establish readable content or full coverage\\. This review is a partial verdict and must ' +
  'not be treated as clean\\.$',
  'u',
)
// Lane coverage-count mismatches are informational; they never force a partial verdict.
const COVERAGE_WARNING_RE =
  /^> `[^`\r\n]+`: coverage claims \d+ finding\(s\) in '[^'\r\n]+' but \d+ were reported$/u
const REVIEW_PLAN_MARKER_RE = /^<!-- openrouter-review-plan:v1:([A-Za-z0-9+/=]+) -->$/
const REVIEW_HEADER_DETAIL_RE = /^\*\*(?:Judge|Cost|Review policy|Policy source):\*\* /

function isTrustedReviewAuthor(review) {
  return review?.user?.login === TRUSTED_REVIEW_AUTHOR &&
    review.user.id === TRUSTED_REVIEW_AUTHOR_ID &&
    review.user.type === TRUSTED_REVIEW_AUTHOR_TYPE
}

function sizeOnlyTruncationNotice(line) {
  const match = SIZE_PARTIAL_NOTICE_RE.exec(line ?? '')
  if (!match) return false
  const [originalKb, budgetKb, embeddedKb] = [Number(match[1]), Number(match[2]), Number(match[3])]
  return budgetKb > 0 && originalKb > budgetKb && embeddedKb <= budgetKb
}

export function sizePartialCiException(pullNumber, exceptions = SIZE_PARTIAL_CI_EXCEPTIONS) {
  return exceptions.find((entry) => entry.pullNumber === pullNumber)
}

/**
 * Returns the reviewed commit and workflow run when the review is a trusted
 * full-PR OpenRouter `partial` whose only partial cause is the diff embed
 * budget. Any other partial cause, verdict, or unknown header line fails closed.
 */
export function sizeOnlyPartialReview(review, { repository, pullNumber }) {
  if (!isTrustedReviewAuthor(review) || review.state !== 'COMMENTED' ||
    !Number.isSafeInteger(review.id)) return undefined
  const commitId = review.commit_id
  if (typeof commitId !== 'string' || !/^[a-f0-9]{40}$/.test(commitId)) return undefined
  const workflowRunUrl = terminalSameRepositoryWorkflowRunUrl(review, repository)
  if (!workflowRunUrl) return undefined

  const lines = review.body.split(/\r?\n/)
  if (lines.at(-1) === '') lines.pop()
  if (lines[0] !== REVIEW_LEDGER_HEADING || lines[1] !== '' ||
    lines[2] !== '**Verdict:** `partial`' ||
    lines[3] !== '**Scope:** `full-pr` (full-pr)' ||
    !lines[4]?.startsWith('**Mode:** `') ||
    lines[5] !== `**Commit:** \`${commitId}\``) return undefined

  const marker = REVIEW_PLAN_MARKER_RE.exec(lines[6] ?? '')
  const plan = marker && decodeLedgerPayload(marker[1])
  if (!plan || plan.version !== 1 || plan.verdict !== 'partial' ||
    plan.repository !== repository.full_name || plan.pr_number !== pullNumber ||
    plan.head_sha !== commitId || plan.run_url !== workflowRunUrl || plan.scope !== 'full-pr' ||
    !Array.isArray(plan.required_models) || plan.required_models.length === 0 ||
    !Array.isArray(plan.successful_models) ||
    !plan.required_models.every((model) => typeof model === 'string' && plan.successful_models.includes(model))) {
    return undefined
  }
  if (!lines[7]?.startsWith('**Review plan:** ')) return undefined

  let truncationNotices = 0
  for (let index = 8; index < lines.length; index += 1) {
    const line = lines[index]
    if (line === '### Findings' || line === 'No structured findings from the successful lane(s).') {
      return truncationNotices === 1 ? { commitId, workflowRunUrl } : undefined
    }
    if (line === '' || line === '### Lanes' || REVIEW_HEADER_DETAIL_RE.test(line)) continue
    if (line.startsWith('- `')) {
      if (!/^- `[^`]+`: ok \(/.test(line)) return undefined
      continue
    }
    if (line === SIZE_PARTIAL_TRUNCATION_LINE) {
      if (lines[index + 1] !== '' || !sizeOnlyTruncationNotice(lines[index + 2])) return undefined
      truncationNotices += 1
      index += 2
      continue
    }
    if (line === '> [!WARNING]') {
      if (!COVERAGE_WARNING_RE.test(lines[index + 1] ?? '')) return undefined
      index += 1
      continue
    }
    return undefined
  }
  return undefined
}

/** True only for an allowlisted PR whose review is a size-only partial verdict. */
export function isAllowlistedSizePartialReview(review, { exceptions = SIZE_PARTIAL_CI_EXCEPTIONS, ...context }) {
  return Boolean(sizePartialCiException(context.pullNumber, exceptions) && sizeOnlyPartialReview(review, context))
}

function newestOpenRouterBotReview(reviews) {
  let newest
  reviews.forEach((review, index) => {
    if (!isTrustedReviewAuthor(review) || typeof review.body !== 'string' ||
      !review.body.startsWith(REVIEW_LEDGER_HEADING)) return
    if (newest) {
      const newestTime = Date.parse(newest.review.submitted_at ?? '') || -Infinity
      const candidateTime = Date.parse(review.submitted_at ?? '') || -Infinity
      if (candidateTime < newestTime) return
      if (candidateTime === newestTime) {
        const newestId = newest.review.id ?? -Infinity
        const candidateId = review.id ?? -Infinity
        if (candidateId < newestId || (candidateId === newestId && index < newest.index)) return
      }
    }
    newest = { review, index }
  })
  return newest?.review
}

async function sizePartialLineageFailure(github, { owner, repo, repository, pullNumber, headSha, review }) {
  if (review.commit_id === headSha) return undefined
  if (typeof github.rest.pulls.listCommits !== 'function' ||
    typeof github.rest.repos.compareCommitsWithBasehead !== 'function' ||
    typeof github.rest.repos.listCommitStatusesForRef !== 'function') {
    return 'cannot inspect carried-forward lineage'
  }
  try {
    const commits = await github.paginate(github.rest.pulls.listCommits, {
      owner, repo, pull_number: pullNumber, per_page: 100,
    })
    const commitShas = commits.map((commit) => commit?.sha)
    if (!commitShas.includes(review.commit_id) || commitShas.at(-1) !== headSha) {
      return 'reviewed commit is not an earlier commit of this PR'
    }
    const { data: comparison } = await github.rest.repos.compareCommitsWithBasehead({
      owner, repo, basehead: `${review.commit_id}...${headSha}`,
    })
    if (comparison?.status !== 'ahead' || comparison.behind_by !== 0 ||
      comparison.merge_base_commit?.sha !== review.commit_id) {
      return 'reviewed commit is not an ancestor of the live head'
    }
    const statuses = await github.paginate(github.rest.repos.listCommitStatusesForRef, {
      owner, repo, ref: headSha, per_page: 100,
    })
    const firstPass = statuses
      .filter((status) => status?.context === OPENROUTER_FIRST_PASS_STATUS_CONTEXT)
      .sort((left, right) =>
        ((Date.parse(right.created_at ?? '') || -Infinity) - (Date.parse(left.created_at ?? '') || -Infinity)) ||
        ((right.id ?? -Infinity) - (left.id ?? -Infinity)))[0]
    if (firstPass?.creator?.login !== TRUSTED_REVIEW_AUTHOR || firstPass.creator.id !== TRUSTED_REVIEW_AUTHOR_ID ||
      firstPass.state !== 'success' ||
      firstPass.target_url !== `https://github.com/${repository.full_name}/pull/${pullNumber}#pullrequestreview-${review.id}` ||
      firstPass.description !== OPENROUTER_FIRST_PASS_CARRIED_FORWARD_DESCRIPTION) {
      return 'live head has no trusted first-pass status carrying this review forward'
    }
    return undefined
  } catch {
    return 'cannot inspect carried-forward lineage'
  }
}

const ACTIVE_WORKFLOW_RUN_STATUSES = ['queued', 'in_progress', 'waiting', 'pending', 'requested']

// Mirrors the recovery workflow's active-review guard. Dispatch runs report the
// default-branch SHA, so match the run title too, and wait for any dispatch whose
// title names no PR and for any active recovery forwarder.
async function activeOpenRouterReviewFailure(github, { owner, repo, pullNumber, headSha }) {
  const prefix = `OpenRouter PR #${pullNumber}: `
  try {
    for (const workflowId of ['openrouter-code-review.yml', 'openrouter-review-recovery.yml']) {
      for (const status of ACTIVE_WORKFLOW_RUN_STATUSES) {
        const runs = await github.paginate(github.rest.actions.listWorkflowRuns, {
          owner, repo, workflow_id: workflowId, status, per_page: 100,
        })
        // GitHub caps filtered searches at 1,000; truncation is not absence.
        if (runs.length >= 1000) return 'active OpenRouter review search reached its safety limit'
        if (runs.some((run) => {
          if (run.status === 'completed') return false
          if (workflowId === 'openrouter-review-recovery.yml') return true
          const titles = [run.name, run.display_title].filter((value) => typeof value === 'string')
          const hasPrTitle = titles.some((value) => /^OpenRouter PR #[1-9][0-9]*: /.test(value))
          return run.head_sha === headSha || titles.some((value) => value.startsWith(prefix)) ||
            (['workflow_dispatch', 'repository_dispatch'].includes(run.event) && !hasPrTitle)
        })) return 'an OpenRouter review for this PR is still active'
      }
    }
  } catch {
    return 'cannot list active OpenRouter review runs'
  }
  return undefined
}

async function sizePartialReviewRunFailure(
  github,
  { owner, repo, repository, defaultBranch, headSha, pullNumber, review, workflowRunUrl: runUrl },
) {
  const runId = parseWorkflowRunIdFromUrl(runUrl)
  if (!Number.isSafeInteger(runId)) return 'review does not link a workflow run'
  let run
  try {
    ;({ data: run } = await github.rest.actions.getWorkflowRun({ owner, repo, run_id: runId }))
  } catch {
    return 'cannot inspect the linked OpenRouter workflow run'
  }
  // The review action exits non-zero whenever the profile is unsatisfied, which
  // every partial verdict is, so a completed failure is the expected conclusion.
  if (run?.id !== runId || run.status !== 'completed' || !['success', 'failure'].includes(run.conclusion)) {
    return 'linked OpenRouter workflow run did not complete a review'
  }
  try {
    if (['workflow_dispatch', 'repository_dispatch'].includes(run.event)) {
      if (reviewDispatchRunSkipReason(run, repository) || run.head_branch !== defaultBranch) {
        return 'linked OpenRouter run is not a trusted default-branch dispatch'
      }
      const defaultCaller = await readDefaultBranchCaller(github, owner, repo, defaultBranch)
      return (await proveCallerBlobMatchesDefault(github, owner, repo, run, defaultCaller))
        ? undefined
        : 'linked OpenRouter run caller does not match the default branch'
    }
    if (run.event === 'pull_request_target' && review.commit_id === headSha) {
      return !reviewRunSkipReason(run, repository) && (await proveTargetRunBase(github, {
        owner, repo, repository, defaultBranch, expectedHeadSha: headSha, pullNumber, run,
      }))
        ? undefined
        : 'linked OpenRouter pull_request_target run is not provenance-valid'
    }
  } catch {
    return 'cannot verify the linked OpenRouter workflow run provenance'
  }
  return 'linked OpenRouter run event is not trusted for this exception'
}

async function authorizeSizePartialCiException(
  github,
  { owner, repo, repository, defaultBranch, headSha, pullNumber, reviews, exceptions = SIZE_PARTIAL_CI_EXCEPTIONS },
) {
  const exception = sizePartialCiException(pullNumber, exceptions)
  if (!exception) return undefined
  const deny = (reason) => ({
    authorized: false,
    reason: `size-only partial exception for #${pullNumber} not applied: ${reason}`,
  })

  const review = newestOpenRouterBotReview(reviews)
  const partial = review && sizeOnlyPartialReview(review, { repository, pullNumber })
  if (!partial) return deny('newest OpenRouter review is not a size-only partial verdict')

  const lineageFailure = await sizePartialLineageFailure(github, {
    owner, repo, repository, pullNumber, headSha, review,
  })
  if (lineageFailure) return deny(lineageFailure)

  const runFailure = await sizePartialReviewRunFailure(github, {
    owner, repo, repository, defaultBranch, headSha, pullNumber, review, workflowRunUrl: partial.workflowRunUrl,
  })
  if (runFailure) return deny(runFailure)

  const activeFailure = await activeOpenRouterReviewFailure(github, { owner, repo, pullNumber, headSha })
  if (activeFailure) return deny(activeFailure)

  // Refresh the review list and carry-forward evidence after the slower checks,
  // so a review or status published meanwhile cannot be bypassed.
  let freshReviews
  try {
    freshReviews = await github.paginate(github.rest.pulls.listReviews, {
      owner, repo, pull_number: pullNumber, per_page: 100,
    })
  } catch {
    return deny('cannot refresh pull-request reviews')
  }
  if (newestOpenRouterBotReview(freshReviews)?.id !== review.id) {
    return deny('a newer OpenRouter review was published during authorization')
  }
  const freshLineageFailure = await sizePartialLineageFailure(github, {
    owner, repo, repository, pullNumber, headSha, review,
  })
  if (freshLineageFailure) return deny(freshLineageFailure)

  const carried = partial.commitId === headSha ? '' : ` carried forward from ${partial.commitId}`
  return {
    authorized: true,
    reason:
      `allowlisted size-only partial OpenRouter review exception for #${pullNumber} at ${headSha}` +
      ` (review ${review.id}${carried}); openrouter-profile proof waived because a size-truncated` +
      ` review cannot satisfy the profile consumer. ${exception.reason}`,
  }
}

export async function authorizeExactHeadPullRequest(
  github,
  core,
  {
  owner,
  repo,
  repository,
  defaultBranch,
  eventPr,
  runAttempt,
  sizePartialCiExceptions = SIZE_PARTIAL_CI_EXCEPTIONS,
},
) {
  const eventHasRunCi = (eventPr.labels ?? []).some((entry) => entry.name === 'run-ci')
  const expectedHeadSha = eventPr.head?.sha
  const pullNumber = eventPr.number

  if (typeof expectedHeadSha !== 'string' || !Number.isSafeInteger(pullNumber)) {
    return authorizationResult(false, 'pull-request event is missing a number or head SHA')
  }

  const associated = await github.paginate(github.rest.repos.listPullRequestsAssociatedWithCommit, {
    owner, repo, commit_sha: expectedHeadSha, per_page: 100,
  })
  const liveAssociatedPrs = []
  for (const association of associated) {
    const { data: candidate } = await github.rest.pulls.get({
      owner, repo, pull_number: association.number,
    })
    if (!pullRequestSkipReason(candidate, repository, expectedHeadSha)) {
      liveAssociatedPrs.push(candidate)
    }
  }
  if (liveAssociatedPrs.length !== 1 || liveAssociatedPrs[0].number !== pullNumber) {
    return authorizationResult(false, `expected exactly one live same-repository PR at ${expectedHeadSha}`)
  }

  const pr = liveAssociatedPrs[0]
  const hasRunCiLabel = (pr.labels ?? []).some((entry) => entry.name === 'run-ci')

  if (!hasRunCiLabel) {
    return authorizationResult(false, 'live PR does not have run-ci')
  }

  const reviews = await github.paginate(github.rest.pulls.listReviews, {
    owner, repo, pull_number: pr.number, per_page: 100,
  })

  const sizePartial = await authorizeSizePartialCiException(github, {
    owner,
    repo,
    repository,
    defaultBranch,
    headSha: expectedHeadSha,
    pullNumber: pr.number,
    reviews,
    exceptions: sizePartialCiExceptions,
  })
  if (sizePartial?.authorized) {
    const { data: finalPr } = await github.rest.pulls.get({ owner, repo, pull_number: pr.number })
    if (pullRequestSkipReason(finalPr, repository, expectedHeadSha) ||
      !(finalPr.labels ?? []).some((entry) => entry.name === 'run-ci')) {
      return authorizationResult(false, 'PR head/state/repository/label changed during authorization')
    }
    return authorizationResult(true, sizePartial.reason)
  }
  // When the exception was considered and denied, surface why on every later failure.
  const denied = (reason) =>
    authorizationResult(false, sizePartial ? `${reason}; ${sizePartial.reason}` : reason)

  const { provenanceReviewRuns, error } = await collectProvenanceReviewRuns(github, {
    owner,
    repo,
    repository,
    defaultBranch,
    expectedHeadSha,
    pullNumber: pr.number,
    reviews,
    allowDispatch: true,
  })
  if (error) {
    return denied(error)
  }

  const authoritativeReviewRun = newestWorkflowRun(provenanceReviewRuns)
  if (!authoritativeReviewRun || authoritativeReviewRun.status !== 'completed' ||
    authoritativeReviewRun.conclusion !== 'success') {
    return denied('newest provenance-valid exact-head OpenRouter run is not successful')
  }

  const authoritativeRunUrl = workflowRunUrl(owner, repo, authoritativeReviewRun.id)
  const trustedCleanReview = findTrustedCleanReview(reviews, {
    repository,
    pullNumber: pr.number,
    headSha: expectedHeadSha,
    workflowRunUrl: authoritativeRunUrl,
  })
  if (!trustedCleanReview) {
    return denied('latest exact current-head OpenRouter bot review is not a clean authoritative ledger')
  }

  const profileAuthorization = await authorizeReviewProfile(github, {
    owner,
    repo,
    repository,
    defaultBranch,
    headSha: expectedHeadSha,
    pullNumber: pr.number,
    review: trustedCleanReview,
    reviewRun: authoritativeReviewRun,
  })
  if (!profileAuthorization.authorized) {
    return denied(profileAuthorization.reason)
  }

  const { data: finalPr } = await github.rest.pulls.get({ owner, repo, pull_number: pr.number })
  if (pullRequestSkipReason(finalPr, repository, expectedHeadSha) ||
    !(finalPr.labels ?? []).some((entry) => entry.name === 'run-ci')) {
    return denied('PR head/state/repository/label changed during authorization')
  }

  return authorizationResult(true, `exact-head trusted clean review for ${expectedHeadSha}`)
}

export function isExpensiveAzureJob(job) {
  return EXPENSIVE_AZURE_JOB_NAMES.has(job.name)
}

export function hasOnlySkippedExpensiveAzureJobs(jobs) {
  const expensiveJobs = jobs.filter(isExpensiveAzureJob)
  const names = new Set(expensiveJobs.map((job) => job.name))
  return [...REQUIRED_EXPENSIVE_AZURE_JOB_NAMES].every((name) => names.has(name)) &&
    expensiveJobs.every((job) => job.conclusion === 'skipped')
}

export function hasActiveOrRealAzureWork(runs, jobLists) {
  return runs.some((run) => {
    if (run.status !== 'completed' || run.run_attempt > 1) return true
    return (jobLists.get(run.id) ?? []).some(
      (job) => isExpensiveAzureJob(job) && job.conclusion !== 'skipped',
    )
  })
}
