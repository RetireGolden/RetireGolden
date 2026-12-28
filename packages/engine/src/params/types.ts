/**
 * Annual parameter pack shape. One pack per tax year; values come from IRS,
 * SSA, CMS, and HHS releases each fall. Refreshing a year is a data-only PR.
 *
 * Sources and the meaning of each figure: DOCS/domain/domain-rules-reference.md.
 */

export type FilingStatus = 'single' | 'marriedFilingJointly'

/** One point on the TIPS par real-yield curve. */
export interface RealYieldCurvePoint {
  maturityYears: number
  /** Par real yield, percent per year (above inflation). */
  realYieldPct: number
}

/**
 * TIPS real-yield curve snapshot: the discount curve for ladder quotes and
 * essential-spending present values. Points sorted ascending by maturity;
 * the ladder engine interpolates linearly and holds the endpoints flat.
 */
export interface RealYieldCurve {
  /** Publication date of the yields (shown as "curve as of" in the UI). */
  asOfIso: string
  /** Human-readable provenance of the snapshot. */
  source: string
  points: RealYieldCurvePoint[]
}

/** Marginal bracket: `ratePct` applies to taxable income above `lowerBound`. */
export interface TaxBracket {
  lowerBound: number
  ratePct: number
}

export interface PerStatus<T> {
  single: T
  marriedFilingJointly: T
}

export interface IrmaaTier {
  /** Tier applies when MAGI (2-year lookback) exceeds this. */
  magiOver: PerStatus<number>
  /**
   * Statutory share of program cost (35/50/65/80/85; the standard premium is
   * 25%), 42 USC 1395r(i)(3)(C). Not used to price a premium: CMS derives each
   * tier's adjustment from the unrounded actuarial rate, so the standard
   * premium times applicablePct / 25 misses its published total by cents
   * (2026 tier 4: 649.28 against 649.20). The ledger reads partBTotalMonthly.
   */
  applicablePct: number
  /** CMS's published total monthly Part B premium for the tier (standard plus the income-related adjustment). */
  partBTotalMonthly: number
  /** Published monthly Part D surcharge. null = not yet verified for this year. */
  partDSurchargeMonthly: number | null
}

export interface ParameterPack {
  year: number

  federalTax: {
    brackets: PerStatus<TaxBracket[]>
    standardDeduction: PerStatus<number>
    /** Additional standard deduction at 65+ (per qualifying person for MFJ). */
    age65Addition: PerStatus<number>
    /**
     * SALT (state + local + property tax) itemized-deduction cap. OBBBA raised it
     * to $40k for 2025 (+1%/yr through 2029, reverting to $10k in 2030). The
     * high-income phasedown toward a $10k floor ($505,000 MAGI threshold for
     * 2026) is applied in tax/federalTax.ts#saltLimitationAfterMagiPhasedown.
     */
    saltCap: number
    /**
     * Net capital loss deductible against ordinary income per year ($3,000;
     * $1,500 MFS — not modeled). Statutory, never indexed since 1978; the
     * remainder carries forward indefinitely.
     */
    capitalLossOrdinaryOffsetLimit: number
    /**
     * IRC §121 primary-residence gain exclusion caps ($250k single / $500k
     * joint). Statutory, unchanged since 1997 and never inflation-indexed —
     * do not apply limitScale/inflation projection to these.
     */
    section121Exclusion: PerStatus<number>
    /** OBBBA senior deduction (2025–2028): per person 65+, MAGI phase-out. */
    seniorDeduction: {
      amountPerPerson: number
      magiPhaseOutStart: PerStatus<number>
      phaseOutRatePct: number
      lastApplicableYear: number
    } | null
    /** Planning-grade individual AMT screen (Form 6251 thresholds). */
    amt: {
      exemption: PerStatus<number>
      exemptionPhaseOutStart: PerStatus<number>
      exemptionPhaseOutRatePct: number
      rate28StartsAbove: number
      rate26Pct: number
      rate28Pct: number
    }
  }

  capitalGains: {
    /** Taxable-income thresholds where the 15% and 20% LTCG rates begin. */
    rate15StartsAbove: PerStatus<number>
    rate20StartsAbove: PerStatus<number>
  }

