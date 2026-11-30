/**
 * "SSDI and retirement planning" - a Social Security article.
 */

import type { ArticleBlock } from '../learningRegistry'

export const blocks: ArticleBlock[] = [
  {
    type: 'prose',
    md: 'Social Security Disability Insurance (SSDI) is a separate benefit from retirement, but it matters to a retirement planner for one key reason: **at full retirement age, SSDI converts to the retirement benefit at the same dollar amount.** If you become disabled before your retirement-claim age, SSDI is the bridge that pays you until then.',
  },
  { type: 'heading', text: 'Quick takeaways' },
  {
    type: 'list',
    items: [
      'SSDI pays your **full PIA** with no early-retirement reduction, even if disability began years before 62, unless you had already started a reduced retirement benefit before the first disability payment. Because SSDI already pays the full PIA, waiting earns no delayed-retirement credits.',
      'SSDI pays nothing for the first **five full months** you are disabled. The planner pays from the sixth month after the month your disability began, or from June of that year if you choose **Not sure** for the month, which it reads as January 1.',
      'At full retirement age it **converts automatically** to the retirement benefit at the same dollar amount (no jump, no paperwork).',
      'Before FRA, earning over the **Substantial Gainful Activity (SGA)** limit suspends SSDI; this is not the same as the retirement earnings test.',
    ],
  },
  { type: 'heading', text: 'Why SSDI pays the full PIA' },
  {
    type: 'prose',
    md: 'When you claim *retirement* benefits before full retirement age, your benefit is permanently reduced. SSDI is different: a disabled worker receives their full Primary Insurance Amount (PIA) regardless of age at onset; the early reduction does not apply, unless a reduced retirement benefit had already started before the first disability payment (see below). For an actual SSA disability award, PIA can be computed with a different indexing year and computation-year count than an ordinary later retirement claim, and a **disability freeze** can exclude qualifying years from the average (see [20 CFR 404.211](https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm)). RetireGolden does not adjudicate disability or insured status: the **month and year** you enter place the SSDI payment path (the full PIA, or the reduced amount described below, from the first month after the waiting period through FRA conversion). If you supply PIA directly, use the figure from your SSA award, not a net monthly payment treated as PIA. If you derive PIA from earnings here and the disability began before the year you turn 62, RetireGolden computes it for the year the disability began: earnings are indexed to two years before that year, the average covers the years from age 22 through the year before the disability, up to five low years are dropped (one for each five of those years, so fewer than five only when there are fewer than 25), and that year\'s bend points apply.',
  },
  {
    type: 'callout',
    tone: 'note',
    md: 'Under [20 CFR 404.211](https://www.ssa.gov/OP_Home/cfr20/404/404-0211.htm), a disability freeze generally excludes computation-base years wholly within an established period of disability, and elapsed years wholly or partly within it, unless counting those years would yield a higher PIA. RetireGolden treats the disability you enter as running from its start until full retirement age, so a PIA derived from earnings leaves out the year it began and every later year. It does not model a second period of disability or the child-care dropout, which applies only to a disability that begins before age 37 (the planner accepts an onset from age 40).',
  },
  { type: 'heading', text: 'The five-month waiting period' },
  {
    type: 'prose',
    md: 'Social Security pays disability benefits only after you have been disabled for five full calendar months ([42 U.S.C. 423(c)(2)](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section423&num=0&edition=prelim)). A month counts only if you were disabled for all of it, so if your disability began on March 10, the waiting period is April through August and the first payment is for September. If it began on the 1st of a month, that month counts, and the first payment is one month sooner. There is no waiting period if you were entitled to disability benefits within the last five years, or for ALS; RetireGolden always applies it. If the first payment would fall in or after the month you reach full retirement age, there is no disability benefit, and your retirement claim applies instead.',
  },
  { type: 'heading', text: 'The SGA gate (before FRA)' },
  {
    type: 'prose',
    md: 'While receiving SSDI before FRA, earning above the Substantial Gainful Activity limit generally stops the benefit. In 2026, SGA is $1,690 per month for non-blind work ($2,830 if statutorily blind). SSA also offers a trial work period and extended Medicare, which RetireGolden does not model. The planner applies a simple annual check: if your wages exceed SGA × 12, SSDI is suspended for that year.',
  },
  {
    type: 'table',
    caption: 'SSDI and an early retirement claim, side by side.',
    columns: ['', 'SSDI before FRA', 'Retirement benefit claimed early'],
    rows: [
      ['Monthly amount', 'Your full PIA, with no age reduction, unless a reduced retirement claim came first (see below)', 'PIA reduced permanently for every month before FRA'],
      ['Earnings limit', 'Wages above the SGA limit generally stop the benefit outright', 'The earnings test withholds benefits, then credits them back at FRA'],
      ['Delayed credits', 'None. You are already receiving the benefit', 'Available only if you have not claimed yet'],
      ['At full retirement age', 'Converts automatically to the retirement benefit at the same amount, which keeps any reduction from an earlier retirement claim', 'Stays reduced, except that any months the earnings test withheld are credited back and the benefit is recomputed'],
    ],
  },
  { type: 'heading', text: 'Conversion at FRA' },
  {
    type: 'prose',
    md: 'In the month you reach full retirement age, SSDI automatically becomes a retirement benefit. The dollar amount is unchanged (both are the PIA, or both carry the same reduction after an earlier retirement claim), so there is no discontinuity in your income. From FRA onward, the usual retirement rules apply: no earnings test (it ends at FRA), but also no further delayed credits, because you are already receiving the benefit.',
  },
  { type: 'heading', text: 'If you claimed retirement before the disability' },
  {
    type: 'prose',
    md: 'If your reduced retirement benefit started before your first disability payment, the reduction does not go away. The retirement benefit is paid until the disability benefit starts, and the disability benefit is then reduced as if you had reached full retirement age in its first month ([42 U.S.C. 402(q)(2)](https://uscode.house.gov/view.xhtml?req=granuleid:USC-prelim-title42-section402&num=0&edition=prelim)): only for the months you received retirement benefits before it, so the reduction is smaller than your original one. At full retirement age the benefit becomes a retirement benefit again with that same smaller reduction, because the months you were entitled to disability benefits do not count toward it ([Social Security Act §202(q)(7)](https://www.ssa.gov/OP_Home/ssact/title02/0202.htm)). For example, with a PIA of $2,000 and a claim at 62 that is 60 months before full retirement age, the retirement benefit is $1,400 a month (30 percent less). If disability benefits start 41 months after that claim, the reduction becomes 22.08 percent: $1,558.33 a month, before and after full retirement age. RetireGolden applies this when your claim age comes before the first disability payment. In the year disability benefits begin, the retirement earnings test applies to the retirement months before them (any month it withholds also shortens the disability benefit\'s reduction), and earnings above the SGA limit stop only the disability months.',
  },
  { type: 'heading', text: 'How to use this in RetireGolden' },
  {
    type: 'prose',
    md: 'On the Social Security step, expand **Disability (SSDI)** and enter the month and year your disability began as a planning assumption (not an SSA eligibility determination). With a month, the planner pays the disability benefit from the sixth month after it: your full PIA, unless an earlier retirement claim reduced it. If you choose **Not sure**, the plan assumes January 1, so the first payment is for June of that year: the earliest Social Security allows, and so the largest amount for that year. Either way it pays that instead of your retirement claim age (unless that claim age comes before the first disability payment, as described above), applies the SGA gate before FRA, and continues the same amount through FRA conversion, flowing into the normal tax, IRMAA, and ACA calculations like any other Social Security income.',
  },
  { type: 'heading', text: 'Common mistakes' },
  {
    type: 'list',
    items: [
      'Entering an SSDI benefit as an early retirement claim, which applies a reduction that SSDI does not have.',
      'Expecting delayed-retirement credits to accrue while SSDI is being paid.',
      'Confusing the SGA limit with the retirement earnings test. SGA can stop the benefit; the earnings test only withholds and later credits it back.',
      'Counting on the trial work period or extended Medicare in a projection. RetireGolden does not model either.',
    ],
  },
]
