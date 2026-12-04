# California (CA) — state income tax for retirement planning

Tax year: 2026 pack (deduction from 2026 Form 540-ES; bracket arrays retained from 2025 Schedule X/Y). Researched 2026-09-07.

## Summary
- Broad individual income tax: **yes** (graduated, 1%–12.3%, plus 1% Mental Health Services surcharge over $1M)
- Taxes Social Security benefits: no (fully exempt)
- Long-term capital gains: taxed as ordinary income (no preferential rate)
- Retirement income (pension, IRA, 401k): generally taxed; no broad exclusion

## Proposed StateTaxParams (2026 pack)
- code: "CA"
- name: "California"
- hasIncomeTax: true
- taxesSocialSecurity: false
- capitalGainsAsOrdinary: true
- standardDeduction: { single: 5706, marriedFilingJointly: 11412 }
- brackets.single (retained 2025 Schedule X; not final TY2026):
  - 1% from $0
  - 2% from $11,079
  - 4% from $26,264
  - 6% from $41,452
  - 8% from $57,542
  - 9.3% from $72,724
  - 10.3% from $371,479
  - 11.3% from $445,771
  - 12.3% from $742,953
- brackets.marriedFilingJointly (retained 2025 Schedule Y; not final TY2026):
  - 1% from $0
  - 2% from $22,158
  - 4% from $52,528
  - 6% from $82,904
  - 8% from $115,084
  - 9.3% from $145,448
  - 10.3% from $742,958
  - 11.3% from $891,542
  - 12.3% from $1,485,906
- Engine breakpoints: $11,079 / $26,264 / $41,452 / $57,542 / $72,724 / $371,479 / $445,771 / $742,953 single and $22,158 / $52,528 / $82,904 / $115,084 / $145,448 / $742,958 / $891,542 / $1,485,906 MFJ (continuous mathematical representation of the retained 2025 schedules).
- retirement: { kind: "none" }

## Retirement-income detail
California fully exempts Social Security benefits. Private and public pensions
and traditional IRA/401(k) distributions are **fully taxable** as ordinary income
with no age-based exclusion, so this maps to `retirement: { kind: "none" }`.
California taxes long-term capital gains at full ordinary rates (no preferential
treatment), so `capitalGainsAsOrdinary: true`.

The 2026 estimated-tax worksheet (Form 540-ES line 2b) lists a **$5,706** standard
deduction for single/MFS and **$11,412** for MFJ/HOH/QSS. The pack stores those
published amounts in its supported single/MFJ deduction cells. Bracket arrays
remain the **2025** Schedule X/Y rate schedules carried in `year2026.ts`; a final
TY2026 resident-return schedule was not established in this delivery.

## HSA nonconformity (Schedule CA)
California does not conform to IRC §223. The leaf helper
`californiaHsaAccountAdjustment` / pack `hsaConformity: 'nonconformingCalifornia'`:
- Adds the federal HSA deduction and federally excluded employer contribution.
- Includes current interest, dividends, and realized gains.
- Subtracts the federally included nonqualified HSA distribution present in the
  ordinary-income starting point (Schedule CA line 8f).
- Does **not** treat a qualified cash withdrawal as a new subtraction that can
  create negative income, and does **not** apply the Archer MSA 12.5% line 8e
  penalty path to ordinary HSA withdrawals.
Money facts distinguish known zero from unknown; unknown fails closed.

## Simplifications / not modeled
- FTB directs filers to the **tax table through $100,000** of taxable income while
  the engine uses **continuous** Schedule X/Y breakpoints at all incomes. Lower-income
  continuous-schedule behavior is disclosed but is **not** an FTB table oracle and
  is outside the settled deduction record.
- The 1% Mental Health Services Tax surcharge on taxable income over $1,000,000 (pushing the top effective rate to 13.3%) is omitted — out of range for the planner's audience.
- Personal/dependent exemption credits not modeled.
- Standard-deduction and exemption-credit phase-outs at high income not modeled.
- Final 2026 resident-return figures, itemization, credits, unsupported filing-status routing, and whole-return accuracy are outside this delivery.
- Calendar-year record expires after 2026; `stateParamsFor` may reuse the 2026 pack in later plan years as a planning stand-in.