  niit: {
    ratePct: number
    /** MAGI thresholds; statutorily unindexed. */
    magiThreshold: PerStatus<number>
  }

  /** Provisional-income thresholds for Social Security benefit taxation (unindexed). */
  ssBenefitTaxation: {
    tier50Start: PerStatus<number>
    tier85Start: PerStatus<number>
  }

  contributionLimits: {
    employee401k: number
    catchUp50: number
    /**
     * SECURE 2.0 ages 60–63 "super" catch-up (replaces catchUp50): the IRC
     * §414(v)(2)(E)(i) adjusted dollar amount operative in this pack year.
     *
     * This amount is itself indexed for years after 2025: §414(v)(2)(C)(i)
     * adjusts the (E) amounts off a July 1 2024 base quarter, and Treasury's
     * final catch-up regulations name $11,250 as the initial amount that gets
     * increased, with the *increase* rounded down to a multiple of $500
     * (26 CFR §1.414(v)-1(c)(2)(iii)(B)). That rounding is measured from the
     * fixed base period rather than year over year, so cost-of-living below a
     * step is not lost — it accumulates until it carries the amount up $500.
     *
     * The §414(v)(2)(E)(i)(I) $10,000 leg is not stored because it never
     * governs. See the `irc-414-v-2-E-super-catch-up-window` record in the tax
     * rule registry for the authority and for the reading this displaced.
     */
    superCatchUp60to63: number
    /**
     * Prior-year FICA (IRC 3121(a) / W-2 Box 3) wage threshold. Catch-ups must
     * be designated Roth when the sponsoring-employer figure *exceeds* this
     * amount. See `irc-414-v-7-A-high-earner-roth-catch-up-mandate`.
     */
    rothCatchUpWageThreshold: number
    ira: number
    iraCatchUp50: number
    hsaSelfOnly: number
    hsaFamily: number
    hsaCatchUp55: number
    /** IRS Section 415(c)(1)(A) defined contribution total additions limit. */
    section415cLimit: number
    /**
     * IRC 401(a)(17) annual compensation limit: the most of an employee's
     * annual compensation a qualified plan may take into account. The
     * employer match's percent-of-pay cap is measured against wages held to
     * this amount. See `irc-401-a-17-plan-compensation-cap`.
     */
    section401a17CompensationLimit: number
    /**
     * IRC 408A(c)(3)(B)(ii) applicable dollar amounts, indexed under
     * 408A(c)(3)(D): the modified AGI at which the Roth IRA contribution
     * limit begins to phase out. `single` serves a single filer (the statute's
     * "any other taxpayer"); `marriedFilingJointly` serves a joint return and,
     * as the IRS's annual notice reads it, a qualifying surviving spouse. The
     * phase-out bands
     * themselves (15,000 and 10,000 dollars) are statutory and not indexed, and
     * the married-filing-separately amount (zero) has no filing status here.
     * See `irc-408A-c-3-roth-contribution-agi-phase-out`.
     */
    rothIraPhaseOutStart: { single: number; marriedFilingJointly: number }
  }

  rmd: {
    /** IRS Uniform Lifetime Table (Pub 590-B, 2022+): age -> divisor. */
    uniformLifetimeTable: Record<number, number>
    /**
     * Single Life Table of Treas. Reg. 1.401(a)(9)-9(b): age -> life expectancy
     * in years, ages 0 through 120. One of the three tables IRS Notice 2022-6
     * section 3.02(a) permits for sizing a 72(t) substantially equal periodic
     * payment. Section 3.02(b) selects it for a beneficiary-free distribution
     * year only under the required minimum distribution method; the projection
     * also uses it for fixed amortization as an explicit convention among the
     * permitted tables. It is the shortest of the three, so RMD divides balance
     * by the smallest permitted divisor and fixed amortization uses the shortest
     * permitted annuity term — yielding the largest payment any permitted table
     * would allow, not the smallest.
     */
    singleLifeTable: Record<number, number>
    /** Annual QCD exclusion limit. */
    qcdAnnualLimit: number
  }

