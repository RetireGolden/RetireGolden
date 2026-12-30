## 5. Retirement accounts: contribution limits (2026)

| Item | 2026 |
|------|------|
| 401(k)/403(b)/457 employee deferral | $24,500 |
| Catch-up 50+ | $8,000 |
| **Super catch-up, ages 60-63** (SECURE 2.0) | $11,250 when the employer plan permits it (replaces the 50+ amount). The planner has no plan-term input and applies it to every eligible employer account, so it can admit a contribution that an actual plan does not offer ([IRC 414(v)(1)](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section414&num=0&edition=prelim); `irc-414-v-1-plan-permitted-catch-up`, approximated / understates tax). |
| **Roth catch-up mandate** | Prior-year FICA wages (IRC 3121(a) / W-2 Box 3 from the **sponsoring employer**) **exceed** $150,000 (Notice 2025-67) ⇒ employer-plan catch-ups must be designated Roth. Exactly $150,000 is out. For 2027 catch-ups the threshold is $155,000, compared with 2026 wages (Notice 2026-66 calls it "the Roth catch-up wage threshold for 2026"; see the 2027 table below). Zero / omitted Box 3 (new hire, SE-only) is not subject. No Roth employer account **for that owner** ⇒ high earner’s catch-up is **$0**, not pre-tax. Super catch-up ages 60–63 ($11,250) is the same §414(v) slice. Redirected catch-up remains elective deferral of the source plan for employer match. IRC §414(v)(2)(A)(ii) limits catch-up to compensation minus other elective deferrals; §414(v)(3)(A) then keeps that slice out of §415(c) annual additions, including as a charge against match. **Prior designated Roth elective deferrals in the same contribution year** offset the remaining Roth catch-up requirement (T.D. 10033 §1.414(v)-2(b)(1)/(d)(6) Example 6: prior Roth $3,750 leaves $1,250 unmet of a $5,000 catch-up). Desired incremental requests are not historical evidence; unknown YTD history differs from known zero (`irc-414-v-2-d-6-prior-designated-roth-offset`). SEP / SIMPLE IRA and IRA catch-up are excepted. **2026** is statute + reasonable good-faith (Notice 2023-62 transition expired 2025-12-31); T.D. 10033’s regulatory applicability date of years after 2026-12-31 does **not** delay the mandate to 2027. Engine input: user-entered `priorCalendarYearFicaWages` on the employer account (`irc-414-v-7-A-high-earner-roth-catch-up-mandate`, `irc-414-v-7-A-prior-year-fica-wage-proxy`, `irc-414-v-2-A-catch-up-limited-to-compensation-excess`, `irc-414-v-3-A-catch-up-excluded-from-415c`). |
| IRA | $7,500; catch-up 50+ $1,100. An IRA does not receive the $11,250 employer-plan super catch-up at ages 60-63 ([IRC 219](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section219&num=0&edition=prelim); `irc-219-b-5-B-ira-catch-up-excludes-employer-plan-super-catch-up`). |
| **Roth IRA income limit** (§408A(c)(3)) | Phase-out from modified AGI $153,000 (single) / $242,000 (joint return or qualifying surviving spouse) over a $15,000 / $10,000 band (Notice 2025-67; 2027: $158,000 / $250,000). Measured on the **prior** projected year's modified AGI (none applied in the first projected year, which is checked on its own modified AGI instead); a contribution above it is cut, not charged the §4973 excise. See the bullet below. |
| Annual compensation limit (§401(a)(17)) | $360,000 of pay taken into account by a qualified plan; an employer match is measured on wages up to it (`irc-401-a-17-plan-compensation-cap`) |
| HSA (self/family) | published limits by year (`params/hsaLimitYears.ts`: $4,400/$8,750 for 2026, $4,500/$9,000 for 2027, Rev. Proc. 2026-24) + $1,000 55+ catch-up |

