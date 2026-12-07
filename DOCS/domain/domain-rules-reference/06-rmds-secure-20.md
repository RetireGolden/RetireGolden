## 6. RMDs (SECURE 2.0)

- **Owner living RMD start age** (`rmdStartAgeForBirthYear`; `irc-401-a-9-C-v-applicable-age`; `treas-reg-1-401-a-9-2-b-2-v-applicable-age-1959`): birth year ≤1950 → **72**; 1951–1959 → **73** (born-1959 remains contested between 73 and 75; the owner calculator selects 73); 1960+ → **75**. Birth-year lookup is the current forward-projection convention; it does not apply the July 1, 1949 70½ cut and does not claim to reach pre-required-beginning historical owner years before the represented horizon.
- **Inherited decedent RBD derivation** (`applicableAge.ts`; `treas-reg-1-401-a-9-2-b-2-ii-iii-applicable-age-70-half-and-72`; `irc-401-a-9-C-v-applicable-age`; `treas-reg-1-401-a-9-2-b-2-v-applicable-age-1959`): **70½** for born before July 1, 1949; **72** for born July 1, 1949–December 31, 1950; **73** for born 1951–1958; born **1959** retains candidate RBD dates April 1, 2033 (age 73) and April 1, 2035 (age 75) and refuses only when those candidates disagree on before/on-after (applicable age remains contested even when a comparison resolves; outside both candidate years resolve when the asserted fact agrees; same-year tie-break at a candidate RBD year); **75** for born 1960+. Month granularity applies for the 70½ tier and the July 1949 boundary.
- Annual RMD = prior Dec 31 balance ÷ Uniform Lifetime Table divisor (Joint Life Table II when a sole-beneficiary spouse is >10 yrs younger).
- Joint Life Table II is 26 CFR 1.401(a)(9)-9(d), Table 3. It includes spouse-beneficiary ages below 20; do not regenerate it from Pub 590-B displays that only show the age 20+ slice (`treas-reg-1-401-a-9-9-d-joint-life-table-divisor-literals`).
- Applies to traditional IRA/401(k)/403(b); **Roth 401(k) exempt since 2024** (IRC §402A(d)(5); `irc-402A-d-5-designated-roth-account-no-lifetime-rmd`); Roth IRA exempt (`irc-408A-c-4-roth-ira-no-lifetime-rmd`).
- **Five-year / non-designated emptying.** When beneficiary classification is independently confirmed as non-designated and the owner died before the RBD, there is no annual minimum before the deadline year and the entire remaining interest is due by end of `deathYear+5` (`irc-401-a-9-B-ii-confirmed-non-designated-five-year-schedule`; leaf `fiveYearEmptyingRequirement`). The five-year leaf routes years after that deadline without a dollar requirement; the separate post-deadline leaf is the only pathway that prices the entire remaining benefit. Unknown trust/entity classification remains a typed refusal (`irc-401-a-9-B-ii-non-designated-beneficiary-five-year-rule`). Post-RBD non-designated cases are not that pathway.
- **Post-deadline remaining benefit (Treas. Reg. 54.4974-1(e)).** After the calendar year in which the entire remaining benefit was required to be distributed, each subsequent year's RMD is the **entire remaining benefit** — a distribution obligation, **not** a 100% excise rate (`treas-reg-54-4974-1-e-post-deadline-remaining-benefit`). Shortfall excise remains ordinary 25% / qualifying 10%; an emptied balance does not repeat tax on the original deadline amount.
- **Inherited Roth tax character.** Qualified status is independent of the RMD schedule. Nonqualified inherited Roth distributions consume remaining basis then put only earnings in ordinary income; the death exception removes the 10% additional tax (`treas-reg-1-408A-6-inherited-roth-nonqualified-earnings`). Unknown clock/basis fails closed.
- **Spousal owner election (Treas. Reg. 1.408-8(c)).** Production evaluation requires verified sole-beneficiary, unlimited-withdrawal, and direct-spouse facts. Observed beneficiary-RMD rows carry their legal deadline, observation cutoff, and provenance; an opening call accepts only rows whose deadline and observation are both before January 1, while current-year execution can use only dated completed acts. A recommendation, scheduled contribution, or modeled distribution never becomes observed evidence. A late affirmative election uses `determineSection402c2j4CatchUp`: from one current-year RMD reference balance it rounds each spouse-age Uniform-Lifetime hypothetical RMD, carries the positive prior hypothetical-minus-actual deficit into the next adjusted balance, and subtracts prior-year actual distributions. The final 2025 regulation supplies that recurrence; Treasury's 2024 proposed example is an illustration, not final text. An affirmative redesignation uses the direct-distribution counterfactual without a fictional actual rollover; a beneficiary-capacity destination is not applicable, and the owned-Roth positive branch is non-applicable. When applicable, the calculated amount treated as the current distribution's RMD must actually have been distributed before redesignation. Once a verified current-year event is effective, §1.408-8(c)(3) makes the election-year RMD an owner calculation: `planElectionYearOwnerRmdDraws` preserves the immutable beneficiary trigger/counterfactual, computes each IRA's owner requirement separately from that IRA's own prior-Dec-31 balance (1.408-8(b)(2) and (e)(1)(i): a lone IRA's explicit reference balance, otherwise the opening balance plus the distributions accepted as taken from it, since the projection never debits an accepted distribution; the reference stands in only for an IRA alone in its payee/decedent/type pool, because the plan checks give every IRA in a pool the same election facts), credits only completed provenance-backed history or the evidenced j(4) actual, each once toward the pool's total because (e)(1)(i) lets the total come from any of the IRAs (a history row to the IRA it names, the pool's shared j(4) figure once for the pool), takes only the unpaid live-balance amount, and never refunds excess cash or feeds the revised requirement back into trigger eligibility. The final owner obligation (full requirement, accepted credit, actual settlement, and any unsatisfied remainder) is published separately from beneficiary evidence and enters the owner §4974/RMD gate; suppressed inherited Roth counterfactuals never consume basis. Death-year elections publish spouse-owner RMD 0 and keep the decedent residual on the inherited path. Mixed-year transaction tax chronology may remain typed `incomplete-spousal-election-mixed-year` when dated before/after ordering is unavailable (`treas-reg-1-402-c-2-j-4-surviving-spouse-catch-up-recurrence`; `treas-reg-1-408-8-c-3-spouse-treated-as-owner`; `gateBeneficiarySpousalElectionForAnnualCoordinator`; `simulate.spousalElectionYearOwnerRmd.test.ts`).
- **IRC §4974 excise.** The default tax is **25% of the actual shortfall** —
  `max(0, required − distributed by the statutory deadline)` — and is charged to the payee on the year row's
  `penalties` channel, outside AGI/MAGI. It is not 25% of the whole required amount when part was paid. The rate
  becomes **10%** only when the whole shortfall is distributed from the same applicable plan (or a legally
  aggregable IRA/403(b) group) **and** a return reflecting the reduced tax is filed inside the correction window.
  The window ends at the earliest of a notice-of-deficiency mailing, assessment, or December 31 of the second
  taxable year beginning after the tax year; the first two dates can shorten the calendar-year endpoint. A
  reasonable-error waiver request does not erase the tax: only an explicit modeled grant does. The two automatic
  waiver fact patterns, for tax years beginning in 2025 or later, are the final regulation's EDB
  pre-RBD-death/life-expectancy-default-to-10-year election and the
  beneficiary's timely correction of a decedent's year-of-death miss
  (`treas-reg-54-4974-1-g-2-edb-ten-year-election-automatic-waiver`,
  `treas-reg-54-4974-1-g-3-year-of-death-automatic-waiver`). Corrective distributions do not rewrite
  the prior shortfall and, fail-closed while proposed §1.401(a)(9)-5(g)(2)(iv) remains unfinalized, do not also
  satisfy the current-year RMD. The excise is a chapter 43 tax barred from deduction by §275(a)(6); it never enters
  AGI, §86 income, IRMAA MAGI, or ACA MAGI. A corrective distribution has its own ordinary-income treatment in the
  year received except for basis, qualified Roth, or QCD character. After a 5-year or 10-year emptying deadline,
  any balance left is the entire required amount in the deadline year and every subsequent year, so a residue can
  create a fresh §4974 shortfall each year. Sources: [26 U.S.C. §4974](https://www.govinfo.gov/content/pkg/USCODE-2024-title26/html/USCODE-2024-title26-subtitleD-chap43-sec4974.htm),
  [Treas. Reg. §54.4974-1 / T.D. 10001](https://www.govinfo.gov/content/pkg/FR-2024-07-19/pdf/2024-14542.pdf), and
  [2025 Form 5329 instructions](https://www.irs.gov/pub/irs-pdf/i5329.pdf).
- **First-year April 1 split.** The default projection attempts the first distribution-calendar-year amount in the attainment year. Any unpaid remainder keeps the April 1 deadline and has no §4974 tax in the attainment year; the excise is imposed in the calendar year containing that deadline on the residual shortfall when that year is inside the simulation horizon. A projection ending in the first distribution calendar year does not publish the carried remainder or a later excise row, and no public pending-obligation field was added. An opt-in `rmdFirstYearDeferrals` election instead holds the whole amount until April 1 with zero attainment-year credit. That deadline year also has its own separate December 31 RMD, which can create a second shortfall. The tax year is therefore the year containing the due date, not always the year whose balance and divisor produced the amount (`treas-reg-54-4974-1-f-first-year-rbd-excise-tax`).
- **Aggregation and the unmet-amount sweep.** An IRA's RMD is calculated separately per account, but the sum may
  be taken from any one or more of the owner's IRAs — so an IRA too small to cover its own calculated amount
  leaves a shortfall the owner's other IRAs must still distribute rather than extinguishing it. The ledger sweeps
  an unmet amount across that owner's remaining aggregated IRAs in plan account order, one of the orderings the
  regulation permits, chosen for determinism. Only IRAs held **as owner** aggregate: an inherited IRA, a spouse's
  IRA, and an employer plan each stand outside the sum and must distribute their own amount
  (`treas-reg-1-408-8-e-1-i-aggregate-ira-rmd-sum`).
- **Duplicate account IDs use a grouped physical-row ledger, not a global Plan rewrite.** Unreferenced
  duplicate IDs remain loadable for backward compatibility. Compatible rows form one logical account whose facts come
  from the last row and whose first Plan position controls ID order. Consumers that publish or plan by account ID—owner
  and inherited RMDs, SEPP, aggregate QCD and Roth conversion, need-based withdrawal
  planning/character/penalty/commit, Form 8606 pool evidence and ending basis, and optimizer evidence—use aggregate
  balance and basis. A logical debit or credit is applied once, allocated pro rata across the group's positive physical
  rows with an exact final residual, and published once as an aggregate `balances[id]` value. No physical wealth is
  hidden from an ID-keyed withdrawal. Positional economics remain explicit: every row contributes, owns an independent
  allocation track, derives and reinvests its own distributed yield, and grows; annual investable totals see every row.
  Contribution occurrence/application keys include the physical balance-row index. Exact owned-IRA replay validates
  physical opening, contribution, pre-growth, and post-growth rows before folding one aggregate Form 8606 member per ID.
  The guardrail opening signal counts each row once while retaining its historical exclusion of unassigned cash. Duplicate
  retirement rows whose account type, retirement kind, owner, estate destination, inherited, SEPP, or other
  forced-distribution facts disagree, and decision-bearing
  retirement actions, pension lump sums, and annuity purchases, reject duplicate IDs as ambiguous. This convention
  admits only the exact historical one-cash/one-property mixed-ID pair and does not change the positional property/HECM
  or annuity-payout first-qualifying-row behavior; imported data should
  still use unique IDs.
  The regression suite is [`simulate.ownerRmdDuplicateAccountId.test.ts`](../../../packages/engine/src/projection/simulate.ownerRmdDuplicateAccountId.test.ts).
- **QCD:** direct IRA-to-charity from age 70½, excluded from income, counting toward an RMD when one is due; 2026
  limit $111,000, and that figure is one donor's. A QCD is **not** conditional on an RMD — 408(d)(8) turns on the donor's age and nothing in it
  references section 401(a)(9) — and the ledger now models that. The pre-RMD window from 70½ to the applicable age
  is open, and dollars requested beyond the owner's IRA RMD are debited straight from donor-owned aggregated IRAs,
  shrinking every later RMD base. Age 70½ is resolved from the birth month at annual granularity (attained 71, or
  attained 70 with a birth month of January–June); within-year timing is not modeled, so a gift dated before the
  half-birthday counts. That proxy is registered `approximated` / `understatesTax`
  (`irc-408-d-8-B-ii-projection-annual-age-proxy`) and errs permissively by up to twelve months for every birth
  month. The threshold date it is layered on is a separate question: the six-calendar-months sentence survives only
  in a defined-benefit provision, and nothing resolves a month-end or leap-day birth, so that convention is
  recorded `unsettled` in `irc-408-d-8-B-ii-age-70-half`. **The gift is deemed pre-tax.** Under 408(d)(8)(D) the
  distribution is treated as includible up to the aggregate amount that would be includible if all of the donor's
  individual retirement plans were distributed in the year and treated as one contract, so the qualified gift
  leaves the section 72 computation entirely: it returns no basis, it is absent from the Form 8606 line-7
  numerator and from the line-9 denominator, the whole qualified routed amount leaves income, and the year's other
  distributions pro-rate over the reduced pool. A gift past that aggregate includible amount is not a qualified
  charitable distribution in the excess; the excess stays on line 7, recovers basis, and is published per
  occurrence so the basis replay reports it rather than inferring it
  (`irc-408-d-8-D-projection-qcd-after-pro-rata`, now `settled` and carrying the corrected statutory figures it
  was rewritten with). **The household scalar is charged to donors before it is measured.** Eligibility turns on
  each individual's own age, the ask is capped at the sum of the living donors' own indexed limits, the routed
  half is charged in proportion to each owner's own required distribution and never past it, the beyond-RMD half
  is charged at the account it drains, and required distributions are not pooled across spouses
  (`irc-408-d-8-A-projection-household-qcd-aggregation`, now `settled`). A married couple with two eligible donors
  may therefore exclude up to two indexed limits, and a household with one eligible donor is held to one however
  large an ineligible spouse's IRA is. Conventions the statute does not supply survive that correction. Each
  donor's limit is applied after attribution rather than to the ask. What one donor's limit refuses is offered to
  the other donors in the canonical people order (earlier birth date, then sex, then id; `model/peopleOrder.ts`),
  because the scalar carries no donor intent to honour and plan account ordering would make which donor gives depend
  on how the accounts happen to be listed; until 2026-09-28 it was sorted owner id order, which let renaming the ids
  move the split by a last-place unit (the independent review's L3). And dollars no donor can
  route or drain are dropped rather than given, because giving them would exclude dollars past a taxpayer's limit.
  The carve itself runs in plan account order and each entry's line-7 gross rounds on its own, so the published
  line-9 denominator can differ by one cent across account permutations; the record states that bound and why
  paying it is cheaper than a year that stops settling at all. A gift year also settles at the statutory
  close-of-year denominator now, so it no longer reaches the legacy fallback measure, which stays `approximated`
  (`irc-408-d-2-C-projection-pro-rata-measurement-instant`) for the two shapes that still reach it: an
  owned-IRA-funded annuity purchase and a Plan-declared exact owned-IRA withdrawal. **The post-70½
  deductible-contribution offset is applied on this arm.** The second sentence of 408(d)(8)(A) reduces the
  exclusion, but not below zero, by the excess of deductible §219 contributions for all years ending on or after
  age 70½ over reductions already taken. The aggregate arm uses the same lifetime running total as the named arm
  (`irc-408-d-8-A-projection-post-70-half-contribution-offset`, now `settled`): projected deductible traditional
  IRA contributions in the run for tax years ending on or after the donor's 70½ threshold year, plus Plan-declared
  `deductibleIraContributions` for pre-start years that are themselves on or after that threshold. Roth
  contributions, employer deferrals, and nondeductible basis do not count. When a named QCD the Plan declares
  before the projection starts makes the already-taken reductions in limb (ii) unprovable and §219 is positive,
  the arm does not claim the exclusion (the gift still moves). `YearResult.qcd` is the gross gift; the exclusion
  is the MAGI / `qcdIncomeOffset` channel. Leftover after the reduction is ordinary income and does not lower
  MAGI. The user still enters one household number, no charity or direct transfer is identified, and the
  per-owner attribution is a modeling convention rather than a source the household chose.
- **Named QCD actions.** A `qcd` retirement action names the donor, one owned source IRA, an exact-cent
  allocation, and a charity, and the annual projection **commits** it — `simulate.ts` calls the execution
  prerequisite, the physical staging, and the executor, and only the executor can report a committed gift.
  Age 70½ is the exact
  civil date 846 calendar months from the birth date with a month-end clamp, published on the record as
  `calculation: 'addCalendarMonths846WithMonthEndClamp'` so a reader can see the arithmetic was chosen
  (`irc-408-d-8-B-ii-age-70-half`, `unsettled`: the six-calendar-months sentence survives only in a
  defined-benefit provision, and nothing at any level resolves a month-end or leap-day birth). The gift's
  scheduled date must fall in the action year and on or after that threshold. The source must be an owned,
  non-inherited IRA carrying a recorded classification fact; employer plans are excluded
  (`irc-408-d-8-B-employer-plan-source-exclusion`), an ongoing SEP or SIMPLE IRA is refused
  (`irc-408-d-8-B-ongoing-sep-simple-source-exclusion`) — those are legal source distinctions. Inherited and
  Roth IRAs are legally possible QCD sources under the recorded limits but unsupported in the current product;
  they fail closed with typed refusals (`irc-408-d-8-beneficiary-ira-source`,
  `irc-408-d-8-roth-ira-source`), and structural replay confinement to owned, traditional IRAs is the
  implementation, not the statutory test. An effective spouse treat-as-own election may fold an inherited source
  into the projection basis pool, but QCD paths still refuse every inherited marker (see that record). The
  charity must be
  designated an eligible public charity with the direct-transfer, eligible-organization, and
  not-a-DAF-or-supporting-organization attestations all true (`irc-408-d-8-B-i-qualified-recipient`); a
  split-interest designation is refused on its own reason (`irc-408-d-8-F-split-interest-sublimit`,
  `irc-408-d-8-F-i-split-interest-direct-payment`). The post-70½ deductible-contribution offset **is** applied on
  this arm, from persisted per-donor contribution evidence plus a lifetime running total the annual pass carries,
  and a donor whose history cannot be proved is failed closed rather than offset by an assumed zero. The annual
  exclusion limit must be a sourced figure for the action's own year: a gift past the parameter pack is refused
  and stands the aggregate arm down for that year too (`irc-408-d-8-A-named-qcd-limit-after-the-pack-year`,
  `outOfScope` — the aggregate arm extrapolates its limit by plan inflation, and the named arm does not inherit
  that because only it claims an action executed). A named gift counts toward its donor's required
  distribution (Treas. Reg. 1.408-8(g)(1), (b)(3)): before the forced distributions are paid, an RMD reserve holds
  the part of each donor's owned-IRA requirement the scheduled gift will satisfy out of the cash distribution, so
  only the balance is paid in cash and taxed and the IRA gives up the requirement once. The reserve is sized by a
  dry run of the same executor, with every reservable cash take held back, and verified by a second over exactly
  the inputs the gift will see, so it never exceeds what the gift settles; where the check fails, or a gift source
  pays a 72(t) series that year, it stands down and the requirement is paid in cash as before. An April 1 catch-up
  of a deferred first-year requirement is never reserved, because the executor's pool carries only the current
  year; a gift dated before April 1 could lawfully count toward that catch-up, so that opt-in-deferral shape
  overstates cash income (a disclosed limit). The record publishes the satisfied amount as `rmdSatisfiedAmount` with `coordination:
  'satisfiedFromTheRemainingRequirement'`; a gift above the requirement is a QCD beyond it for the excess
  (`treas-reg-1-408-8-g-projection-named-qcd-beyond-rmd`, `settled`). Worked example: age 75, a $500,000 IRA,
  $500,000 / 24.6 = $20,325.20 required; a $20,000 named gift leaves $325.20 paid in cash and taxed. One boundary
  remains: the executor refuses the whole batch whenever any gift
  leaves a positive section 170 amount to deduct, so no named QCD produces a charitable deduction — a wholly
  excluded gift leaves no §170 amount either (`irc-408-d-8-E-excluded-qcd-no-section-170-double-benefit`). An
  accepted QCD is already age-70½-eligible, so it is never an under-59½ distribution and carries no freestanding
  §72(t) exception (`irc-72-t-1-qcd-not-early-distribution-exception`). The ordering
  rule that makes an earlier cash distribution irrevocable is `treas-reg-1-408-8-b-3-rmd-first-dollars-out`.
- **Inherited accounts.** When beneficiary facts classify a schedule, `projection/simulate.ts` executes
  `classifyInheritedRegime` / `inheritedRequirementForYear` (`strategies/inheritedIra.ts`) in the annual
  ledger with per-account `InheritedAccountYearEvidence` (regime key, matrix row, requirement kind, executed and
  voluntary amounts, limitations, disclosures, refusals, citations). Supported regime keys (matrix §3,
  condensed): `ten-year-with-annual-rmds` (post-RBD designated individual; 2021–2024 notice relief ended before
  2025: `irs-notice-2022-53-2023-54-2024-35-inherited-rmd-transition-relief`), `ten-year-no-annual` (pre-RBD),
  `edb-life-expectancy`, `edb-ten-year-elected` (unsettled — IRA-agreement election), `spouse-remain-beneficiary`,
  `spouse-treat-as-own-transition` (the death-year election retains the decedent RMD:
  `treas-reg-1-408-8-c-3-spouse-as-own-death-year-rmd`), `spouse-ten-year-elected` (unsettled), `roth-ten-year-no-annual`,
  `roth-edb-life-expectancy`, plus `roth-taxability-evidence` attached to every Roth row. Divisor mechanics use
  the Single Life Table (Treas. Reg. 1.401(a)(9)-5(d)(3)(iii);
  `treas-reg-1-401-a-9-5-d-3-beneficiary-single-life-denominator`, settled for classified facts); post-RBD deaths
  apply the greater-of-owner test when facts support it
  (`treas-reg-1-401-a-9-5-d-1-ii-greater-of-employee-life-expectancy`, computed for classified facts); EDB
  life-expectancy uses the beneficiary's expectancy (`irc-401-a-9-E-ii-eligible-designated-beneficiary`, computed
  for classified facts). Both records stay `approximated`, as a kept-on-purpose convention, only for the labeled
  legacy path. An inherited account without a beneficiary block, a pre-2020 death, or a classifier refusal
  carries no status the classifier accepts, so the engine neither infers EDB status nor applies an owner arm
  there. The one accepted status that reaches that path is a surviving spouse's treat-as-own transition (S2)
  after a before-RBD death (the classifier treats every Roth as one): its pre-election years are scheduled from a synthetic S0,
  and when the Treas. Reg. 1.401(a)(9)-3(d) commencement year cannot be settled (no owner birth year, or a
  born-1959 owner's ambiguous applicable-age year) those years take the legacy schedule with a needs-review
  refusal on their evidence, and owner rules apply from the year the election takes effect. The legacy
  year-ten sweep reaches such an account only if it is still on the legacy path in the deadline year; an
  election effective by then leaves that year with no inherited distribution (simulate test E10), and owner
  rules require an RMD only when one is due (none for a Roth, and none before the spouse's applicable age). The engine does not guess that start year, and the owner arm has no role in a before-RBD death. **Fail closed:** death before 2020; an initial successor beneficiary at
  classification (matrix X2); an eligible designated beneficiary's in-horizon death
  (`irc-401-a-9-H-iii-in-horizon-beneficiary-death-successor-clock`); pre-RBD
  non-designated beneficiaries under the five-year rule
  (`irc-401-a-9-B-ii-non-designated-beneficiary-five-year-rule`,
  `treas-reg-54-4974-1-c-five-year-deadline-rmd`); post-RBD estates, trusts, and other entity
  classes under the same X3 refusal (including a see-through trust that would qualify under
  Treas. Reg. 1.401(a)(9)-4(f)) without that five-year citation; multiple beneficiaries without separate-account
  facts (`treas-reg-1-401-a-9-8-a-1-ii-separate-account-deadline`), missing or contradictory facts, and a post-RBD ten-year
  election → typed refusal; classifier refusals other than X1 project on the labeled
  `legacy-planning-approximation` path with the refusal on the evidence row. Legacy two-field accounts (no
  beneficiary block) stay on that labeled path. No schema fact can assert SECURE 2.0 §327 spouse-as-employee
  treatment; that posture is disclosed on spouse life-expectancy rows rather than refused as an assertion the plan
  cannot make. Named residuals: §1.402(c)-2(j)(4) catch-up (`treat-as-own-timing-gate-unverified`), non-qualified
  inherited-Roth earnings tax (K3 disclosure only), post-S2 contribution/conversion/QCD enablement for validators
  without year context, and Roth S2-flip basis migration into the owned Roth pool. WS5: **Accounts** is the input
  surface (beneficiary-details panel); **Results** is the full per-account schedule (regime, deadline, disclosures,
  refusals, professional-confirmation marker); **Report** is compact; CSV export carries amounts, kinds, and the
  confirmation flag; the Learning Center article explains the schedules. Planning-grade only — not filing-grade.
- Sources: [IRS Pub 590-B](https://www.irs.gov/publications/p590b), [IRS RMD FAQs](https://www.irs.gov/retirement-plans/retirement-plan-and-ira-required-minimum-distributions-faqs), [eCFR 26 CFR 1.401(a)(9)-9, Table 1 (Single Life) and Table 3 (Joint Life)](https://www.ecfr.gov/current/title-26/section-1.401(a)(9)-9).
