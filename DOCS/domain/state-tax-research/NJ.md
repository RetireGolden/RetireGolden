# New Jersey (NJ) — state income tax for retirement planning

Tax year: 2026. Authority reconciliation: 2026-09-12.

## Current calculation contract

The following source-specific contracts supersede older aggregate assumptions. A rule record identifies the calculator boundary; it does not certify that a projection fixture or a release gate has passed. Missing eligibility, source, allocation or state-basis facts must remain visible as incomplete.

### New Jersey excludes U.S. military pension and survivor payments

Record: `nj-stat-54a-6-26-military-pension-exclusion`. Classification: `settled`.

Qualifying U.S. military pension and military survivor benefits are excluded without an age or income cap. OPM civil-service pensions remain taxable even when military service earns pension credit. This military exclusion is separate from the income-tested ordinary pension exclusion, and the same payment must not consume both pools.

Authority: [N.J.S.A.54A:6-26; P.L.2001 c.84 §1](https://pub.njleg.gov/bills/2000/PL01/84_.PDF).

> Gross income shall not include military pension payments or military survivor's benefit payments paid to individuals by the United States with respect to service in the Armed Forces of the United States.

Authority: [NJ Division of Taxation, military pension and survivor payments](https://www.nj.gov/treasury/taxation/military/taxinformation.shtml).

> Federal civil service pensions or annuities issued by the U.S. Office of Personnel Management are taxable in New Jersey, even if the pension or annuity is based on credit for military service.

### New Jersey HSA contributions and ordinary account categories require separate state accounting

Record: `nj-hsa-state-basis-nonconformity`. Classification: `unsettled`.

IRC §223 HSA contributions have no New Jersey deduction. The engine starts from ordinary income net of modeled federal HSA deductions, so it adds back the employee deduction actually netted from that starting point. This is separate from employer contributions excluded federally, which are added only to the extent not already in state wages. Employer/employee contribution inclusions must not duplicate amounts already in state wages. Under the explicit ordinary-category design assumption, recognize interest, dividends and realized gains with New Jersey lot basis; unrealized appreciation is not a realized gain. A cash distribution is not automatically a second income event. Unknown cash/in-kind characterization, annual activity or basis produces incomplete results. The archived 2010 agency HSA answer settles contributions, but does not settle every distribution lifecycle; A2634 is proposed, not enacted.

Authority: [New Jersey State Tax News, Summer 2010, p.4, Contributions to Health Savings Accounts; official archive index authenticates the preserved publication](https://www.nj.gov/treasury/taxation/pdf/pubs/stn/summer10.pdf).

> The Division replied that the New Jersey Gross Income Tax Act does not allow any deduction for contributions made to a health savings account, which refers to an account established under IRC §223.

Authority: [NJ Division of Taxation, OBBBA and the New Jersey Gross Income Tax](https://www.nj.gov/treasury/taxation/individuals/obbba.shtml).

> the New Jersey Gross Income Tax (GIT) has defined categories of income and deductions and is not computed based on federal adjusted gross income.

When New Jersey is the projection's residence (year-end) state, the year's HSA facts are selected from New Jersey's own evidence: only rows asserted for NJ are read, an empty runtime list still reads them, an NJ `unknown` HSA mark withholds the collection, and with no residence state the facts are unavailable rather than mixing NJ rows with another state's. That is year-level selection: in a move year a New Jersey slice that is not the year-end state receives the year-end state's collection and is marked incomplete (`state-rich-split-year-adapter-required`). The record is `state-hsa-evidence-runtime-merge-and-completeness`, described in CA.md, "Which evidence reaches the year"; it is an engine input convention, not a New Jersey rule.

Since #882 the employee deduction is an input to the New Jersey leaf. An evidence row that omits `federalHsaDeduction`, with no runtime row to supply it, is therefore incomplete (`state-hsa-money-unknown`, zero delta); before #882 the leaf ignored the deduction and priced such a row as complete. Inside simulatePlan every HSA account receives a runtime row carrying the netted deduction, so this fails closed only for direct calculator callers (pinned in `projection/simulate.hsaDeduction.rules.test.ts`).

Archival authentication only (not operative tax authority): [NJ Division of Taxation, August 19, 2010 archive publication entry](https://www.nj.gov/treasury/taxation/enewsarc/august2010.shtml) (the index moved from the `whatsnewarc` path, which returns 404 as of 2026-09-23).

> New Jersey State Tax News

## Validation boundary

Source records above require discriminating positive and negative fixtures through the state calculation entry point, followed by actual `simulatePlan` event/basis integration. The source record alone does not establish those results. Annual parameters and generated rule/quote ledgers must be refreshed by the integration owner.

## Additional source history
- https://taxfoundation.org/data/all/state/state-income-tax-rates/ — 2025 single & MFJ brackets (1.4%–10.75%, MFJ 2.45% bracket); no standard deduction.
- https://www.nj.gov/treasury/taxation/njit7.shtml — Retirement Income Exclusion: $100k MFJ / $75k single / $50k MFS, age 62+, income ≤ $150,000 with phase-down; SS exempt.
- https://www.nj.gov/treasury/taxation/pdf/pubs/stn/summer10.pdf — Summer 2010 New Jersey State Tax News (HSA employer/employee contribution treatment).
- https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git1%262.pdf — January 2026 GIT-1 and 2, Worksheet C.

## Direct charitable IRA transfer and state basis

Record: `nj-direct-qcd-ira-basis-treatment`. New Jersey independently computes the taxable portion of a traditional IRA distribution. A federal QCD exclusion is not a blanket New Jersey subtraction; the taxable transfer is determined using Worksheet C with the owner annual distribution denominator and unrecovered New Jersey contributions. Prior recoveries and all annual withdrawals must be counted once. Unknown owner basis or incomplete annual totals produce incomplete results. A1290 is proposed legislation, not a current charitable carve-out.

Authority: [January 2026 GIT-1 & 2, Worksheet C](https://www.nj.gov/treasury/taxation/pdf/pubs/tgi-ee/git1%262.pdf) and [2025 Form NJ-1040 instructions](https://www.nj.gov/treasury/taxation/pdf/current/1040i.pdf).

Projected years (2026-11-03, #810 Case B and #818). An owner's basis evidence (`stateTaxFacts.iraBasisYearEvidence`) is a filed Worksheet C. In a projected New Jersey year with no such row for an owner, the engine fills Worksheet C from its own ledger:

- Line 1 is the December 31 value after the year's investment return. GIT-1 & 2 (January 2026) says: "Total Value means the value of the IRA on December 31 of the tax year (including contributions made for the tax year from January 1 through April 15 of the following year), plus total IRA distributions during the tax year." Its Worksheet C line 1 reads "Value of IRA on 12/31/25. Include contributions made for the tax year from 1/1/26 – 4/15/26." The sentence is an authority of `nj-direct-qcd-ira-basis-treatment`. verify-quotes could not reach nj.gov on 2026-11-03 (the sandbox proxy refused the connection), so it was checked that day against a WebFetch rendering of the PDF, word for word, and the quote-fidelity ledger records it PDF-WORD-LEVEL with that note. The ledger debits the year's distributions and then grows what is left, so line 1 is each IRA's balance after the year's distributions times that year's growth factor. This is read inside the funding solve for each candidate, because a growth rate does not depend on the balance. Contributions are already in the balance. The projection makes none after December 31.
- Line 2 counts every IRA distribution of the year once: QCDs, other distributions, need-based draws and Roth conversions. A conversion leaves line 1 and appears once on line 2.
- Line 4b is the immediately preceding year's Part II carry (its line 4b less its line 8, the excludable portion) plus the year's modeled traditional IRA contributions. The carry opens from the basis evidence of the year before the projection, or from an accepted earlier year.

A year-end ledger that does not match line 1 makes the year incomplete and stops the carry, and the projection's warnings say so. An IRA held as several physical rows contributes each row's balance times its own growth; a need-based draw on such an IRA needs the rows to grow alike, since the draw is not split between rows. An owner whose IRA aggregate holds an IRA-funded annuity contract is not priced (`nj-ira-annuity-contract-unvalued`): the contract stays in the IRA aggregate but is on no ledger row, and no New Jersey authority found says how line 1 values it. With no basis evidence in any year, a projected QCD is detected and left incomplete (`nj-qcd-basis-unknown`). The same happens when there is a gap year with no Worksheet C, or when a year is marked `iraBasis: 'unknown'`. A zero basis is never assumed. Example: $50,000 of basis carried in, a $10,000 QCD and a $190,000 December 31 value give line 3 = 200,000 and line 6 = 0.75, so $7,500 is taxable. With a $12,000 return on the $190,000 left after the QCD, line 1 is 202,000 and $7,641.51 is taxable.

Every owner IRA withdrawal (2026-11-03, #839 r1-1). Worksheet C line 7 reads "Taxable portion of this year's withdrawal. Multiply line 2 by decimal amount on line 6. Enter here and on line 20a, Form NJ-1040." The line 20a instructions say: "The New Jersey taxable amount may be different from the federal amount." For a conversion, GIT-1 & 2 says "any amount from the existing IRA that would be taxable if withdrawn must be included in your income on line 20a". So wherever an owner's Worksheet C is computable, in evidence years and projected years alike, every traditional IRA withdrawal of the owner is taxed at its gross times the line 6 decimal, in place of its federally included amount. That covers QCDs, ordinary draws, RMDs, need-based draws and Roth conversions. The portions add to line 7. The QCD collection prices the QCDs, and each other IRA row line 2 reconciles against is priced the same way, as a delta from its federal amount. Line 28a reads "You can exclude all or part of the income reported on line 20a", so the pension exclusion counts these line 20a amounts, the QCDs' included, after the deltas. A QCD's owner was 70 1/2 or older on the transfer (IRC 408(d)(8)(B)(ii)), so its amount counts for a spouse 62 or older. Example: $50,000 of basis, a $10,000 ordinary draw and a $190,000 December 31 value give $7,500 taxable, not $10,000. An RMD of $6,000 plus a $4,000 QCD from the same pool gives $4,500 and $3,000. Where Worksheet C is not computable (no basis evidence or carry, `iraBasis: 'unknown'`, a pool that does not reconcile, or an unvalued IRA-funded annuity contract), an ordinary withdrawal keeps its federal amount. That is full taxation of the federally included amount, with no warning, as before; a QCD in such a year stays incomplete. The ledger authorities above are the verified quotes of `nj-direct-qcd-ira-basis-treatment`, and the line 28a sentence is an authority of `nj-stat-54a-6-10-retirement-income-exclusion`. verify-quotes could not reach nj.gov on 2026-11-03, so each was checked that day against a WebFetch rendering of the 2025 NJ-1040 instructions, word for word, and the quote-fidelity ledger records each PDF-WORD-LEVEL with that note.

Not settled here: (a) A year with partial evidence for an owner (a basis row missing a field) stays incomplete. The ledger does not fill the missing field. (b) A spouse's inherited IRA treated as the owner's own has no carried New Jersey basis, so its owner pool is incomplete. (c) A carry from a projected year overrides a later year's evidence basis, as consecutive evidence years already do. (d) A part-year resident's Worksheet C has no part-year steps in the 2025 NJ-1040 instructions. The engine applies the whole year's line 6 decimal to the withdrawals received in the New Jersey months, reading line 20a's "Part-Year Residents. Include only the taxable amounts you received while you were a resident of New Jersey." A part-year QCD stays incomplete (`state-qcd-residency-incomplete`).

The preserved Summer 2010 HSA answer is historical agency evidence. Its original `summer10.pdf` URL returned HTTP 404 in the September 12, 2026 research check and again on September 23, 2026, when the whole State Tax News PDF folder was gone from nj.gov with no official copy elsewhere; the official archive authenticates the publication but does not itself supply an operative HSA rule.

## The pension exclusion is income-tested and per return (2026-10-06)

Record: `nj-stat-54a-6-10-retirement-income-exclusion`. Classification: `settled`.

N.J.S.A. 54A:6-10(b) and NJ-1040 line 28a: for a taxpayer 62 or older (or disabled) on the last day of the year, and only when New Jersey gross income is $150,000 or less, the exclusion is the lesser of the qualifying spouse's pension, annuity and IRA payments and, at gross income up to $100,000, $100,000 joint or $75,000 otherwise; above $100,000 it is 50% (joint) or 37.5% of all payments to $125,000 and 25% or 18.75% to $150,000. The engine computes it after every other New Jersey adjustment, testing the base at that point as gross income, and counts a Roth conversion like any IRA distribution. Until 2026-10-06 it gave $50,000 for each household member 62 or older with no income test. Line 20a, and so the payments the exclusion counts, carries an owner IRA withdrawal at its Worksheet C line 7 amount whenever the owner's Worksheet C is computable, a QCD's New Jersey taxable portion included (2026-11-03, #839 r1-1; see the direct charitable IRA transfer section). Not modeled: line 28b's unclaimed exclusion and the special exclusion.

From 2026-10-07 the N.J.S.A. 54A:3-1 personal exemptions come off New Jersey gross income after the pension exclusion's income test, as NJ-1040 line 13 does: $1,000 for the taxpayer and for a spouse on a joint return, $1,000 for each 65 or older at the close of the year, $1,000 for each blind (the plan's stored taxpayer eligibility) or disabled (a pension marked for a disabled recipient), and $6,000 for each veteran, read as the owner of a pension tagged Military retirement. In a year split between states the veteran and the disabled recipient are read from the year's pensions, wherever they fall, since they are the person's facts, not the slice's. The $1,500 dependent and $1,000 college-student exemptions are not modeled, because the plan collects no dependents, and a part-year resident's exemptions are prorated by the months resident (`nj-stat-54a-3-1-personal-exemptions`).

A year split between states tests the whole year's New Jersey gross income and, at $100,000 or less, prorates the exclusion's maximum by the months resident, against the payments received while resident (from 2026-10-08; before, the slice was tested against bounds scaled with the months). There is no part-year return: NJ-1040 taxes a part-year resident's resident-period income on the ordinary tax table (2025 NJ-1040 instructions). From 2026-10-07 the slice does the same, keeping the table whole and prorating only the exemptions; until then its brackets were scaled with the months too, which taxed the year's income as a full-year resident and kept the resident share. A single filer of 50 with $100,000 of ordinary income, resident six months: $2,090.03, now $1,242.38 (`nj-stat-54a-3-1-personal-exemptions`).

## Part-year residents (2026-10-08)

Method (a): there is no part-year return. NJ-1040 (2025 instructions) taxes the resident-period income on the ordinary table, with the exemptions prorated by months under 54A:3-1(c) and, at whole-year income up to $100,000, the pension exclusion's maximum by months (nj-stat-54a-3-1-personal-exemptions). The 2026 figures carry it as `partYear: { method: 'residentPeriod', standardDeduction: 'full', exemptions: 'months', ratioBasis: 'federalAgi', exclusionCap: 'months' }` (params/state/data/year2026.ts), priced by tax/stateTax.ts#computeSplitYearResult on the income tax/statePartYear.ts#allocateSplitYear gives the months resident: a dated distribution or QCD transfer whole in the slice of its month, Social Security by the months paid, everything else by the months. NJ-1040 line 43 takes the tax from its table below $100,000 of taxable income; the slice is priced on the pack's continuous schedule, a few dollars from the table.

A single filer of 50 with $100,000 of ordinary income spread over 2026, resident six months in New Jersey and six in Texas, owes $1,242.38 for the New Jersey months, the same as before. With a $40,000 Roth conversion on top, the slice is $3,574.90 when the conversion falls in the months resident and $1,242.38 when it falls in Texas's, where the months share of the year gave $2,347.38 either way.

The limits every state shares (days priced as months, undated income spread by months, nonresident-period source income, the credit for tax paid to the other state, special accrual and the full-year elections not modeled) are in `va-code-58-1-322-03-2-personal-exemptions`; the worked figures are in packages/engine/src/tax/statePartYear*.rules.test.ts.