**2027 limits (loaded).** [Notice 2026-66](https://www.irs.gov/pub/irs-drop/n-26-66.pdf) (IRS news
release [IR-2026-136](https://www.irs.gov/newsroom/401k-limit-increases-to-25500-for-2027-ira-limit-remains-7500),
November 12, 2026) publishes the 2027 retirement-plan limits. The engine reads them as published for 2027
(`params/data/year2027.ts`, the `irsRetirementPlanLimits` component's 2027 record; decision D-2027-ROLLOVER)
rather than growing the 2026 figures at the plan's inflation, and grows 2028 and later from them until the next
notice lands (`irs-notice-2026-66-retirement-plan-limits-2027`, `irc-408-d-8-A-annual-qcd-limit-2027`). The
2027 income-tax brackets, Social Security figures and Medicare premiums are still projected from 2026.

| Item | 2026 (Notice 2025-67) | 2027 (Notice 2026-66) |
|------|------|------|
| §402(g)(1) elective deferral | $24,500 | $25,500 |
| §414(v)(2)(B)(i) catch-up, 50+ | $8,000 | $8,500 |
| §414(v)(2)(E)(i) catch-up, attaining 60–63 in the year | $11,250 | $11,750 |
| §414(v)(7)(A) Roth catch-up wage threshold, compared with the preceding year's FICA wages | $150,000 (2025 wages) | $155,000 (2026 wages) |
| §415(c)(1)(A) defined contribution limit | $72,000 | $75,000 |
| §401(a)(17) compensation limit | $360,000 | $375,000 |
| §408A(c)(3)(B)(ii) Roth IRA applicable dollar amount, single; joint | $153,000; $242,000 | $158,000; $250,000 |
| §219(b)(5)(A) IRA; §219(b)(5)(B)(ii) IRA catch-up | $7,500; $1,100 | $7,500; $1,100 ("remains") |
| §408(d)(8)(A) QCD exclusion | $111,000 | $114,000 |
| QLAC premium limit, Treas. Reg. 1.401(a)(9)-6(q)(2)(ii) | $210,000 | $220,000 |

Notice 2026-66 also publishes 2027 figures that no engine field holds, listed here for reference only:
§415(b)(1)(A) $300,000; §457(e)(15) $25,500; §414(q) highly compensated employee $170,000; §416(i) key
employee $245,000; SIMPLE §408(p) deferral $17,500 ($19,100 for certain employers) with the SIMPLE catch-ups
unchanged at $4,000 and, for ages 60–63, $5,250; traditional IRA deduction phase-out for an active participant
$83,000–$93,000 (single, head of household) and $133,000–$153,000 (joint), and $250,000–$260,000 where only the
spouse is an active participant. Its Roth IRA phase-out, $158,000–$173,000 (single, head of household) and
$250,000–$260,000 (joint), is held from 2026-12-28 as the table row above.

- **MFJ IRA compensation.** For a living married-filing-jointly pair, section 219(c) lets the
  strictly lesser-earning spouse measure the limit from combined compensation reduced by the other
  spouse's traditional, designated nondeductible, and Roth IRA contributions already made. Equal and
  higher earners remain on section 219(b)(1) and cannot contribute more than their own compensation,
  even though the household pool still tracks combined wages for total conservation. Traditional and
  Roth IRA contributions share one per-owner annual ceiling ([IRC 408A(c)(2)](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim);
  `irc-408A-c-2-roth-shares-the-section-219-ceiling`). When scarce room remains, the enforcer applies
  competing requests in Plan account order — a scarcity convention, not a statutory mandate
  (`irc-219-c-1-spousal-ira-combined-compensation`). Other modeled IRA, employer-plan, and HSA limits
  are unchanged.

- **Married HSA holders share one family limit.** Where either spouse has family coverage, IRC 223(b)(5) treats
  both as having only that coverage and divides the paragraph (1) limitation equally between them absent a
  different agreement. The $1,000 age-55 catch-up sits outside the division under (5)(B), so each spouse gets half
  the base plus a whole catch-up. Paragraph (5) opens on individuals married to each other, so the ledger divides
  only for a married-filing-jointly pair with both spouses living; an unmarried pair and a sole survivor each keep
  an undivided family base (`irc-223-b-5-hsa-family-limit-divided-between-spouses`). Coverage election, the monthly
  proration of 223(b)(1), and the Medicare-entitlement zeroing of 223(b)(7) are not modeled. In particular, the
  Plan has no Part A enrollment or retroactive-entitlement date, so it cannot identify the retroactive Medicare
  period that makes a contribution excess (`irc-223-b-7-medicare-part-a-retroactive-entitlement`); it also does
  not price the resulting section 4973 6% excise (`irc-4973-a-g-hsa-excess-contribution-excise`, approximated /
  understates tax).

- **IRA treatment is more than the annual contribution ceiling.** The SECURE Act repeal of the traditional-IRA
  age ceiling is implemented, so an otherwise eligible working contributor can contribute after age 70½
  (`pl-116-94-div-o-title-I-sec-107-traditional-ira-age-cap-repeal`). However, the traditional-IRA workplace-plan
  deduction phase-out is not implemented: the ledger treats a permitted traditional-IRA deposit as pre-tax even
  when §219(g) would make it nondeductible (`irc-219-g-traditional-ira-deduction-phaseout`, approximated /
  understates tax).

- **The Roth IRA income limit cuts a contribution; it never prices the excise** (2026-12-28).
  [IRC 408A(c)(3)(A)](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section408A&num=0&edition=prelim)
  holds the year's Roth IRA contributions to the 408A(c)(2)(A) amount (the §219 dollar limit with any
  catch-up, held to compensation, or §219(c) spousal compensation for a lesser-earning spouse) reduced by the
  share of it that modified AGI above the applicable dollar amount bears to $15,000, or $10,000 on a joint
  return; §219(g)(2)(B) and (C) apply, so the reduction is rounded down to $10 and a limit left above zero is at
  least $200. Modified AGI is determined as under §219(g)(3), without the §219 deduction, and leaves out the
  conversion income of §408A(d)(3) (§408A(c)(3)(B)(i)). The applicable dollar amounts are $153,000 single and
  $242,000 joint for 2026 (Notice 2025-67, which gives the joint amount to a qualifying surviving spouse too) and
  $158,000 and $250,000 for 2027 (Notice 2026-66); later years grow at the plan's inflation without the
  §408A(c)(3)(D) $1,000 rounding. The engine (`projection/rothIraIncomeLimit.ts`, applied per owner in Plan
  account order in `projection/internal/annualContributionsAndEmployerMatch.ts`) holds a Roth IRA contribution
  to the smaller of that limit and the room the year's traditional IRA contributions leave under §408A(c)(2),
  computing the reduction in whole cents with exact integer division. Worked example, single, 40, wages
  $160,000, $7,500 planned: 2026, the first projected year, applies no income limit and contributes $7,500, and
  a warning names 2026 because its own modified AGI $160,000 allows $7,500 − $7,500 × 7,000 / 15,000 =
  **$4,000**; 2027 reads 2026's modified AGI $160,000 against $158,000, reduction $1,000, limit **$6,500**.
  - **Over the limit, the contribution is cut** (decision D-ROTH-OVER-LIMIT-CUT-DOWN, 2026-10-26): the
    shortfall is not contributed, with the contribution-limit warning, as for every other annual limit, so,
    measured on the modified AGI the projection uses, the ledger holds no §4973(f) excess and prices no 6%
    excise. A traditional IRA deposit is already held to the §219(b)(1) limit without §219(g), so no §4973(b) excess
    arises either (`irc-4973-a-b-f-ira-and-roth-excess-contribution-excise`, settled).
  - **Spouses: earlier requests come first.** A greater earner's contribution shrinks the lesser earner's §219(c)
    compensation, and so the amount that spouse's income limit reduces. A greater earner's later IRA
    contribution is held to the largest amount, up to its request, that leaves an amount whose limit still
    covers the lesser earner's Roth IRA contribution already credited. Joint, MAGI $247,000, wages $500 and
    $6,500: the lesser earner's $3,500 Roth (amount $7,000, limit $3,500) leaves room for only $10 of the
    other spouse's traditional IRA, since an amount of $6,990 still gives $3,500 ($6,990 − $3,490) and
    anything lower does not. Because the reduction is rounded down to $10, the limit is a saw-tooth in the
    amount, not rising with it. With wages $500 and $6,510 and a $3,505 Roth (amount $7,010, limit $3,510),
    the amounts that keep $3,505 are $6,995 to $6,999.99 (limit amount − $3,490) and $7,005 up (amount −
    $3,500), with a gap at $7,000 to $7,004.99. So the other spouse's $10 request is held to $5 (amount
    $7,005), while a $12 request is allowed in full (amount $6,998, limit $3,508) and a $30 request is held to
    $15 (amount $6,995). The greater earner's own amount is that spouse's §219(b)(1) limit, which the lesser
    earner's contributions do not reduce.
  - **The prior projected year's modified AGI stands in** for the year's own, which depends on withdrawals
    funded after the contribution is placed (the SSA-44 convention, §7). It is the year's AGI less the taxable
    part of its Roth conversions plus its traditional IRA contributions, which the ledger deducts and
    §219(g)(3)(A)(ii) adds back. The first projected year applies no income limit: the plan's
    `historicalAnnualMagiByYear` and `recentAnnualMagi` are IRMAA figures (tax-exempt interest and conversions
    counted, a two-year lookback), not the prior year's Roth modified AGI. The stand-in errs both ways around a
    change in income, so each settled year is measured again on its own modified AGI, and a projection warning
    names the years where the contribution is more than that allows (its excess and excise are not priced) or
    was cut below it. Also not modeled: the other §219(g)(3) items (§135 savings bond interest, §137 adoption
    assistance, §221 student loan interest, §911 foreign income), which the plan does not record; a
    married-filing-separately return (zero applicable amount, §219(g)(4)); and the statute's literal reading
    that a surviving spouse, who files no joint return, takes the single figures
    (`irc-408A-c-3-roth-contribution-agi-phase-out`, approximated, convention).
  - **At-risk reading.** The quotes for §408A(c)(3)(A)'s last sentence, §219(g)(2)(B) and (C),
    §408A(c)(3)(B)(i) and Notice 2025-67's Roth sentence were added without a live source check (UNFETCHABLE in
    the quote-fidelity ledger). The engine rounds the **reduction** down to $10, so the limit rounds up (single,
    $7,500, MAGI $160,001: $4,000), on §408A(c)(3)(A) applying the §219(g)(2)(C) rule "to any reduction";
    §219(g)(2)(C) read alone rounds the amount its paragraph determines, which would round the reduced limit
    down ($3,990). A limit inside the band moves by under $10 if the source wording settles the other way.