  /** Fixed-annuity purchase planning parameters (guaranteed-income depth). */
  annuities: {
    /**
     * QLAC (Qualified Longevity Annuity Contract) maximum premium that a
     * qualified purchase may exclude from the owner's RMD balances. SECURE 2.0
     * removed the 25%-of-balance limit, leaving a flat, inflation-indexed dollar
     * cap. Premium above the cap is not QLAC-eligible.
     */
    qlacPremiumCap: number
    /**
     * IRS Pub 939 Table V (ordinary life annuity, one life) expected-return
     * multiples: age at the annuity starting date → remaining life expectancy
     * in years. Used to derive the non-qualified exclusion ratio
     * (investment-in-contract ÷ expected return). Ages between table entries
     * interpolate linearly; ages outside the table clamp to the endpoints.
     */
    expectedReturnMultiples: Record<number, number>
  }

  /** HECM (reverse mortgage) planning parameters (annuity-pension-and-home-equity decisions). */
  hecm: {
    /**
     * Published principal-limit factors (percent of home value available as
     * the initial principal limit) by age of the youngest borrower, at the
     * expected rate below. Used only as the planning default when the user
     * has not entered a lender-quoted line size; ages between entries
     * interpolate linearly and ages outside clamp to the endpoints.
     */
    principalLimitFactorPctByAge: Record<number, number>
    /** Expected interest rate the factor table was published at (context for the UI). */
    plfExpectedRatePct: number
    /** Planning default for line/loan growth (note rate + annual MIP). */
    defaultGrowthRatePct: number
    /**
     * National maximum claim amount for HECM case assignments in this pack
     * year (HUD Mortgagee Letter). Used only by HUD-validated openings;
     * keyed by case-assignment year, not every future simulation year.
     */
    maximumClaimAmount: number
    /** Initial MIP as percent of MCA (HUD Handbook 4000.1 / ML 2017-12: 2). */
    initialMipPct: number
    /** Annual MIP as percent of outstanding balance (0.5). */
    annualMipPct: number
  }

  medicare: {
    partBStandardMonthly: number
    /**
     * CY Part D annual out-of-pocket threshold (CMS Final Part D Redesign
     * Program Instructions). Pinned for authority; drug-spend modeling remains
     * out of scope without claim inputs.
     */
    partDAnnualOutOfPocketThreshold: number
    /** Ascending by threshold. */
    irmaaTiers: IrmaaTier[]
  }

  /**
   * Chapter 11/12 transfer-tax dollar pins for authority and documentation.
   * The engine does not compute gift or estate tax from these figures.
   */
  transferTax: {
    /** Present-interest annual gift exclusion per donee (Rev. Proc.). */
    annualGiftExclusionPerDonee: number
    /** Basic exclusion amount under IRC 2010(c)(3)(A) for the pack year. */
    basicExclusionAmount: number
  }

  socialSecurity: {
    colaPct: number
    taxableWageBase: number
    /** Annual exempt amounts for the retirement earnings test. */
    earningsTestBelowFraAnnual: number
    earningsTestFraYearAnnual: number
    /**
     * Substantial Gainful Activity (SGA) monthly earnings limit for SSDI: wages
     * above this generally stop disability benefits. (Statutorily blind SGA is
     * higher; not modeled.) @see DOCS/domain/domain-rules-reference.md §4 SSDI
     */
    sgaMonthlyNonBlind: number
  }

  /** HHS poverty guidelines used for ACA in this coverage year. */
  federalPovertyLine: Record<
    'contiguous' | 'alaska' | 'hawaii',
    {
      firstPerson: number
      perAdditionalPerson: number
    }
  >

  /** ACA premium-tax-credit scale (post-2025: enhanced credits expired, 400% FPL cliff restored). */
  aca: {
    /**
     * Expected-contribution percentage of MAGI, piecewise-linear between
     * breakpoints sorted by fplPct. Income above maxFplPctForCredit gets no
     * credit at all (the cliff).
     */
    applicablePctBreakpoints: Array<{ fplPct: number; applicablePct: number }>
    /** Flat applicable percentage strictly below the first breakpoint. */
    applicablePctBelowFirstBreakpoint: number
    /** Ordinary eligibility floor; lower-income exceptions are not modeled. */
    minFplPctForCredit: number
    maxFplPctForCredit: number
  }
}
