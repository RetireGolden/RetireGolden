## 17. Guaranteed income (annuity purchases) and estate & beneficiary depth (opt-in)

Depth added by the
`guaranteed-income-and-estate-depth` plan (private planning docs). Every
field is additive with a no-op default, so a plan that sets none of them keeps a byte-identical projection
and after-tax estate.

- **Annuity purchase events.** An `annuity` account can carry an optional `purchase`
  (`annuityPurchaseSchema`): a `year`, `premium` (nominal quoted dollars), `fundingAccountId`, and
  `taxQualification`. In the purchase year the premium leaves the funding account — cash/traditional at book
  value, a taxable or equity-comp source liquidating and realizing gains pro-rata like any sale — and the
  account's income stream starts at `startAge`.
  - **Non-qualified** (cash/taxable-funded): payouts are taxed by the **IRS Pub 939 exclusion ratio** — the
    premium is the investment in the contract, recovered tax-free over the expected-return period (Pub 939
    Table V multiples). The account's `taxablePct` is derived from the ratio; the stored value is a display
    fallback only.
  - **Qualified** (traditional-funded): payouts are fully ordinary income, and because the premium leaves the
    traditional balance, future RMDs shrink automatically.
- **Whose contract it is (plan schema v7).** Every pension and annuity names its owner, the participant or first
  annuitant, and the income starts on that person's age and ends or reduces on that person's death, the other
  household member being the survivor or second annuitant (`irc-72-c-3-A-annuity-measured-on-named-lives`).
  A qualified purchase must name the owner of the traditional account that paid for it, except that after the
  owner's death (the owner's planning age) the surviving spouse may buy from the account (IRC 402(c)(9),
  408(d)(3)(C)(ii)(II)); a pension lump sum rolls over only into the participant's own traditional account; and no
  annuity may be bought for a person whose planning age has ended by its purchase year, since it would never pay.
  `checkAccountCrossFieldRules` refuses the other shapes, and a stored plan is repaired on load (the owner-less
  contract takes the funding owner, or the surviving spouse after the owner's death, else the person then listed
  first; a contract named for its dead owner goes to the surviving spouse; a spouse-target election is dropped,
  keeping the offer), and never onto a person who is dead at the purchase.
- **QLAC support.** `purchase.qlac` marks a deferred-start qualified longevity annuity. Its premium is
  **excluded from the RMD base** until payouts begin, capped at the SECURE 2.0 statutory limit (**$210,000
  for 2026**, **$220,000 for 2027**, sourced in `year2026.ts` / `year2027.ts`), and `qlac` requires
  `taxQualification: 'qualified'`. The cap is **one running total per individual**, not per contract,
  account or household (Treas. Reg. 1.401(a)(9)-6(q)(2)(ii): the limitation is the cap *reduced by* every
  premium already paid for that contract or any other QLAC of the same employee; 1.408-8(h)(1) carries it
  to IRAs). The projection keeps that total per individual, the contract's annuitant (Plan validation makes
  that the funding account's owner for every qualified purchase except a surviving spouse buying from the
  dead spouse's account, whose purchase spends the survivor's own cap), opened at the premiums the plan
  records for QLACs dated before the projection start, at their recorded amounts, and charged with every
  QLAC premium funded in an earlier year or earlier in the same year's purchase order (purchase year, then
  plan account order). Each premium is held to `min(premium, that year's indexed cap − the running total)`,
  floored at zero; a premium above that room is reduced to it with a warning naming the contract and its
  owner, and the excess stays in the funding account, in the RMD base
  (`internal/annualAnnuityPurchaseFunding.ts`,
  `treas-reg-1-401-a-9-6-q-2-ii-qlac-premium-cap-across-every-contract`). Worked example: two $150,000
  QLACs bought in 2026 from one $1,000,000 IRA (age 76, 0% return): the second has $60,000 of room, so
  $90,000 stays in the base and the 2027 RMD is $747,805.91 / 22.9 = **$32,655.28** (a cap per contract
  gave $28,725.15). A spouse's QLAC bought from the spouse's own IRA spends the spouse's own cap.