- **Plan-document contribution terms are not inferred.** A generic `401k` account does not establish a SIMPLE
  401(k), a section 401(a)(17) compensation definition, a section 411 vesting schedule, the 403(b) 15-year
  catch-up and its ordering, or a 457(b) final-three-year catch-up. The SIMPLE status, vesting, 403(b) 15-year,
  and 457(b)(3) catch-up are refusals (`irc-401-k-11-simple-401-k-elective-deferral-limit`,
  `irc-408-p-2-E-i-II-simple-enhanced-elective-deferral-election`,
  `irc-411-a-2-vesting-schedule-maximums`, `irc-402-g-7-403b-15-year-catch-up`,
  `irc-414-v-7-402-g-7-403b-15-year-catch-up-exclusion`, and
  `irc-457-b-3-final-three-year-catch-up`). The section 401(a)(17) compensation limit itself is applied:
  with no plan-defined compensation, the owner's wages stand in for it, and an employer match's percent-of-pay
  cap is measured on those wages held to the limit ($360,000 for 2026, Notice 2025-67; grown with the other
  plan limits in later years). On $500,000 of wages, a 100% match of deferrals up to 6% of pay is $21,600,
  not the $24,500 that 6% of uncapped wages would allow. A `457b` account is not a qualified trust and keeps
  its match on uncapped wages. The rule stays approximated because a wage stream names no employer: the match
  is measured on the owner's pay from every employer, so $250,000 from each of two employers gives a $21,600
  match where the sponsoring employer's pay gives $15,000 (`irc-401-a-17-plan-compensation-cap`,
  approximated / understates tax). Catch-up permission, including the ages-60-through-63 amount, is
  likewise approximated — the engine returns a ceiling even though the plan term is absent
  (`irc-414-v-1-plan-permitted-catch-up`). The plan also cannot execute an actual excess-elective-
  deferral correction and its March/April notices, distribution date, or allocable income
  (`irc-402-g-2-excess-elective-deferral-correction`).

