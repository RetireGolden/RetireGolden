/**
 * The kind of every `approximated` tax rule: why the engine computes a figure
 * the authority does not require, sorted into one of three kinds.
 *
 * - `fix`: the engine can compute the authority's figure from facts the plan
 *   already collects, so the approximation is a defect with a known home. The
 *   home is the rule's own registered implementations (`implementedBy` and
 *   `implementedByFunctions` on its record), which the ledger already
 *   publishes with their declaration lines, so a fix entry carries nothing but
 *   its kind. This count should trend to zero.
 * - `needs-fact`: the authority's figure turns on a fact the plan does not
 *   collect. `missingInput` names that fact in plain words.
 * - `convention`: a deliberate, kept-on-purpose simplification or standing
 *   process. `reason` says why, in plain words.
 *
 * Source: the B1-P2 approximations triage of the bidirectional validation plan
 * (`approximations-triage.json`), pinned at engine commit fb398216, with its
 * ids re-verified against the registry's `approximated` rules at 3a23de9c.
 * The entries transcribe its kinds, `needsFact.missingInput` and
 * `convention.reason`, with these departures.
 *
 * Rewritten for the public-text rule: two convention reasons named the "exact
 * ledger", an internal term; they now say "the full year-by-year projection"
 * (and the first spells out "the LP" as the optimizer's linear program):
 * irc-86-a-optimizer-taxable-social-security-linearization and
 * irc-1-h-optimizer-flat-fifteen-percent-preferential-rate.
 *
 * Corrected because the triage's missingInput named a fact the plan does
 * collect, so the published text now names only what it does not:
 * - ndcc-57-38-30-3-2-closed-subtraction-list: a pension's `source` already
 *   distinguishes military, federal civil-service and state or local public
 *   pensions (model/stateTaxPlanFacts.ts, pensionSourceKindSchema); only the
 *   qualified retired law enforcement class has no typed field.
 * - irc-402-c-1-pension-lump-sum-direct-rollover-eligibility: a pension's
 *   `stateEligibility.qualifiedPlanType` already records a 401(a) plan, so
 *   the qualified-trust fact is collectable; eligible-rollover-distribution
 *   and plan-permission facts are not.
 * - wi-stat-71-05-retirement-income-subtraction: every account carries its
 *   `ownerPersonId`, and the projection attributes each retirement
 *   distribution to its recipient (annualStateRetirementEvents.ts), so
 *   per-recipient income is known; the credit and election facts are not.
 *
 * Reclassified from the triage, each against the rule's own record and code:
 * - aca-26-51-815-b-3-ten-million-dollar-gain-exemption, fix to convention:
 *   the record calls the population one the engine "will essentially never
 *   see, which is a reason to record the gap rather than to model it".
 * - irc-408-d-2-C-projection-pro-rata-measurement-instant, fix to
 *   convention: the record says "NOT CORRECTED HERE, and the reason has not
 *   changed"; the only shape still reaching the fallback is a balance too
 *   large for the exact-cent boundary.
 * - irc-1411-d-modified-agi-foreign-exclusion-addback, fix to convention:
 *   the plan collects the NIIT-specific amount (annualFederalTaxFacts), the
 *   engine uses it exactly when given, and omission falls back to the broad
 *   amount as a documented compatibility approximation.
 * - ic-6-3-6-2-2-county-income-tax-shares-the-state-base, needs-fact to
 *   convention: the plan collects the rate (`assumptions.localIncomeTaxPct`,
 *   default zero) and the record calls the gap "a missing DEFAULT rather than
 *   a missing mechanism", with no statewide rate to invent.
 * - ndcc-57-38-30-3-2-d-2-qualified-dividend-exclusion, needs-fact to fix:
 *   qualified dividends come from each taxable account's dividend yield and
 *   qualified ratio and already reach the state base in full.
 * - poms-rs-00615-482-arf-crediting-months and
 *   usc-42-403-f-1-earnings-test-month-charging, convention to fix: the
 *   annual withholding and benefit the statutory month count needs are both
 *   in hand where the engine rounds its ratio instead; months in a first
 *   (grace) year stay with cfr-20-404-435-grace-year-monthly-earnings-test.
 *   Fixed on 2026-09-29 (decision D-SS-ANALYSIS-EARNINGS-TEST): the test is
 *   charged month by month and every deduction month of a reduction period is
 *   credited; both records are settled and have left this list.
 *
 * Registered as approximated after the triage, with the kind chosen in the
 * same change:
 * - usc-42-403-f-5-earnings-counted, needs-fact: registered with decision
 *   D-SS-ANALYSIS-EARNINGS-TEST (2026-09-29). The earnings test counts only a
 *   person's wage streams; a recurring income names no person and may or may
 *   not be pay for work, so the plan cannot say whose benefit it would reduce.
 * - usc-42-402-e-survivor-of-worker-who-died-before-claiming, fix: the plan
 *   already holds both birth dates, the worker's age at death, the PIA and
 *   both claim ages, which is what the statutory start and base need under
 *   the engine's existing whole-year death convention. Fixed on 2026-09-25
 *   together with usc-42-416-l-survivor-fra-age-60-attainment-cohorts; both
 *   records are settled and have left this list.
 * - irc-402A-d-2-designated-roth-five-year-period, needs-fact: registered in
 *   the independent review of decision D-APPROX-FACTS (2026-09-27), which
 *   found the Roth IRA record saying designated Roth accounts were held to
 *   the same test when the engine gives them no five-year period. The period
 *   starts with the first designated Roth contribution under each plan, a
 *   year the plan does not collect.
 * - usc-42-403-a-2-D-family-maximum-eligibility-after-disability, fix:
 *   registered in the independent check of the family maximum fix
 *   (2026-09-27). The plan holds the disability onset
 *   (incomes[].disability.onsetAge and onsetMonth), which gives the year of
 *   eligibility for the disability benefit that the statute counts.
 * - neb-rev-stat-77-2715-03-3-indexed-brackets-held-nominal, fix: registered
 *   with the indexing of Washington's deduction (decision
 *   D-2027-PUBLISHED-FIGURES, 2026-09-28). A state figure its statute indexes
 *   is held at its latest published amount in later years. Every state
 *   calculation already receives the year's cumulative inflation factor from
 *   the plan; what the engine lacks is each statute's indexing schedule, which
 *   is data it can carry, not a fact the plan must collect.
 * - va-code-58-1-322-03-optimizer-state-base-uses-federal-deduction, fix:
 *   registered in the round-three review of the same decision (F2). The
 *   optimizer's linear program lays a state's brackets over federal taxable
 *   income; the state's own deduction and exemption figures are already in
 *   the state parameters, so the zero-rate band each needs can be computed.
 * - md-tg-10-217-2026-indexed-standard-deduction, convention: reclassified
 *   from settled in the same review (F4). The Comptroller's withholding guide
 *   prints $3,400 single and its estimated-tax worksheet $3,350 and $6,700;
 *   the engine keeps the guide and the statute's rule until the 2026 Form 502
 *   instructions print the amounts.
 * - md-tg-10-105-a-3-capital-gain-surtax, fix: reclassified from settled in
 *   the same review (F7). The plan marks a primary residence and holds its
 *   sale price, so the excluded residence gain can be kept out of the surtax
 *   base; today it reaches the state calculation as ordinary capital gain.
 *
 * Reclassified when the plan began collecting the fact (decision
 * D-APPROX-FACTS, 2026-09-27):
 * - usc-42-423-c-2-ssdi-five-month-waiting-period, needs-fact to convention:
 *   the plan now collects the month the disability began
 *   (`incomes[].disability.onsetMonth`), and the engine pays from the first
 *   month after the waiting period. What stays approximated is kept on
 *   purpose: a month with no day is read as an onset after the 1st, and a
 *   blank month as January 1, the largest amount the statute allows.
 *
 * Fixed after the triage, each settled and removed from this list in the change
 * that fixed it (decision D-SS-LAW-2, 2026-09-27):
 * - poms-rs-00615-320-rib-lim-after-survivor-reduction: the widow(er) limit is
 *   applied after the age reduction, and only when the deceased was ever paid a
 *   reduced old-age benefit.
 * - usc-42-415-b-2-a-i-computation-years-five-year-dropout: the earnings window
 *   starts at 1951, so the computation years are the elapsed years less five,
 *   fixed with the contribution and benefit base table back to 1937.
 * - ri-gen-laws-44-30-12-social-security-and-pension-modification (fixed in
 *   the round-three review of D-2027-PUBLISHED-FIGURES, F5, 2026-09-28): the
 *   pension modification applies the Social Security modification's AGI
 *   limits and leaves IRA distributions out.
 *
 * Registered and fixed with the state military retirement rules (2026-10-07):
 * - ic-6-3-2-4-military-retirement-deduction, fix: a pension's `source`
 *   already says it is military, so the pack's `militaryRetirementExclusion`
 *   deducts it in full; the record is settled and has left this list.
 * - mt-mca-15-30-2120-3-n-military-retirement-subtraction, needs-fact: the
 *   five-year window of MCA 15-30-2120(9) starts with the year the recipient
 *   became a Montana resident when that came after the pay began; the plan
 *   holds no residency start or claim history, so the engine starts it at the
 *   pension's first payment (not before 2024).
 *
 * Settled and removed from this list (decision D-LIFE-TABLE-2023, 2026-09-27):
 * - ssa-table-4c6-period-life-table-vintage, a convention until then (the
 *   embedded table trailed SSA's newest one between reviewed refreshes): the
 *   engine now carries the 2023 period table SSA publishes, so the figure is
 *   the authority's and the record is settled (TaxRuleClassification); its
 *   yearly re-verification stays with volatility annuallyIndexed.
 *
 * Registered as approximated on 2026-10-06, with the state treatment of Roth
 * conversions, both needs-fact: mi-treasury-roth-conversion-at-59-and-a-half
 * and ny-tsb-m-98-7-i-roth-conversion-at-59-and-a-half. Each state counts a
 * conversion only if the owner is 59 and a half when it happens, and the plan
 * holds no date for the conversions the conversion strategy makes, so in the
 * year the owner reaches that age the engine reads January 1 and gives none.
 *
 * Fixed, settled and removed from this list (2026-10-06):
 * - nj-stat-54a-6-10-retirement-income-exclusion, a fix until then: the
 *   engine applies the gross-income limit, the tiers above $100,000, the
 *   dollar maximum for the filing status and the qualifying spouse’s
 *   payments, where it had given $50,000 to each household member 62 or older.
 * - va-code-58-1-322-03-age-deduction-and-social-security, a fix until then:
 *   the engine applies Va. Code 58.1-322.03(5) as Form 760's Age 65 and Older
 *   Deduction Worksheet computes it, against income of every kind and with its
 *   income test, where the pack had carried the $12,000 as a retirement-income
 *   exclusion and, from #710, the projection applied none of it.
 *
 * Reclassified in the review of 2026-10-26:
 * - irc-401-a-17-plan-compensation-cap, fix to needs-fact: the employer
 *   match's percent-of-pay cap is now measured on the owner's wages held to
 *   the pack's section401a17CompensationLimit (Notice 2025-67: 360,000 for
 *   2026), except for an account labelled 457b, where it had been measured on
 *   uncapped wages. What stays approximated needs a fact: wages are pooled by
 *   person across employers (annualIncomeSetup.ts wagesByPerson) and a wage
 *   stream names no sponsoring plan, so the match is measured on all of a
 *   person's pay rather than the sponsoring employer's.
 * - irc-219-g-traditional-ira-deduction-phaseout, fix to needs-fact: the
 *   phase-out applies only when the person or the spouse is an active
 *   participant (219(g)(1)), and the plan does not record that. A modeled
 *   employer account receiving contributions shows participation in that plan,
 *   but a defined benefit pension accrual or a workplace plan the household
 *   did not enter also makes a person an active participant, so reading the
 *   fact from the accounts would err in one direction. The record's own text
 *   already said the plan has no active-participant fact. A second obstacle
 *   stays with it once the fact exists: the year's modified AGI is known only
 *   after the year's withdrawals are funded, while the contribution is placed
 *   before them.
 *
 * Reclassified in the calculation validation round of 2026-11-02, both fix to
 * convention, on the precedent of
 * irc-1411-d-modified-agi-foreign-exclusion-addback above (the plan collects
 * the fact, the engine uses it exactly when given, and its absence falls back
 * to a documented compatibility approximation):
 * - irc-401-a-9-E-ii-eligible-designated-beneficiary and
 *   treas-reg-1-401-a-9-5-d-1-ii-greater-of-employee-life-expectancy. Both
 *   authorities are computed on the classified path: classifyInheritedRegime
 *   reads the beneficiary block's edbCategory, birth years and sole-beneficiary
 *   fact, and inheritedRequirementForYear runs the eligible designated
 *   beneficiary life-expectancy rows and the greater-of owner arm (an
 *   on-or-after-RBD death without ownerBirthYear is refused by
 *   deriveRbdComparison, so no classified row divides by the beneficiary arm
 *   alone for want of it). What stays approximated is only the labeled legacy
 *   path, inheritedForcedAmount. Two kinds of account reach it. Most hold no
 *   status the classifier accepts (a refused account may still carry an
 *   owner birth year, which is not used once the classifier has refused the
 *   account): a traditional account with no beneficiary block has no
 *   relationship or decedent birth date; a pre-2020 death falls under the
 *   pre-SECURE regime the inherited regime matrix leaves out of scope (X1);
 *   the remaining classifier refusals that land there (successor
 *   beneficiary, several beneficiaries without separate accounts, employer
 *   plans whose terms may impose the ten-year rule, missing or contradictory
 *   facts) turn on facts the plan has no field for or facts the classifier
 *   has already found unreliable. The other holds an accepted status whose
 *   schedule cannot be started: a surviving spouse's treat-as-own transition
 *   (S2) classifies, but simulatePlan sizes its pre-election years from a
 *   synthetic S0 (election 'none'), and when the death was before the RBD
 *   (the classifier treats every Roth as one) that S0 refuses if the Treas. Reg.
 *   1.401(a)(9)-3(d) commencement year cannot be settled (no ownerBirthYear,
 *   or a born-1959 owner's ambiguous applicable-age attain year). Those
 *   years then fall onto the legacy path with the needs-review refusal on
 *   their evidence, and owner rules apply from the year the election takes
 *   effect. The legacy year-ten sweep reaches such an account only if it is
 *   still on the legacy path in the deadline year; in
 *   simulate.inheritedRegimeExecution.test.ts E10 the election takes effect
 *   in that year (2030), so it carries no inherited distribution (review of
 *   PR #834, r5-1). Owner rules then require an RMD only when one is due:
 *   followsOwnerRmds admits no Roth, and a traditional account's owner
 *   requirement is zero before the spouse's applicable age
 *   (simulate.spousalElectionYearOwnerRmd.test.ts); E10's traditional account
 *   and older spouse happen to owe one (r6-1). That fallback is
 *   always a before-RBD death, so the greater-of owner arm, which governs
 *   only on or after the RBD, has no role in it. Applying either rule on the
 *   legacy path would mean inventing a beneficiary category or a
 *   commencement year, or trusting refused facts. The estate, trust and
 *   entity refusal (X3) does not reach this path at all. The published
 *   reasons say the life-expectancy schedule is the default for an eligible
 *   heir, not the only outcome: a pre-RBD ten-year election (R3a, S3), a
 *   minor child's majority-plus-ten deadline (R3) and a spouse's treat-as-own
 *   transition (S2) each change it (review of PR #834, r1-1).
 *
 * Fixed in the calculation validation round of 2026-11-09, the three
 * disability family records the triage paired:
 * - usc-42-402-c-2-ssdi-spouse-auxiliary, fix: the current spouse on a
 *   disabled worker's record is paid from his first disability month rather
 *   than his retirement claim age, and is suspended with him when earnings
 *   above SGA suspend his benefit (42 U.S.C. 425(a)). Settled and removed
 *   from this list.
 * - usc-42-403-a-2-D-family-maximum-eligibility-after-disability, fix: the
 *   retirement and survivor maximum takes the bend points of the earlier of
 *   the year the disability began and the year of attaining 62. Settled and
 *   removed from this list.
 * - usc-42-403-a-6-ssdi-family-maximum, fix to needs-fact: while the worker
 *   is entitled to disability benefits the spouse is held to the disability
 *   maximum, with 85 percent of the AIME taken from the earnings computation
 *   when the PIA comes from an earnings history. What stays approximated
 *   needs a fact: an entered PIA comes with no AIME, so the engine takes the
 *   150 percent of PIA ceiling, the largest maximum the statute allows. The
 *   AIME is not worked back from the PIA formula: an entered PIA carries
 *   cost-of-living increases each rounded down to the dime and may reflect
 *   recomputations, so more than one AIME can lie behind it.
 *
 * Settled in the calculation validation round of 2026-11-16, the two
 * remarriage gates on a survivor benefit from a former spouse's record:
 * - cfr-20-404-335-ordinary-widow-eligibility and
 *   cfr-20-404-336-e-surviving-divorced-remarriage, fix: a couple member is
 *   married while the current spouse lives, and 20 CFR 404.335(e) and
 *   404.336(e) pay a married widow(er) only when an exception applies. A blank
 *   remarriage age establishes none, so it is now refused as a remarriage
 *   before 60 is, and the benefit starts with the January after the current
 *   spouse's death, reduced for the age then. Until then a blank age was read
 *   as no remarriage and paid while the claimant was still married. The
 *   disability-related alternatives in (e)(2) and (e)(3) are not modeled,
 *   since the plan has no disabled widow(er) fact; both records disclose
 *   them. Both settled and removed from this list.
 *
 * Settled in the calculation validation round of 2026-11-23:
 * - usc-42-415-b-2-b-disability-freeze-aime-exclusion, fix: a disability the
 *   plan gives that began before the year the worker attains 62 now makes the
 *   earnings computation the disability one. The onset year is the year of
 *   eligibility, so the indexing year is the second year before it and its
 *   bend points price the PIA; the elapsed years end with the year before the
 *   onset; and, for a first entitlement after June 1980, one year is dropped
 *   for each five elapsed years, at most five, with at least two years
 *   averaged. An onset before 1979 keeps the ordinary computation, a stated
 *   limit, as is the onset year's use for a late-year onset whose waiting
 *   period begins the next year. Until then the onset only placed the
 *   payments, and the PIA was the computation for the year of 62. Settled and
 *   removed from this list. The two other Social Security earnings records in
 *   that round stay fix: usc-42-415-b-2-b-ii-iii-initial-computation-base-window,
 *   which also bounds the disability computation's window, and
 *   usc-42-415-f-2-post-entitlement-pia-recomputation, which needs the PIA
 *   recomputed inside the projection from the wages of later years.
 *
 * Fixed, settled and removed from this list (2026-12-07):
 * - treas-reg-1-408-8-g-projection-named-qcd-beyond-rmd, fix: a named
 *   charitable gift scheduled for a year now counts toward its donor's
 *   required distribution. The part of the requirement the gift will meet is
 *   held out of the cash distribution before it is paid, so only the balance
 *   is paid in cash and taxed, and the account gives up the requirement once
 *   rather than the requirement and the gift. Until then every named gift was
 *   paid on top of a requirement already paid in full.
 *
 * Fixed, settled and removed from this list (2026-12-14):
 * - treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract, fix:
 *   the QLAC premium cap is now one running total per individual across
 *   every contract bought for that person, opened at the premiums the plan
 *   records for QLACs dated before the projection and charged with every QLAC
 *   premium funded in an earlier projected year or earlier in the same year's
 *   purchase order. A premium above the room left is reduced to it with a
 *   warning, the excess stays in the funding account, and the contract pays
 *   the share of its quote its premium bought. Until then each contract was
 *   held to the whole cap on its own.
 *
 * Fixed, settled and removed from this list (2026-12-21), both in
 * tax/federalTax.ts:
 * - irc-170-p-projection-nonitemizer-deduction-not-allowed, fix: a household
 *   that does not itemize now subtracts the 170(p) charitable deduction beside
 *   the standard deduction (the plan's charitable figure, read as cash to a
 *   public charity as the itemized path reads it, up to $1,000 or $2,000 on a
 *   joint return and 60 percent of AGI, with no 0.5 percent floor), and the
 *   itemize election weighs the itemized total against both together. Until
 *   then the charitable figure was discarded whenever the standard deduction
 *   won.
 * - irc-164-b-7-B-magi-phasedown, fix: the SALT limitation is reduced by 30
 *   percent of modified AGI over $500,000 for 2025, $505,000 for 2026 and
 *   101 percent of the preceding year's figure after that, not below
 *   $10,000, for 2025 through 2029, on the itemized path and the AMT
 *   add-back alike. Until then the full scheduled limitation applied at
 *   every income.
 * Registered in the same change, needs-fact:
 * irc-170-p-projection-charitable-figure-character-assumed. The 170(p)
 * allowance counts only cash given this year to a public charity, and the
 * plan's one charitable figure does not say which part of it is.
 *
 * In the calculation validation round of 2026-12-28, both in
 * projection/internal/annualContributionsAndEmployerMatch.ts, following
 * decision D-ROTH-OVER-LIMIT-CUT-DOWN (2026-10-26: a Roth IRA contribution
 * above the income limit is cut to it, not charged the excise):
 * - irc-408A-c-3-roth-contribution-agi-phase-out, fix to convention: each
 *   owner's Roth IRA contributions are held to the 408A(c)(3) limit, the
 *   408A(c)(2)(A) amount reduced by modified AGI over the applicable dollar
 *   amount (projection/rothIraIncomeLimit.ts), and a planned contribution
 *   above it is cut with the contribution-limit warning. Until then a Roth
 *   IRA contribution was allowed at any income. What stays approximated is
 *   the year whose modified AGI is read: the year's own depends on the
 *   withdrawals funded after the contribution is placed, so the prior
 *   projected year's stands in, as for SSA-44 relief, and the first projected
 *   year applies no income limit. Each settled year is measured on its own
 *   modified AGI, and a projection warning names the years where that
 *   disagrees with the stand-in.
 * - irc-4973-a-b-f-ira-and-roth-excess-contribution-excise, fix, settled and
 *   removed from this list: with the Roth income limit applied, the ledger
 *   holds no IRA or Roth IRA excess on the modified AGI it measures, so no
 *   excise arises to price; an excess the stand-in lets through is the Roth
 *   income-limit record's disclosed error.
 *
 * This text is published. `scripts/rules-coverage.mjs` writes each entry onto
 * its rule in the ledger (`DOCS/operations/rule-coverage/`), and the public
 * methodology site renders it in its known-limits table, so every string must
 * read as plain words to a member of the public: no dashes used as punctuation
 * and none of the internal test vocabulary `publicText.ts` bans. The titles of
 * these rules, which the site prints beside each entry, are held to the same
 * rule, by `publicText.conformance.test.ts` like every other rendered field.
 *
 * A rule reclassified out of `approximated`, newly classified into it, or
 * fixed must update its entry here in the same change, and a change of kind
 * updates the pinned counts. The type below makes a missing or stale key a
 * compile error, the conformance suite checks the keys, the shapes and the
 * counts by kind, and the public-text suite checks the text.
 */