- **Payments follow the premium paid.** A contract whose premium was reduced at the purchase pass (the QLAC
  cap's room, or a funding shortfall) pays its quoted `monthlyAmount` scaled by funded / requested premium,
  and a contract funded with nothing pays nothing (`annuityPayoutScale`). The engine holds no annuity
  pricing, so this is a linear pricing convention, not an actuarial price. In the example above, quotes of
  $1,000 a month each pay $12,000 + $4,800 a year from age 85. A contract bought before the projection
  start pays its whole quote.
- **QLAC cap limits, disclosed.** A pre-start QLAC counts toward the running total at its recorded premium
  and is not re-judged against the cap of its year: the engine carries no QLAC cap before 2026, and a plan
  records no correction or refund of an over-limit premium. Its own opening contract value (Form 8606 line
  6) is seeded at the quoted premium held to the cap the parameters carry for its purchase year, which for
  any year before 2026 is the 2026 figure. A QLAC premium paid under an arrangement the plan does not carry
  cannot be counted, and the decision engine's QLAC-at-the-cap candidate is still sized against the whole
  cap (the projection holds it to the room left, warns and scales its payments).
- **Qualified start-age ceilings.** Legal refusals live in
  `model/planCrossFieldChecks.ts#checkAccountCrossFieldRules`, not in `annuitySchema`. That schema stores
  only the model's product range (`ANNUITY_MIN_START_AGE`–`ANNUITY_MAX_START_AGE`). Statute first: a
  non-QLAC qualified annuity's payments must commence on or before the owner's required beginning date
  (`treas-reg-1-401-a-9-6-a-3-i-annuity-payments-commence-by-the-required-beginning-date`). A late
  purchase after that date remains a supported modeling case when the contract starts paying in the
  purchase year — the account was already distributing under the account rules, so an immediate start
  postpones nothing. A QLAC must provide a specified annuity starting date no later than the first day
  of the month after the owner's 85th birthday
  (`treas-reg-1-401-a-9-6-q-1-ii-qlac-commences-by-the-85th-birthday`). The engine's January-1 annual
  commencement convention then translates those deadlines into the model age ceilings
  `latestNonQlacQualifiedAnnuityStartAge` and `latestQlacAnnuityStartAge`; those helper ages are the
  annual-model translation, not a statutory age-86 deadline.
- **Estate beneficiary destinations.** `estateBeneficiary` on any account (`estateBeneficiarySchema`) sets
  where its ending balance passes in the after-tax estate metric: `spouse` (no terminal income-tax haircut —
  assumes continued deferral at the horizon; does not establish a valid rollover/treat-as-own election and
  does not estimate spouse later distribution taxes; actual inherited-IRA/action paths apply their own explicit facts),
  `nonSpouse` (pre-tax classes — traditional and non-spouse HSA — taxed at the class's heir rate; Roth,
  taxable stepped-up at death, and cash pass untaxed), or `charity` (`charityPct` passes to charity fully
  untaxed, the remainder following the non-spouse rules). Absent `estateBeneficiary`, legacy **destination-label**
  defaults apply for terminal-valuation compatibility only — not proof of actual beneficiary designation,
  rollover/treat-as-own eligibility, or legal estate-tax handling: **traditional** → `nonSpouse`; **cash**,
  **taxable**, **Roth**, and **equityComp** (product convention, not separate statutory authority) →
  spouse-equivalent. Regression fixture (labels only):
  [compare.test.ts](../../../packages/engine/src/projection/compare.test.ts). The HSA's older `beneficiary`
  field remains a spouse/non-spouse shorthand; when both are present,
  `estateBeneficiary` wins. Omitting that shorthand is a legacy convention mapped to the spouse-equivalent
  default, not a statutory designation. The HSA non-spouse haircut is the terminal-inclusion approximation
  in §16 (`irc-223-f-8-B-estate-predeath-expense-reduction`), not a claim that every death is a fully
  taxable HSA distribution. A pension and an annuity are **not** logical balance accounts, so
  `estateBreakdown` never reads the field on either: what a guaranteed-income contract leaves behind is its
  survivor benefit, its period certain, or a lump-sum election. The schema still accepts the field on both
  (an imported plan round-trips unchanged) and neither editor offers it, with a card note saying why (#486).
- **Heir tax by account class.** `assumptions.heirTaxByClass` optionally overrides the flat `heirTaxRatePct`
  (§13) per pre-tax class (`traditional`, `hsa`), so a large inherited traditional balance can be priced at a
  higher heir bracket than a modest HSA. An omitted class falls back to `heirTaxRatePct`.
- **Survivor reserve target.** `strategies.survivorReserveTarget` (today's dollars) is a hard constraint on
  the `protect-survivor-liquidity` objective: a candidate whose survivor-year investable balance (deflated to
  today's dollars) falls below the target is disqualified with a readable violation. Absent = no floor.
- **Annuity purchase candidates.** The decision engine's `annuityPurchaseGenerator` proposes up to four
  bounded candidates — a cover-the-floor SPIA (cash/taxable-funded, 25% of the largest liquid balance, capped
  at $250k), a laddered SPIA alternative (same premium in three dated tranches), a QLAC at the statutory cap
  (traditional-funded, owner-based product preferred start 80–83), and — when the plan already has a purchase —
  a no-purchase alternative — each priced on the exact ledger so the liquidity ↓ / durability ↑ / estate Δ
  trade-off is visible. The QLAC candidate uses the selected traditional account owner's resolved age and
  identity for its younger-than-83 product gate and `min(85, max(ownerAge + 1, 80))` preferred start
  (80–83 for admitted ages; the formula's 85 is a backstop behind that gate). Treas. Reg. 1.408-8(a)(3)
  governs IRA-owner substitution for the legal commencement rules; the distinct legal deadline remains the
  first day of the month after the owner's 85th birthday.

**Documented simplifications:** users enter annuity quotes (no pricing/rate tables); no variable/indexed
annuity products; estate/inheritance tax, probate, trusts, and legal-planning precision are out of scope.

**Code:** schema in [engine/model/plan.ts](../../../packages/engine/src/model/plan.ts) (`annuityPurchaseSchema`,
`estateBeneficiarySchema`, `heirTaxByClass`, `survivorReserveTarget`; `annuitySchema` product range;
`latestNonQlacQualifiedAnnuityStartAge` / `latestQlacAnnuityStartAge`); legal start-age refusals in
[engine/model/planCrossFieldChecks.ts](../../../packages/engine/src/model/planCrossFieldChecks.ts)
(`checkAccountCrossFieldRules`); purchase execution in
[engine/projection/simulate.ts](../../../packages/engine/src/projection/simulate.ts); QLAC RMD-base exclusion
in `simulate.ts` and [engine/rmd/](../../../packages/engine/src/rmd/); annual exclusion-ratio and
qualified-payment planning in
[engine/projection/internal/annualPensionAndAnnuityIncome.ts](../../../packages/engine/src/projection/internal/annualPensionAndAnnuityIncome.ts);
after-tax estate depth in
[engine/projection/compare.ts](../../../packages/engine/src/projection/compare.ts); HSA terminal inclusion in
[engine/projection/estateHsaIncome.ts](../../../packages/engine/src/projection/estateHsaIncome.ts); candidates in
[engine/decisions/generators.ts](../../../packages/engine/src/decisions/generators.ts).
