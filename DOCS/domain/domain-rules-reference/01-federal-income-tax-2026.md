## 1. Federal income tax (2026)

The optional `annualFederalTaxFacts` Plan field stores separate foreign-income
adjustments and provenance by year. Its internal resolver does not yet feed tax
pricing or published results. The direct calculator now accepts broad
`foreignExclusionAddback` and optional narrow `niitSection911A1NetAddback` inputs;
when the narrow input is omitted, it reuses the broad value as a compatibility
approximation and exposes `niitMagi` separately. Because the annual projection does
not yet transport the resolved narrow value, this delivery does not close
`irc-1411-d-modified-agi-foreign-exclusion-addback` for annual planner results.
See [Taxes](../../features/taxes.md#federal-engine).

### Annual federal-tax facts — phase-one product policy

The resolver records routing and evidence only; it does not calculate statutory
exclusions or change current tax pricing. Populated annual facts currently leave
published projection results unchanged.

The following broad-evidence cases make the compatibility policy explicit:

| Situation | Resolved broad amounts | Broad support and retained evidence |
|---|---|---|
| General `unknown` or `missing`; eligible ACA `known` or `notApplicable` | ACA amount, or zero for `notApplicable` | `characterized`; source quality `legacyContract`; raw general state retained |
| General `missing`; eligible ACA `unknown` | Zero | `approximate` / `legacyZeroFallback`; raw ACA `unknown` retained; no determinate source entry; ACA producer retains `foreign-exclusion-addback-unknown` |
| General `unknown`; no determinate eligible ACA source | Zero | `nonActionable` / `explicitUnknownFallback`; raw states retained |
| Determinate general and eligible ACA amounts disagree | General amount in `generalFederalAmount`; ACA amount in `acaHouseholdMagiAmount` | `nonActionable`; `broad-determinate-source-conflict`; both raw states, amounts, and sources retained |

NIIT `known` uses its supplied amount, including zero; `notApplicable` uses zero.
Both have `characterized` NIIT support, with source quality retained. NIIT
`unknown` or `missing` instead uses `max(0, generalFederalAmount)`, including in
a broad conflict; it never reads `acaHouseholdMagiAmount` directly. The raw NIIT
state remains visible. `unknown` has `explicitUnknownFallback` / `nonActionable`
support; `missing` has `legacyBroadFallback` or `legacyZeroFallback` / `approximate`
support. Both fallback states retain `niit-fallback-used-general-broad`; the
year-level result also retains any broad conflict code.

Year-level `federalTaxSupport` is the worse of broad and NIIT support. NIIT numeric
continuity from broad carries no directional guarantee; consumers must gate on support.

**ACA general-tax compatibility eligibility** is independent of structural PTC support
codes only. All three conditions must hold:

1. `healthcare.applyAcaCredit === true` (dormant when false)
2. Exactly one `acaYears` contract for the year (duplicate contracts or legacy premium
   fallback without a contract → ineligible), read as the run prices it: a
   `premiumField` contract is filled from the premium field for the run, and a
   `stated` one charges nothing for a member who has died (rule 08)
3. Gross enrollment premium from that contract is greater than zero (zero gross →
   ineligible)

Until decision D-EXAMPLE-SOURCE-SWITCH (2026-09-28) a fourth condition refused an
example plan's contract whose premiums differed from the premium field at the run's
inflation (`example-contract-input-mismatch`); that check, and every read of
`exampleSourceId` by the projection, are deleted.

Structural codes such as `tax-family-structure-unsupported` or
`covered-member-duplicate` affect ACA/PTC readiness separately and do not flip
compatibility eligibility when the three conditions hold. `acaActive` reflects gross
premium presence under `applyAcaCredit`; it is not the compatibility predicate. A
characterized broad leaf from a compatible contract does not certify the full ACA/PTC
contract.

Seven rates: 10/12/22/24/32/35/37%. 2026 thresholds (taxable income):

| Rate | Single | Married filing jointly |
|------|--------|------------------------|
| 10% | $0 | $0 |
| 12% | $12,400 | $24,800 |
| 22% | $50,400 | $100,800 |
| 24% | $105,700 | $211,400 |
| 32% | $201,775 | $403,550 |
| 35% | $256,225 | $512,450 |
| 37% | $640,600 | $768,700 |

- **Standard deduction 2026:** $16,100 single / $32,200 MFJ; additional age-65+ amounts $2,050 (single) / $1,650 (each spouse, MFJ). Itemized deductions are a user-entered SALT / mortgage-interest / charitable total where that beats the standard; qualified mortgage-insurance premiums are omitted from that total even though the statute treats them as qualified residence interest (`irc-163-h-3-E-i-pmi-qualified-residence-interest-restart`, approximated / `overstatesTax`).
- **Charitable deduction for nonitemizers (IRC §170(p), from 2026):** a household that takes the standard
  deduction subtracts, beside it (§63(b)(4)), its cash gifts to a §170(b)(1)(A) public charity up to $1,000
  ($2,000 on a joint return; a surviving spouse files no joint return), with no 0.5% floor and no carryover
  from an earlier year feeding it, but within the §170(b)(1)(G)(i) ceiling of 60% of AGI. Three leftovers
  differ: gifts the dollar cap disallows are lost (the cap is not a carryover rule); gifts above the 60%
  ceiling may carry over five years even in a standard-deduction year, registered as unsettled
  (`irc-170-p-standard-deduction-carryover`); and the projection carries no charitable carryforward state at
  all. The household itemizes only when its itemized total exceeds the standard deduction plus this allowance.
  The allowance is not a §56(b)(1)(D) item, so it stays deducted for the AMT screen, whose AMTI starts (as
  Form 6251 line 1b does) from AGI less the deductions taken even when that is negative. The zero-rate gain
  headroom recomputes the allowance as the gain raises AGI. `computeFederalTax` reports it as `section170pDeduction`, outside `deduction`
  (`irc-170-p-projection-nonitemizer-deduction-not-allowed`, settled 2026-12-21). The plan's one charitable
  figure is read as cash to a public charity, as on the itemized path; property gifts and gifts to other
  organizations cannot be told apart and are allowed up to the cap
  (`irc-170-p-projection-charitable-figure-character-assumed`, approximated / needs-fact / `understatesTax`).
  Worked example (single, 2026, nobody 65):
  AGI $100,000, SALT $5,000, $3,000 cash gift: itemized $5,000 + ($3,000 − $500 floor) = $7,500 <
  $16,100 + $1,000, so taxable income is $100,000 − $17,100 = $82,900 and tax is $220 lower than with no gift.
- **Charitable deductions (itemizers):** Statutory ordering — percentage ceiling first, then the OBBBA 0.5% floor (`irc-170-b-1-I-floor-ordering`, `irc-170-b-1-I-half-percent-floor`) — is enforced in the staged section 170 ledger. Live projection applies the floor but omits the 60% combined cash ceiling and carryforward (`irc-170-b-1-G-projection-cash-ceiling-not-applied`).
- **Senior deduction (OBBBA, tax years 2025–2028):** $6,000 per person 65+, available whether itemizing or not. IRC §151(d)(5)(C)(iii)(I) reduces the **per-person** $6,000 by 6% of MAGI above $75,000 single / $150,000 MFJ, so each qualifying person's share phases out separately: a couple with two people 65+ reaches zero at $250,000 of MAGI, the same point one person does, not $350,000. MAGI here is AGI plus amounts excluded under §§911/931/933. Because the deduction is allowed under §151, §56(b)(1)(D) disallows it for AMT whether or not the return itemizes (`irc-151-d-5-C-iii-I-senior-deduction-per-individual-phase-out`, `irc-56-b-1-D-section-151-deduction-disallowed-for-amt`). A major Roth-conversion interaction for 65+ planners.
- **Filing status after a spouse dies:** married couples can use MFJ treatment for the year of death when the survivor does not remarry. Qualifying-surviving-spouse treatment can preserve MFJ brackets/deduction for the next two years when a dependent qualifies; RetireGolden models this as an opt-in dependent flag because dependents are otherwise out of scope.
- **Alternative minimum tax (AMT) 2026:** exemption $90,100 single / $140,200 MFJ; exemption phase-out starts at $500,000 single / $1,000,000 MFJ and phases out at 50%; the 28% AMT ordinary-income rate begins above $244,500 of AMT taxable excess. RetireGolden uses these figures as a planning-grade AMT screen with modeled add-backs/preference items and preferential-rate-aware LTCG/QDI treatment, not a full Form 6251 worksheet.
- **Indexing in projected years:** the ledger is nominal, so for a year with no published parameter pack
  `indexFederalTaxPack` carries the annually-indexed figures forward at the plan's inflation rate before income
  meets them — rate-bracket bounds (`irc-1-j-3-B-rate-tables-adjusted-each-year`), the standard deduction and the
  age-65 addition, the 15%/20% capital-gain breakpoints, the AMT exemption and phase-out threshold (§55(d)(4)(A),
  indexed by §55(d)(4)(B)), and the 26/28-percent AMT breakpoint (§55(b)(1)(A), indexed by §55(d)(3)(A) and
  §55(d)(3)(B)(i)). The statutory rounding steps and the C-CPI-U basis are not reproduced. Figures with **no** indexing
  provision are deliberately left flat and creep by design: the §86 provisional-income tiers, the §1411 NIIT
  thresholds, the §121 exclusion, the §1211(b) $3,000 ordinary offset, and the senior deduction with its MAGI
  threshold (`irc-151-d-5-C-senior-deduction-not-indexed`). The SALT cap follows its own schedule instead
  (`irc-164-b-7-salt-cap-schedule`): $40,000 for 2025, the pack figure compounding at 1%/yr through 2029, then
  reverting to $10,000 from 2030. For 2025 through 2029 that limitation is reduced by 30% of MAGI (AGI plus
  income excluded under §§911, 931, 933) above $500,000 (2025), $505,000 (2026; 101% of the preceding year's
  figure after that, $510,050 for 2027), one threshold for single and joint returns alike, but not below $10,000
  (IRC §164(b)(7)(B)(i)–(iv), `irc-164-b-7-B-magi-phasedown`, settled 2026-12-21). The reduced figure caps the
  itemized SALT and is the SALT the AMT screen adds back. Worked example (single, 2026): AGI $605,000 plus
  $100,000 of excluded foreign income is $705,000 of MAGI; 30% × $200,000 = $60,000 takes the $40,400 limitation
  to its $10,000 floor. Not reached: the half threshold for a separate return. The 2025 threshold's quote is
  recorded in the quote-fidelity ledger as not yet checked against its source.
- Sources: [Tax Foundation 2026 brackets](https://taxfoundation.org/data/all/federal/2026-tax-brackets/), [IRS 2026 inflation adjustments](https://www.irs.gov/newsroom/irs-releases-tax-inflation-adjustments-for-tax-year-2026-including-amendments-from-the-one-big-beautiful-bill), [IRS Rev. Proc. 2025-32](https://www.irs.gov/pub/irs-drop/rp-25-32.pdf), [IRS final return / qualifying surviving spouse](https://www.irs.gov/newsroom/filing-a-final-federal-tax-return-for-someone-who-has-died), [Bipartisan Policy Center 2026 explainer](https://bipartisanpolicy.org/explainer/2026-federal-income-tax-brackets-and-interactive-calculator/).

### Published 2027 component

Rev. Proc. 2026-35 §§3.01, 3.03, 3.11, 3.15, 3.44 and 3.46
(https://www.irs.gov/pub/irs-drop/rp-26-35.pdf) supplies the 2027 income-tax
component. Single/joint ordinary bracket starts are 0, 12,800/25,600,
52,025/104,050, 109,125/218,250, 208,325/416,650, 264,550/529,100,
and 661,375/793,650. Standard deductions are $16,600/$33,200; aged/blind
additions $2,100/$1,700 per person. LTCG maximum 0% amounts are
$51,050/$102,100 and maximum 15% amounts $563,200/$633,600. AMT exemptions
are $93,000/$144,700, phaseouts start at $515,950/$1,031,900, and the 28%
rate starts above $252,500. Gift exclusion $20,000; basic exclusion $15,480,000.
These are published, unscaled amounts; 2028 projects from 2027. Statute
component amounts, including SALT and the $6,000 senior deduction, are unchanged.