- **PLESA facts are not inputs.** SECURE 2.0 section 127, not section 115, enacted the optional
  pension-linked emergency savings account (PLESA) feature. A PLESA is generally a designated-Roth subaccount,
  but the Plan has no separate PLESA account, participant-contribution balance, sponsor cap, earnings allocation,
  or withdrawal/action vocabulary. The published clause-(i) amount is $2,600 for 2026 ([Notice 2025-67](https://www.irs.gov/pub/irs-drop/n-25-67.pdf))
  and $2,700 for 2027 ([Notice 2026-66](https://www.irs.gov/pub/irs-drop/n-26-66.pdf)). The Plan produces
  no result for the lesser-of-indexed-amount-or-sponsor-cap contribution ceiling, nor does it price the section 72(t) withdrawal exception or give a PLESA distribution its
  qualified designated-Roth treatment (`irc-402A-e-1-A-plesa-optional-designated-roth-subaccount`,
  `irc-402A-e-3-A-plesa-participant-contribution-cap`,
  `irc-72-t-2-J-plesa-withdrawal-early-distribution-exception`, and
  `irc-402A-e-7-B-i-plesa-distribution-qualified-roth-treatment`; all out of scope). Primary sources:
  [IRC 402A](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402A&num=0&edition=prelim),
  [IRC 72](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section72&num=0&edition=prelim),
  [Notice 2024-22](https://www.irs.gov/pub/irs-drop/n-24-22.pdf), and
  [SECURE 2.0 section 127](https://www.govinfo.gov/content/pkg/PLAW-117publ328/pdf/PLAW-117publ328.pdf).

- **Saver's Match is awaiting a modeled surface.** SECURE 2.0 section 103 / IRC 6433 applies for taxable years
  beginning after December 31, 2026, not for the 2026 tax year. The Plan has no Saver's Match eligibility,
  qualified-contribution, payment, receiving-account, recovery-distribution, or repayment facts, so it produces
  neither the matching contribution nor the recovery tax on a specified early distribution
  (`irc-6433-a-1-savers-match-qualified-retirement-savings-contributions` and
  `irc-6433-f-6-savers-match-early-distribution-recovery-tax`; both out of scope). Primary sources:
  [IRC 6433](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section6433&num=0&edition=prelim),
  [Notice 2026-48](https://www.irs.gov/pub/irs-drop/n-26-48.pdf), and
  [SECURE 2.0 section 103](https://www.govinfo.gov/content/pkg/PLAW-117publ328/pdf/PLAW-117publ328.pdf).

Sources: [Notice 2025-67](https://www.irs.gov/pub/irs-drop/n-25-67.pdf),
[Notice 2026-66](https://www.irs.gov/pub/irs-drop/n-26-66.pdf),
[IRC §401](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section401&num=0&edition=prelim),
[IRC §402](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section402&num=0&edition=prelim),
[IRC §219](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section219&num=0&edition=prelim),
[IRC §223](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title26-section223&num=0&edition=prelim), and
[IRS Publication 969](https://www.irs.gov/publications/p969).