## Citations
- https://www.ftb.ca.gov/forms/2026/2026-540-es-instructions.html — 2026 Form 540-ES estimated-tax worksheet line 2b: $5,706 / $11,412 standard deduction.
- https://www.ftb.ca.gov/forms/2025/2025-540-tax-rate-schedules.pdf — retained 2025 Schedule X/Y bracket thresholds and rates 1%–12.3%.
- https://www.ftb.ca.gov/forms/2025/2025-540-instructions.html — Social Security exempt; tax table through $100,000.

## California taxes HSA contributions and current earnings without taxing basis twice (verified 2026-09-12)

California reverses the federal HSA deduction and excluded employer contributions and includes current HSA interest, dividends and realized gains. Federally taxable nonqualified HSA withdrawals are removed from that federal starting component; qualified cash withdrawals are not a second deduction. Separate state basis and disposition facts prevent taxing principal twice. Unknown annual activity or basis is incomplete, not known zero. State basis must remain keyed by owner/account and be committed only for an accepted annual result.

Registered as `ca-hsa-state-basis-nonconformity`. Authority: [FTB 2025 Schedule CA, HSA earnings](https://www.ftb.ca.gov/forms/2025/2025-540-ca-instructions.html), [California R&TC 17201(d)](https://leginfo.legislature.ca.gov/faces/codes_displaySection.xhtml?sectionNum=17201.&lawCode=RTC).

The addition uses asserted `hsaYearEvidence` for that account, owner, year, and state. The funding caller passes the federal HSA deduction actually netted from ordinary income, including zero when it did not model a contribution. That runtime amount replaces an asserted deduction; a differing assertion remains diagnostic only (#882). A characterized withdrawal's amounts, including a genuine zero in a category the withdrawal did not use, replace evidence for those categories.

### Which evidence reaches the year (2026-11-03)

Registered as `state-hsa-evidence-runtime-merge-and-completeness`. The FTB instruction settles only that HSA earnings are taxable in California in the year earned. Which plan inputs make up the year is an engine input convention, recorded in that record's convention rationale; the pricing stays `ca-hsa-state-basis-nonconformity`, and New Jersey's `nj-hsa-state-basis-nonconformity`. `projection/internal/stateRetirementFactsAdapter.ts#hsaAccountYearFactsForYear` selects the year's facts once, for the projection's residence state (the year-end state):

- Only evidence rows for that state and year are read. Another state's row, and its basis, never reaches the collection.
- An empty runtime list is merged with that state's evidence like any other runtime list. Until 2026-11-03 it returned a complete `[]` first, dropping, for example, a row asserting $1,200 of 2026 California HSA interest (about $112 of California tax at 9.3%) while the year read complete (#805). With no rows the year is the known-empty `[]` when a runtime list was passed or the plan marks that state's HSA year complete.
- A year the plan marks `unknown` for that state is unavailable (`undefined`), even when evidence or runtime rows exist, so the California leaf reports `ca-hsa-activity-unavailable` rather than pricing the rows as the whole year. Until 2026-11-03 an unknown mark was read only when there were no rows.
- With no residence state the facts are unavailable. Until 2026-11-03 every state's rows were returned, so one account's California and New Jersey rows could reach a single state computation (#804). The adapter has no warning channel, so it does not pick one row and warn.

This is an adapter-contract fix. No simulatePlan path is known to have reached the old empty-list result: plan validation (`checkStateTaxPlanFacts`) requires HSA evidence to name a plan HSA account, and the funding caller projects a row for every HSA account, while the other callers historically passed no runtime list (conversion probes now pass modeled deductions too, #882). The unknown-mark change is reachable from simulatePlan (`projection/simulate.stateAnnualSources.test.ts`, "withholds the CA HSA collection for a year the plan marks hsa unknown, even with a complete asserted row").

Selection is year-level; pricing is per slice. In a move year every slice of `tax/stateTax.ts#computeSplitYearResult` receives the one collection selected for the year-end state. A California or New Jersey slice that is not the year-end state is marked incomplete (`state-rich-split-year-adapter-required`, missing `stateHsaAccountYearFacts`, pinned in `tax/statePartYear.caps.rules.test.ts`) but is still priced on that collection, and only the year-end state's completeness mark is read. Building each slice's own state's HSA facts is a follow-up, not part of this change.

Fixtures: `projection/internal/stateRetirementFactsAdapter.test.ts`, the five `describeRule('state-hsa-evidence-runtime-merge-and-completeness', …)` suites, on plans that pass validation; they also pin runtime zero-deduction precedence (#882, superseding #803).

## Part-year residents (2026-10-08)

Method (b), 2025 Form 540NR (the booklet returned 403; the method rests on its lines 36 and 37 as read in search snippets): the tax on all income times California AGI over total AGI; no capped retirement exclusion (ca-rtc-17132-9-10-military-retirement-exclusions). The 2026 figures carry it as `partYear: { method: 'incomePercentage', ratioBasis: 'stateIncome', exclusionCap: 'full' }` (params/state/data/year2026.ts), priced by tax/stateTax.ts#computeSplitYearResult on the income tax/statePartYear.ts#allocateSplitYear gives the months resident: a dated distribution or QCD transfer whole in the slice of its month, Social Security by the months paid, everything else by the months. Line 31 takes the tax on all income from the table at $100,000 of taxable income or less, and line 36 rounds the effective rate (that tax over total taxable income) to four decimals before line 37 multiplies it by California taxable income; the slice is priced on the pack's continuous schedule and the unrounded ratio of incomes, a few dollars from the form.

A single filer of 50 with $100,000 of ordinary income spread over 2026, resident six months in California and six in Texas, owes $2,603.99 for the California months, the same as before. With a $40,000 Roth conversion on top, the slice is $5,739.42 when the conversion falls in the months resident and $3,188.56 when it falls in Texas's, where the months share of the year gave $4,463.99 either way.

The limits every state shares (days priced as months, undated income spread by months, nonresident-period source income, the credit for tax paid to the other state, special accrual and the full-year elections not modeled) are in `va-code-58-1-322-03-2-personal-exemptions`; the worked figures are in packages/engine/src/tax/statePartYear*.rules.test.ts.

### HSA deduction reconciliation (2026-12-03, #882)

When runtime rows are supplied, their federal HSA deduction always wins, including zero: it is the amount actually netted from projection ordinary income. An asserted deduction is used only without a runtime row. A differing assertion (by more than half a cent, so balance-delta float residue on a cents contribution is not a conflict) is retained as a diagnostic (`state-hsa-deduction-mismatch`), without changing the priced delta. Like every exactness warning, it marks the year `incomplete`, which withholds exact optimizer and relocation comparisons until the evidence is corrected; it names `federalHsaDeduction` as the fact to resolve. This supersedes #803's asserted-over-zero convention, which could add back a deduction never taken. Omitted non-deduction categories remain evidence-backed or unknown. CA and NJ keep their current zero-delta/incomplete behavior for unavailable or incomplete annual activity; a known deduction alone does not establish a complete year. Conversion probes and final funding candidates use the same modeled deduction amounts.

"Actually netted" has two parts. Compatible duplicate physical rows of one HSA are one logical account, so their contributions are summed. And projection floors ordinary income at zero before pricing, so a contribution larger than the income it nets is not all netted: for signed ordinary income S and total HSA deduction D, the netted amount is max(0, S + D) − max(0, S), allocated in plan account order. A single filer with $3,000 of wages and a $4,400 contribution nets $3,000, not $4,400 (`projection/simulate.hsaDeduction.rules.test.ts`). A caller that supplies no contribution map omits the runtime deduction, which then stays evidence-backed or unknown rather than defaulting to zero.

Because conversion probes now pass a runtime list, a CA or NJ plan with no HSA account prices its probes on a known-empty collection, as the funding candidates already did, instead of the `*-hsa-activity-unavailable` incomplete leaf. The amounts are unchanged (no rows, no delta). The funding input base still reads evidence without runtime rows, but candidate evaluation always replaces that HSA collection with runtime-characterized facts before pricing.