import type { TAX_RULE_REGISTRY, TaxRuleId } from './taxRuleRegistry.js'

export type ApproximationKind = 'fix' | 'needs-fact' | 'convention'

export type ApproximationEntry =
  | { readonly kind: 'fix' }
  | { readonly kind: 'needs-fact'; readonly missingInput: string }
  | { readonly kind: 'convention'; readonly reason: string }

/** The registry ids classified `approximated`: exactly the keys this module must carry. */
export type ApproximatedTaxRuleId = {
  [Id in TaxRuleId]: (typeof TAX_RULE_REGISTRY)[Id]['classification'] extends 'approximated' ? Id : never
}[TaxRuleId]

export const APPROXIMATION_KINDS: Readonly<Record<ApproximatedTaxRuleId, ApproximationEntry>> = Object.freeze({
  'aca-26-51-815-b-3-ten-million-dollar-gain-exemption': { kind: 'convention', reason: 'a single gain above $10 million is outside the households the planner is built for, so the exemption above that amount is left out on purpose' },
  'al-form40-defined-benefit-414j-exemption': { kind: 'fix' },
  'al-form40-personal-and-dependent-exemptions-not-modeled': { kind: 'fix' },
  'al-form40-standard-deduction-agi-slide': { kind: 'fix' },
  'ars-43-1022-2-government-pension-exclusion': { kind: 'fix' },
  'ars-43-1022-22-long-term-capital-gain-subtraction': { kind: 'needs-fact', missingInput: 'acquisition date and long-term character for each Arizona gain lot' },
  'ars-43-1023-e-age-65-exemption': { kind: 'fix' },
  'cfr-20-404-1592-trial-work-period': { kind: 'convention', reason: 'future monthly service cannot be recovered from annual earnings without fabricated history' },
  'cfr-20-404-1592a-extended-period-of-eligibility': { kind: 'convention', reason: 'future month-by-month SGA is unknowable from annual wages' },
  'cfr-20-404-211-d-3-indexed-earnings-nearer-penny': { kind: 'fix' },
  'cfr-20-404-331-living-divorced-spouse-eligibility': { kind: 'needs-fact', missingInput: 'worker entitlement and fully-insured status plus exact divorce date' },
  'cfr-20-404-435-grace-year-monthly-earnings-test': { kind: 'convention', reason: 'annual plans cannot credibly place future earnings in service versus non-service months' },
  'ct-cgs-12-701-20-b-social-security-retirement': { kind: 'fix' },
  'de-code-30-1106-social-security-retirement-subtractions': { kind: 'fix' },
  'de-pit-est-2026-qss-standard-deduction-joint-mapper': { kind: 'fix' },
  'ga-code-48-7-27-retirement-and-social-security-exclusion': { kind: 'fix' },
  'hi-hrs-235-7-pension-and-social-security': { kind: 'fix' },
  'ic-6-3-1-3-5-exemptions-not-a-standard-deduction': { kind: 'fix' },
  'ic-6-3-2-3-7-civil-service-annuity-age-62': { kind: 'fix' },
  'ic-6-3-6-2-2-county-income-tax-shares-the-state-base': { kind: 'convention', reason: 'the county tax uses the local income tax rate set in the plan, which is zero unless entered, because county rates vary and there is no published statewide rate to use instead' },
  'irc-1-h-1-E-unrecaptured-section-1250-gain': { kind: 'fix' },
  'irc-1-h-optimizer-flat-fifteen-percent-preferential-rate': { kind: 'convention', reason: 'a constant rate keeps the optimizer linear and the full year-by-year projection re-prices its choice' },
  'irc-1014-a-1-basis-at-death-fair-market-value': { kind: 'fix' },
  'irc-1091-a-wash-sale-thirty-day-window': { kind: 'convention', reason: 'future security lots and replacement purchases cannot be forecast credibly in an aggregate-account plan' },
  'irc-121-a-b-principal-residence-eligibility-tests': { kind: 'needs-fact', missingInput: 'ownership/use history, prior exclusion date, and disqualifying expatriation facts' },
  'irc-1212-b-2-zero-income-section-1211-allowance-preserves-carryforward': { kind: 'fix' },
  'irc-1411-d-modified-agi-foreign-exclusion-addback': { kind: 'convention', reason: 'when the plan leaves out the foreign exclusion amount specific to the net investment income tax, the broader foreign exclusion amount stands in for it; an amount the plan gives is used as given' },
  'irc-163-h-3-E-i-pmi-qualified-residence-interest-restart': { kind: 'needs-fact', missingInput: 'annual qualified mortgage-insurance premiums' },
  'irc-163-h-3-F-acquisition-indebtedness-limit': { kind: 'needs-fact', missingInput: 'acquisition-debt balance, origination date, and qualified-residence use per mortgage' },
  'irc-165-c-personal-use-sale-loss-nondeductible': { kind: 'needs-fact', missingInput: 'profit-motive versus personal-use status of the sold property' },
  'irc-170-b-1-G-projection-cash-ceiling-not-applied': { kind: 'needs-fact', missingInput: 'opening charitable carryforward by contribution class and expiration year' },
  'irc-170-p-projection-charitable-figure-character-assumed': { kind: 'needs-fact', missingInput: 'whether each charitable gift is cash, given to a public charity, and paid in the year it is entered for' },
  'irc-213-a-medical-expense-deduction': { kind: 'needs-fact', missingInput: 'annual unreimbursed qualifying medical expenses by tax category' },
  'irc-219-g-traditional-ira-deduction-phaseout': { kind: 'needs-fact', missingInput: 'whether each person was an active participant in a workplace retirement plan, including a pension, during the year' },
  'irc-223-b-2-7-projection-coverage-proration-and-medicare': { kind: 'needs-fact', missingInput: 'monthly HSA eligibility, HDHP tier, and Medicare-entitlement month per owner' },
  'irc-223-f-4-C-hsa-age-65-annual-proxy': { kind: 'convention', reason: 'annual HSA withdrawals have no date, so the day-after-65 boundary cannot be located honestly' },
  'irc-223-f-8-B-estate-predeath-expense-reduction': { kind: 'needs-fact', missingInput: 'death-date HSA value, legal beneficiary class, and qualifying expenses timely paid' },
  'irc-401-a-17-plan-compensation-cap': { kind: 'needs-fact', missingInput: 'which employer pays each wage, so a workplace plan\'s match is measured on that employer\'s pay alone' },
  'irc-401-a-9-C-i-II-still-working-exception': { kind: 'needs-fact', missingInput: 'still-employed-by-sponsor and five-percent-owner status per employer plan and year' },
  'irc-401-a-9-C-i-elected-deferral-ignores-attainment-year-distributions': { kind: 'fix' },
  'irc-401-a-9-E-ii-eligible-designated-beneficiary': { kind: 'convention', reason: "an inherited IRA entered without beneficiary details, or with details that describe a case the planner does not schedule (an heir of an heir, several heirs sharing one account, a workplace plan, a death before 2020, or details that are missing or conflict), keeps the ten-year schedule rather than guess whether the heir may stretch payments over their own life; a surviving spouse who later treats the account as their own also keeps it for the years before that choice when the owner died before the required beginning date (the planner treats every Roth IRA that way) and the year the spouse's yearly amounts would start cannot be set from the owner's birth year, because it is missing or, for an owner born in 1959, the age at which the owner's own distributions would have begun is unsettled, rather than guess that year, though an account that has become the spouse's own by the tenth year is not emptied as an inherited account but follows the owner rules; once complete details for a case the planner schedules are entered, an eligible heir takes yearly amounts over their life expectancy by default, while a minor child's account is emptied within ten years of turning 21, an elected ten-year schedule keeps its deadline, and a surviving spouse who treats the account as their own follows the owner rules" },
  'irc-401-c-2-earned-income-not-modeled': { kind: 'needs-fact', missingInput: 'annual net self-employment earnings eligible as section 219 compensation' },
  'irc-402-c-1-pension-lump-sum-direct-rollover-eligibility': { kind: 'needs-fact', missingInput: 'eligible-rollover-distribution and plan-permission facts for the pension offer' },
  'irc-402-c-4-B-rmd-not-eligible-rollover-distribution': { kind: 'fix' },
  'irc-402A-d-2-designated-roth-five-year-period': { kind: 'needs-fact', missingInput: 'the first year each person made a designated Roth contribution under each employer plan, or under an earlier plan whose designated Roth account was rolled into it' },
  'irc-408-d-2-C-annuity-contract-close-of-year-value': { kind: 'convention', reason: 'future insurer FMV or actuarial reserve cannot be inferred without inventing contract economics' },
  'irc-408-d-2-C-projection-pro-rata-measurement-instant': { kind: 'convention', reason: "an IRA balance above about 90 trillion dollars cannot be held to the cent, so that year measures the IRA value before the year's growth instead of after it; no real household reaches that size" },
  'irc-408-d-2-estate-household-basis-allocation': { kind: 'fix' },
  'irc-408-d-8-B-ii-projection-annual-age-proxy': { kind: 'convention', reason: 'the annual legacy gift has no execution date and an invented future date would be false precision' },
  'irc-408A-c-3-roth-contribution-agi-phase-out': { kind: 'convention', reason: "a year's own modified AGI depends on the withdrawals funded after its contributions are placed, so the Roth IRA income limit is measured on the prior projected year's modified AGI and not applied in the first projected year; a warning names each year whose own modified AGI disagrees" },
  'irc-408A-d-2-roth-qualified-distribution': { kind: 'needs-fact', missingInput: 'the first year each person put money into any Roth IRA, which the plan takes as five or more years ago when a Roth IRA holds money at the start, and as the plan\'s own first contribution or conversion when a person\'s Roth IRAs start empty' },
  'irc-408A-d-4-B-converted-layer-taxable-portion-first': { kind: 'fix' },
  'irc-408A-d-4-B-same-year-conversion-aggregation': { kind: 'fix' },
  'irc-414-v-1-plan-permitted-catch-up': { kind: 'needs-fact', missingInput: 'whether each sponsoring plan permits catch-up contributions' },
  'irc-414-v-7-A-prior-year-fica-wage-proxy': { kind: 'convention', reason: 'exact future Box 3 wages by sponsor are unknowable over decades; the entered proxy is treated as zero when omitted' },
  'irc-4973-a-g-hsa-excess-contribution-excise': { kind: 'needs-fact', missingInput: 'year-end uncorrected HSA excess after monthly eligibility and corrections' },
  'irc-57-a-5-private-activity-bond-interest-amt-preference': { kind: 'convention', reason: 'future holdings lack issue-level identity and carve-out facts; guessing decades-out PAB mix would falsely exactify an AMT screen' },
  'irc-72-e-8-D-pre-1987-employee-contributions': { kind: 'convention', reason: 'administrator-only 1986 records are not reasonably recoverable for long-range household planning' },
  'irc-72-t-2-A-i-age-59-half-annual-proxy': { kind: 'convention', reason: 'annual withdrawals have no date, so a day-exact 59.5 boundary would fabricate timing' },
  'irc-72-t-2-A-v-rule-of-55-separation-proxy': { kind: 'needs-fact', missingInput: 'actual separation date and sponsoring-employer account identity' },
  'irc-72-t-3-B-sepp-separation-annual-proxy': { kind: 'needs-fact', missingInput: 'actual separation date and sponsoring-employer identity for the SEPP account' },
  'irc-83-a-equity-compensation-execution-character': { kind: 'fix' },
  'irc-86-a-optimizer-taxable-social-security-linearization': { kind: 'convention', reason: "the optimizer's linear program requires a linear candidate objective and the full year-by-year projection re-prices candidates" },
  'la-rs-47-44-2-public-bucket-overreach': { kind: 'fix' },
  'md-tax-10-209-pension-exclusion': { kind: 'fix' },
  'md-tg-10-105-a-3-capital-gain-surtax': { kind: 'fix' },
  'md-tg-10-217-2026-indexed-standard-deduction': { kind: 'convention', reason: 'the Comptroller has printed two different 2026 amounts, so the engine keeps the withholding guide and the statute rule until the 2026 Form 502 instructions settle it' },
  'me-mrs-36-5122-2-m2-m3-2026-pension-deduction': { kind: 'fix' },
  'mi-mcl-206-30-retirement-and-ss': { kind: 'fix' },
  'mi-treasury-roth-conversion-at-59-and-a-half': { kind: 'needs-fact', missingInput: 'the date of each Roth conversion the conversion strategy makes' },
  'mn-stat-290-0132-subd-26-social-security-inclusion': { kind: 'fix' },
  'mo-dor-2026-rate-schedule-and-standard-deduction': { kind: 'fix' },
  'ms-27-7-21-personal-and-age-65-exemptions': { kind: 'fix' },
  'ms-combined-return-runs-the-schedule-per-spouse': { kind: 'fix' },
  'ms-early-or-excess-distribution-not-exempt': { kind: 'fix' },
  'mt-mca-15-30-2120-3-g-age-65-subtraction': { kind: 'fix' },
  'mt-mca-15-30-2120-3-n-military-retirement-subtraction': { kind: 'needs-fact', missingInput: 'the year the household became a Montana resident, and whether the subtraction was claimed before a move away' },
  'ndcc-57-38-30-3-2-closed-subtraction-list': { kind: 'needs-fact', missingInput: 'whether a public pension is a qualified retired law enforcement (peace officer) benefit' },
  'ndcc-57-38-30-3-2-d-2-qualified-dividend-exclusion': { kind: 'fix' },
  'ne-stat-77-2716-public-pension-exemption': { kind: 'fix' },
  'neb-rev-stat-77-2715-03-3-indexed-brackets-held-nominal': { kind: 'fix' },
  'nm-stat-7-2-5-14-social-security-and-federal-standard': { kind: 'fix' },
  'notice-2004-50-a-39-prior-section-213-deduction': { kind: 'needs-fact', missingInput: 'per-expense prior-section-213-deduction status' },
  'notice-2008-59-a-41-hsa-establishment-date-per-account': { kind: 'needs-fact', missingInput: 'HSA establishment date and relate-back facts per account' },
  'notice-2022-6-3-02-e-1-projection-contribution-during-series': { kind: 'fix' },
  'ny-government-pension-issuer-qualification-not-modeled': { kind: 'fix' },
  'ny-tax-612-c-3-a-pension-annuity-exclusion': { kind: 'convention', reason: 'annual pension income has no payment date for an honest intra-year 59.5 gate' },
  'ny-tsb-m-98-7-i-roth-conversion-at-59-and-a-half': { kind: 'needs-fact', missingInput: 'the date of each Roth conversion the conversion strategy makes' },
  'oh-rev-code-5747-01-social-security-and-public-pension': { kind: 'fix' },
  'ok-stat-68-2358-retirement-and-social-security': { kind: 'fix' },
  'or-lro-2026-rate-schedule-and-standard-deduction': { kind: 'fix' },
  'pa-pit-retirement-benefits-not-compensation': { kind: 'needs-fact', missingInput: 'plan age or service requirement and satisfaction at separation' },
  'pl-116-94-div-o-sec-401-b-1-post-2019-inherited-regime-boundary': { kind: 'fix' },
  'sc-code-12-6-1170-retirement-income-deduction': { kind: 'fix' },
  'treas-reg-1-1012-1-c-lot-basis-and-holding-period': { kind: 'convention', reason: 'specific-lot selection decades ahead is unknowable where the plan stores aggregate basis' },
  'treas-reg-1-1275-7-f-1-deflation-adjustment-income': { kind: 'fix' },
  'treas-reg-1-401-a-9-5-d-1-ii-greater-of-employee-life-expectancy': { kind: 'convention', reason: "after a death past the required beginning date, an inherited IRA entered without beneficiary details, or with details that describe a case the planner does not schedule (a death before 2020, several heirs sharing one account, an heir of an heir, a workplace plan, or details that are missing or conflict), has each yearly amount divided by the heir's life expectancy alone, even when the owner's birth year was entered, because the rest of the schedule cannot be set from those details; once complete details for a case the planner schedules are entered, including the owner's birth year, the longer of the heir's and the owner's life expectancy is used" },
  'treas-reg-1-408-8-projection-sub-cent-distribution-discharge': { kind: 'convention', reason: 'a sub-cent amount cannot be transferred or represented in the exact-cent journal' },
  'treas-reg-1-72-5-b-2-joint-and-survivor-expected-return': { kind: 'fix' },
  'treas-reg-1-72-7-refund-feature-investment-adjustment': { kind: 'fix' },
  'usc-42-1395r-i-3-1395w-113-a-7-optimizer-beneficiary-month-exposure': { kind: 'convention', reason: 'future enrollment and death months are not credible beneficiary-year inputs' },
  'usc-42-1395r-i-4-a-i-irmaa-magi-foreign-exclusion-addback': { kind: 'fix' },
  'usc-42-1395r-i-5-optimizer-uniform-threshold-indexing': { kind: 'fix' },
  'usc-42-403-a-6-ssdi-family-maximum': { kind: 'needs-fact', missingInput: 'the average indexed monthly earnings behind a disabled worker\'s benefit amount when that amount is entered directly rather than computed from an earnings history' },
  'usc-42-403-f-5-earnings-counted': { kind: 'needs-fact', missingInput: 'whose work a recurring income pays for, if any: the person it is earned by' },
  'usc-42-415-b-2-b-ii-iii-initial-computation-base-window': { kind: 'fix' },
  'usc-42-415-f-2-post-entitlement-pia-recomputation': { kind: 'fix' },
  'usc-42-423-c-2-ssdi-five-month-waiting-period': { kind: 'convention', reason: 'the plan asks for the month a disability began but not the day, so the month is read as a start after the 1st, and a blank month as January 1, the earliest start and so the largest amount the law allows for that year' },
  'va-code-58-1-322-03-optimizer-state-base-uses-federal-deduction': { kind: 'fix' },
  'vt-stat-32-5830e-social-security-inclusion': { kind: 'fix' },
  'wi-schedule-sb-line-5-long-term-capital-gain-exclusion': { kind: 'fix' },
  'wi-stat-71-05-retirement-income-subtraction': { kind: 'needs-fact', missingInput: 'restricted-credit or election status' },
})
