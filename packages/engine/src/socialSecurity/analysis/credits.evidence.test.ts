import { taxRule } from '../../rules/taxRuleRegistry.js'
import { expect, it } from 'vitest'

import { describeCalculation, worksheetExpectedRows, worksheetNumber } from '../../rules/describeCalculation.js'
import { ssaQuarterOfCoverageAmounts } from '../../testing/socialSecuritySources.test-support.js'
import { QUARTER_OF_COVERAGE_AMOUNT_BY_YEAR } from '../ssaWageData.js'
import { creditsForYear, estimateCredits } from './credits.js'

const WORKSHEET = 'DOCS/calculations/social-security/covered-work-credit-estimate.md'
const MUTATION = 'DOCS/calculations/social-security/covered-work-credit-estimate.mutation.md'

// Rows A to E: credits, eligible, the retired figure; rows "QC <year>": SSA's amount.
const rows = worksheetExpectedRows(WORKSHEET)
const credits = (label: string): number => worksheetNumber(rows.get(label)![0]!)
const eligible = (label: string): boolean => rows.get(label)![1] === 'yes'

const caseA = [{ year: 1980, amount: 1_200 }, { year: 1990, amount: 1_500 }, { year: 2025, amount: 5_000 }, { year: 2026, amount: 7_000 }]
const caseB = [{ year: 1975, amount: 900 }, ...caseA]
const caseC = Array.from({ length: 10 }, (_, i) => ({ year: 2016 + i, amount: 7_240 }))
const caseE = [{ year: 1936, amount: 5_000 }, { year: 2025, amount: 1_000 }, { year: 2025, amount: 1_000 }]

describeCalculation(
  'covered-work-credit-estimate',
  {
    example: {
      inputs: { caseA, caseB, caseC, caseD: { override: 12 }, caseE },
      expected: { A: credits('A'), B: credits('B'), C: credits('C'), D: credits('D'), E: credits('E') },
      tolerance: 'exact',
    },
    worksheet: WORKSHEET,
    mutation: MUTATION,
  },
  () => {
    it('case A: each year at its own quarter-of-coverage amount (11, where one 2025 amount gave 5)', () => {
      const estimate = estimateCredits(caseA, null)
      expect(estimate).toEqual({ credits: credits('A'), eligible: eligible('A'), estimated: true })
      expect(estimate.credits).not.toBe(worksheetNumber(rows.get('A')![2]!))
    })

    it('case B: a year before 1978 counts at most one credit per $50, up to four (15)', () => {
      expect(estimateCredits(caseB, null)).toEqual({ credits: credits('B'), eligible: eligible('B'), estimated: true })
      expect(creditsForYear(1975, 900)).toBe(4)
      expect(creditsForYear(1975, 120)).toBe(2)
    })

    it('case C: ten years at four credits reach 40, eligible', () => {
      expect(estimateCredits(caseC, null)).toEqual({ credits: credits('C'), eligible: eligible('C'), estimated: true })
    })

    it('case D: an entered count wins and is not an estimate', () => {
      expect(estimateCredits(caseA, 12)).toEqual({ credits: credits('D'), eligible: eligible('D'), estimated: false })
    })

    it('case E: nothing before 1937, and the rows for one year are added before the cap', () => {
      expect(estimateCredits(caseE, null)).toEqual({ credits: credits('E'), eligible: eligible('E'), estimated: true })
      expect(estimateCredits([{ year: 2025, amount: 7_240 }, { year: 2025, amount: 7_240 }], null).credits).toBe(4)
    })

    it("carries SSA's quarter-of-coverage amount for every year 1978 to 2027, 2027's $1,970 included", () => {
      // SSA's own series (DOCS/calculations/social-security/sources/ssa-quarter-of-coverage.table.html,
      // cut from the captured QC.html), not the worksheet's copy of it.
      const page = ssaQuarterOfCoverageAmounts()
      // The captured SSA table ends at 2026; preserve that historical artifact.
      // Read the separate SSA 91 FR 67384 determination from its registered,
      // quote-verified source span; do not extend the archived table in memory.
      const quote = taxRule('ssa-91-fr-67380-quarter-of-coverage-2027').authority[0]!.quotedText
      const match = quote.match(/earnings required for a quarter of coverage in 2027 is \$([\d,]+)/)
      expect(match).not.toBeNull()
      const published2027 = Number(match![1]!.replaceAll(',', ''))
      const years = Object.keys(QUARTER_OF_COVERAGE_AMOUNT_BY_YEAR).map(Number).sort((a, b) => a - b)
      expect(years).toEqual([...page.keys(), 2027].sort((a, b) => a - b))
      expect(years).toHaveLength(50)
      expect(years.filter((year) => year <= 2026 && QUARTER_OF_COVERAGE_AMOUNT_BY_YEAR[year] !== page.get(year))).toEqual([])
      expect(page.get(1978)).toBe(250)
      expect(QUARTER_OF_COVERAGE_AMOUNT_BY_YEAR[2026]).toBe(1_890)
      expect(QUARTER_OF_COVERAGE_AMOUNT_BY_YEAR[2027]).toBe(published2027)
      // Historical worksheet rows copy the SSA page; 2027 uses the separate determination.
      const sheet = [...rows].filter(([key]) => key.startsWith('QC ')).map(([key, cells]) => [Number(key.slice(3)), worksheetNumber(cells[0]!)] as const)
      expect(sheet.filter(([year, amount]) => (year === 2027 ? published2027 : page.get(year)) !== amount)).toEqual([])
      // A later year uses the latest published amount.
      expect(creditsForYear(2030, 7_880)).toBe(4)
      expect(creditsForYear(2030, 7_879)).toBe(3)
    })
  },
)
