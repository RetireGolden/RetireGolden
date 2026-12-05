/**
 * Print-styled plan report. A standalone route (outside the workspace shell)
 * that lays out the whole plan — inputs, assumptions, headline results, and
 * the year-by-year appendix — for the browser's print-to-PDF. Replaces the
 * old jspdf/html2canvas path with native print CSS.
 */

import { useEffect } from 'react'
import { Link, useParams } from 'react-router'

import {
  ACCOUNT_CATEGORIES,
  ACCOUNT_CATEGORY_COLOR,
  ACCOUNT_CATEGORY_LABEL,
  hasUnassignedCash,
  UNASSIGNED_CASH_COLOR,
  UNASSIGNED_CASH_KEY,
  UNASSIGNED_CASH_LABEL,
} from './accountCategories'
import { buildResultsRows } from './resultsRows'
import { ScrollRegion } from './ScrollRegion'
import { planNameForTitle } from './planName'
import { usePlannerEdition } from './editionContext'
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'

import type { Account, IncomeStream, Plan } from '@retiregolden/engine/model/plan'
import { moneyLasts } from '@retiregolden/engine/projection/moneyLasts'
import { moneyLastsValue } from './format'
import type { YearResult } from '@retiregolden/engine/projection/types'
import { taxAndPenalties } from '@retiregolden/engine/projection/yearFigures'
import { downloadStandaloneReport } from '../report/downloadReport'
import { useReportBranding } from '../report/brandingContext'
import { accountBalance, buildInheritedSchedules, incomeDetail, ownerName as reportOwnerName } from '../report/reportModel'
import { acaLedgerSummary, acaReportStatus } from './acaReportStatus'
import { SINGLE_WITH_PARTNER_NOTE } from './filingStatusNotice'
import { PlanProvider } from './PlanContext'
import { usePlan } from './planContextCore'
import { fmtMoney, fmtMoneyCompact, fmtPct } from './format'
import { coastFireHorizonYear, fiTargetBasisFacts, fiTargetBasisSentence } from './fiTargetCopy'
import { projectionStartYear, useProjection, startYearDollarsWord } from './useProjection'
import { US_STATES } from './usStates'
import { hasCapitalLossCarryforward } from './capitalLossCarryforwardVisibility'
import { ProfessionalConfirmationMarker } from './ProfessionalConfirmationMarker'
import { projectedParametersSentence } from './projectedParameters'
import { rothConversionSummary, withdrawalOrderSummary } from './strategyLabels'


const ACCOUNT_LABEL: Record<Account['type'], string> = {
  cash: 'Cash', taxable: 'Brokerage', equityComp: 'Equity comp', traditional: 'Traditional', roth: 'Roth', hsa: 'HSA',
  pension: 'Pension', annuity: 'Annuity', property: 'Property', debt: 'Debt',
}

/** The report model's own naming, with the screen's em-dash stand-in for a dangling id. */
const ownerName = (plan: Plan, ownerPersonId: string | null): string =>
  reportOwnerName(plan, ownerPersonId, '—')

function stateName(code: string): string {
  return US_STATES.find((s) => s.value === code)?.label ?? code
}

function incomeLabel(plan: Plan, s: IncomeStream): string {
  if (s.type === 'wages') return `Wages: ${ownerName(plan, s.personId)}`
  if (s.type === 'socialSecurity') return `Social Security: ${ownerName(plan, s.personId)}`
  return s.label
}

const td: React.CSSProperties = { padding: '0.3rem 0.6rem', borderBottom: '1px solid var(--border)' }

function ReportBody() {
  const { plan } = usePlan()
  const reportBranding = useReportBranding()
  const view = useProjection(plan, projectionStartYear(plan))
  const { result, summary } = view
  const fiFacts = fiTargetBasisFacts(summary, plan)
  // The report route sits outside the workspace shell, so it names its own
  // tab: plan + report context, like the rail screens (#430).
  useEffect(() => {
    document.title = `${planNameForTitle(plan.name)} · Report · RetireGolden`
  }, [plan.name])
  useEffect(
    () => () => {
      document.title = 'RetireGolden'
    },
    [],
  )
  const acaLedgerRows = acaLedgerSummary(result.years)
  const inheritedSchedules = buildInheritedSchedules(plan, result.years).accounts
  const hasCarryforward = hasCapitalLossCarryforward(
    plan.household.capitalLossCarryforward,
    result.years,
  )
  // The engine's "money lasts" figures: through the last funded year L, short
  // from the first short year D. A plan short in its first year has no funded
  // year to name, so it says so instead of printing the year before the plan.
  const lasts = moneyLasts(result)
  const moneyLastsKpi = {
    value: moneyLastsValue(lasts, result.startYear),
    sub:
      lasts.depletionYear === null
        ? `through ${result.endYear}`
        : lasts.lastFundedYear < result.startYear
          ? "the plan's first year"
          : `runs short in ${lasts.depletionYear}`,
  }

  // The same engine-figure rows the Results charts draw, in nominal dollars
  // (the printed report's charts are nominal): categories from the engine's
  // balancesByCategory, spending plus tax and penalties from the engine.
  const chartRows = buildResultsRows(view, plan, 'nominal')
  const showUnassignedCash = hasUnassignedCash(result.years)
  const { homeLabel } = usePlannerEdition()

  return (
    <article className="report">
      <header className="report-head">
        <div className="report-head-title">
          {/* Returning to the plan is a back link like every other page's, not
              a third button in the print actions (#767). */}
          <Link to={`/plan/${plan.id}`} className="page-back no-print">
            ← Back to plan
          </Link>
          {/* The report sits outside the workspace shell; the breadcrumb is its
              way back into the plan (#432). Screen only: paper has no links. */}
          <nav className="workspace-breadcrumb no-print" aria-label="Breadcrumb">
            <ol>
              <li>
                <Link to="/">{homeLabel}</Link>
              </li>
              <li>
                <Link to={`/plan/${plan.id}`}>{plan.name}</Link>
              </li>
              <li aria-current="page">Report</li>
            </ol>
          </nav>
          <h1>{plan.name}</h1>
          <p className="muted">
            Retirement plan report · <span className="nowrap">prepared {new Date().toLocaleDateString()}</span>
          </p>
        </div>
        <div className="report-actions no-print">
          <button type="button" className="btn btn-primary btn-small" onClick={() => window.print()}>
            Print / Save as PDF
          </button>
          <button
            type="button"
            className="btn btn-secondary btn-small"
            onClick={() =>
              downloadStandaloneReport({
                plan,
                result,
                summary,
                startYear: view.startYear,
                branding: reportBranding,
              })
            }
          >
            Download HTML report
          </button>
        </div>
      </header>

      <p className="report-disclaimer">
        Educational illustration only, not tax, legal, financial, or medical advice. Figures are projections based on
        the assumptions below and will differ from actual results. See the full disclaimer in the app.
      </p>

      {/* Headline results */}
      <section className="report-section">
        <h2>Headline results</h2>
        <div className="report-kpis">
          <ReportKpi label="Ending net worth" value={fmtMoneyCompact(result.endingNetWorth)} sub={`in ${result.endYear}`} />
          <ReportKpi label="After-tax estate" value={fmtMoneyCompact(summary.endingAfterTaxEstate)} sub="net of heir tax on pre-tax" />
          <ReportKpi label="Money lasts" value={moneyLastsKpi.value} sub={moneyLastsKpi.sub} />
          <ReportKpi label="Lifetime tax" value={fmtMoneyCompact(summary.lifetimeTaxesAndPenalties)} sub="federal + state + penalties" />
        </div>
        <div className="report-kpis mt-md">
          <ReportKpi label="FI Target" value={summary.fiNumber === null ? 'Not priced' : fmtMoneyCompact(summary.fiNumber)} sub={summary.fiNumber === null ? 'no retirement in the plan' : `SWR: ${plan.assumptions.safeWithdrawalRatePct ?? 4}%`} />
          <ReportKpi label="FI Reached" value={summary.fiNumber === null ? 'Not priced' : summary.fiYear !== null ? `${summary.fiYear} (Age ${summary.fiAge})` : 'Never'} sub={fiFacts.householdSize > 1 && fiFacts.personName !== null ? `${fiFacts.personName}'s age, target SWR` : 'based on target SWR'} />
          <ReportKpi label="Avg Savings Rate" value={`${summary.averagePreRetirementSavingsRatePct.toFixed(1)}%`} sub="pre-retirement average" />
          <ReportKpi label="Coast-FIRE Target" value={summary.coastFireNumber === null ? 'Not priced' : fmtMoneyCompact(summary.coastFireNumber)} sub={summary.coastFireNumber === null ? 'no retirement in the plan' : coastFireHorizonYear(fiFacts) === null ? 'needed today' : `needed today to reach FI by ${coastFireHorizonYear(fiFacts)}`} />
        </div>
        <p className="muted">{fiTargetBasisSentence(fiFacts)}</p>
        {/* Each chart is a named image (#430): the year table below is the
            accessible data alternative, so the print charts drop Recharts'
            keyboard tooltip layer rather than nest a focusable application
            inside an image. */}
        <div className="report-chart">
          <h3>Investable balances by account type (nominal)</h3>
          <div
            role="img"
            aria-label={`Stacked area chart of investable balances by account type, ${result.years[0]?.year ?? ''} to ${result.endYear}, nominal dollars. Year-by-year figures are in the appendix table below.`}
          >
          <AreaChart width={700} height={260} data={chartRows} margin={{ left: 8, right: 8, top: 8 }} accessibilityLayer={false}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="year" tick={{ fill: 'var(--muted)', fontSize: 11 }} />
            <YAxis tickFormatter={fmtMoneyCompact} tick={{ fill: 'var(--muted)', fontSize: 11 }} width={64} />
            <Tooltip formatter={(v: unknown) => fmtMoney(Number(v))} />
            <Legend />
            {ACCOUNT_CATEGORIES.map((c) => (
              <Area key={c} dataKey={c} stackId="bal" name={ACCOUNT_CATEGORY_LABEL[c]} stroke={ACCOUNT_CATEGORY_COLOR[c]} fill={ACCOUNT_CATEGORY_COLOR[c]} fillOpacity={0.55} isAnimationActive={false} />
            ))}
            {showUnassignedCash ? (
              <Area key={UNASSIGNED_CASH_KEY} dataKey={UNASSIGNED_CASH_KEY} stackId="bal" name={UNASSIGNED_CASH_LABEL} stroke={UNASSIGNED_CASH_COLOR} fill={UNASSIGNED_CASH_COLOR} fillOpacity={0.55} isAnimationActive={false} />
            ) : null}
          </AreaChart>
          </div>
        </div>
        <div className="report-chart">
          <h3>Income vs. spending (nominal)</h3>
          <div
            role="img"
            aria-label={`Bar chart of total income against spending plus tax, ${result.years[0]?.year ?? ''} to ${result.endYear}, nominal dollars. Year-by-year figures are in the appendix table below.`}
          >
          <BarChart width={700} height={220} data={chartRows} margin={{ left: 8, right: 8, top: 8 }} accessibilityLayer={false}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="year" tick={{ fill: 'var(--muted)', fontSize: 11 }} />
            <YAxis tickFormatter={fmtMoneyCompact} tick={{ fill: 'var(--muted)', fontSize: 11 }} width={64} />
            <Tooltip formatter={(v: unknown) => fmtMoney(Number(v))} />
            <Legend />
            {/* Income is green (chart-3), spending gold: money in reads as green. */}
            <Bar dataKey="income" name="Income" fill="var(--chart-3)" isAnimationActive={false} />
            <Bar dataKey="spending" name="Spending + tax" fill="var(--chart-1)" isAnimationActive={false} />
          </BarChart>
          </div>
        </div>
        <div className="report-chart">
          <h3>Tax and MAGI (nominal)</h3>
          <div
            role="img"
            aria-label={`Line chart of total tax and MAGI, ${result.years[0]?.year ?? ''} to ${result.endYear}, nominal dollars. Year-by-year figures are in the appendix table below.`}
          >
          <LineChart width={700} height={200} data={chartRows} margin={{ left: 8, right: 8, top: 8 }} accessibilityLayer={false}>
            <CartesianGrid stroke="var(--border)" strokeDasharray="3 3" />
            <XAxis dataKey="year" tick={{ fill: 'var(--muted)', fontSize: 11 }} />
            <YAxis tickFormatter={fmtMoneyCompact} tick={{ fill: 'var(--muted)', fontSize: 11 }} width={64} />
            <Tooltip formatter={(v: unknown) => fmtMoney(Number(v))} />
            <Legend />
            <Line dataKey="tax" name="Tax" stroke="var(--chart-4)" dot={false} strokeWidth={2} isAnimationActive={false} />
            <Line dataKey="magi" name="MAGI" stroke="var(--chart-2)" dot={false} strokeWidth={2} isAnimationActive={false} />
          </LineChart>
          </div>
        </div>
      </section>

      {/* Inputs */}
      <section className="report-section">
        <h2>Household</h2>
        <p className="muted">
          {plan.household.filingStatus === 'marriedFilingJointly' ? 'Married filing jointly' : 'Single'} · {stateName(plan.household.state)}
        </p>
        {/* Two people under "Single" is a legal plan shape; the report says
            how it was priced rather than leaving the header to contradict
            the two-person table below it (#555). */}
        {plan.household.filingStatus === 'single' && plan.household.people.length === 2 ? (
          <p className="muted" data-testid="single-with-partner-notice">
            Two people on a Single-filing plan: {SINGLE_WITH_PARTNER_NOTE}
          </p>
        ) : null}
        <ScrollRegion label="Household" grow className="report-table-wrap">
          <table className="report-table">
            <caption className="sr-only">Household members</caption>
            <thead><tr><th scope="col">Person</th><th scope="col">Date of birth</th><th scope="col">Retirement age</th><th scope="col">Planning age</th></tr></thead>
            <tbody>
              {plan.household.people.map((p) => (
                <tr key={p.id}>
                  <td style={td}>{p.name}</td>
                  <td style={td}>{p.dob}</td>
                  <td style={td}>{p.retirementAge ?? '—'}</td>
                  <td style={td}>{p.longevity.planningAge}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </ScrollRegion>
      </section>

      <section className="report-section">
        <h2>Accounts</h2>
        <ScrollRegion label="Accounts" grow className="report-table-wrap">
          <table className="report-table">
            <caption className="sr-only">Accounts</caption>
            <thead><tr><th scope="col">Account</th><th scope="col">Type</th><th scope="col">Owner</th><th scope="col" style={{ textAlign: 'right' }}>Balance</th><th scope="col" style={{ textAlign: 'right' }}>Return</th></tr></thead>
            <tbody>
              {plan.accounts.map((a) => (
                <tr key={a.id}>
                  <td style={td}>{a.name}</td>
                  <td style={td}>{ACCOUNT_LABEL[a.type]}</td>
                  <td style={td}>{ownerName(plan, a.ownerPersonId)}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(accountBalance(a))}</td>
                  <td style={{ ...td, textAlign: 'right' }}>{a.annualReturnPct !== null ? `${a.annualReturnPct}%` : 'default'}</td>
                </tr>
              ))}
              {plan.accounts.length === 0 ? <tr><td style={td} colSpan={5}>No accounts.</td></tr> : null}
            </tbody>
          </table>
        </ScrollRegion>
      </section>

      <section className="report-section">
        <h2>Income</h2>
        <ScrollRegion label="Income" grow className="report-table-wrap">
          <table className="report-table">
            <caption className="sr-only">Income sources</caption>
            <thead><tr><th scope="col">Source</th><th scope="col">Detail</th></tr></thead>
            <tbody>
              {plan.incomes.map((s) => (
                <tr key={s.id}><td style={td}>{incomeLabel(plan, s)}</td><td style={td}>{incomeDetail(s)}</td></tr>
              ))}
              {plan.incomes.length === 0 ? <tr><td style={td} colSpan={2}>No income streams.</td></tr> : null}
            </tbody>
          </table>
        </ScrollRegion>
      </section>

      <section className="report-section">
        <h2>Spending &amp; strategy</h2>
        <ScrollRegion label="Spending and strategy" grow className="report-table-wrap">
          <table className="report-table">
            <caption className="sr-only">Spending and strategy</caption>
            <tbody>
              <tr><td style={td}>Baseline annual spending</td><td style={{ ...td, textAlign: 'right' }}>{fmtMoney(plan.expenses.baseAnnual)} ({startYearDollarsWord(plan)} $)</td></tr>
              <tr><td style={td}>Retirement phases</td><td style={{ ...td, textAlign: 'right' }}>{plan.expenses.phases.length ? plan.expenses.phases.map((p) => `${p.multiplier}× from ${p.fromAge}`).join(', ') : 'none'}</td></tr>
              <tr><td style={td}>One-time goals</td><td style={{ ...td, textAlign: 'right' }}>{plan.expenses.oneTimeGoals.length}</td></tr>
              <tr><td style={td}>Pre-65 premium / person</td><td style={{ ...td, textAlign: 'right' }}>{fmtMoney(plan.expenses.healthcare.pre65MonthlyPremiumPerPerson)}/mo{acaReportStatus(plan, result.years)}</td></tr>
              <tr><td style={td}>Withdrawal order</td><td style={{ ...td, textAlign: 'right' }}>{withdrawalOrderSummary(plan.strategies.withdrawalOrder)}</td></tr>
              <tr><td style={td}>Roth conversions</td><td style={{ ...td, textAlign: 'right' }}>{rothConversionSummary(plan.strategies.rothConversion)}</td></tr>
              <tr><td style={td}>QCD per year</td><td style={{ ...td, textAlign: 'right' }}>{fmtMoney(plan.strategies.qcdAnnual)}</td></tr>
            </tbody>
          </table>
        </ScrollRegion>
      </section>

      {acaLedgerRows.length > 0 ? (
        <section className="report-section">
          <h2>ACA current-year ledger</h2>
          <ScrollRegion label="ACA current-year ledger" grow className="report-table-wrap">
            <table className="report-table">
              <caption className="sr-only">ACA current-year ledger</caption>
              <thead>
                <tr>
                  <th scope="col">Year</th>
                  <th scope="col">Gross enrollment premium</th>
                  <th scope="col">Applicable SLCSP</th>
                  <th scope="col">Modeled allowable PTC</th>
                  <th scope="col">Economic net premium</th>
                  <th scope="col">Readiness</th>
                </tr>
              </thead>
              <tbody>
                {acaLedgerRows.map((row) => (
                  <tr key={row.year}>
                    <td style={td}>{row.year}</td>
                    <td style={td}>{fmtMoney(row.grossEnrollmentPremium)}</td>
                    <td style={td}>{row.applicableSlcspPremium === null ? 'Not modeled' : fmtMoney(row.applicableSlcspPremium)}</td>
                    <td style={td}>{row.modeledAllowablePtc === null ? 'Not modeled' : fmtMoney(row.modeledAllowablePtc)}</td>
                    <td style={td}>{fmtMoney(row.economicNetPremium)}</td>
                    <td style={td}>{row.readiness === 'actionable' ? 'Actionable' : 'Non-actionable'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </ScrollRegion>
        </section>
      ) : null}

      <section className="report-section">
        <h2>Assumptions</h2>
        <ScrollRegion label="Assumptions" grow className="report-table-wrap">
          <table className="report-table">
            <caption className="sr-only">Assumptions</caption>
            <tbody>
              <tr><td style={td}>General inflation</td><td style={{ ...td, textAlign: 'right' }}>{fmtPct(plan.assumptions.inflationPct / 100, 1)}</td></tr>
              <tr><td style={td}>Healthcare extra inflation</td><td style={{ ...td, textAlign: 'right' }}>{fmtPct(plan.assumptions.healthcareExtraInflationPct / 100, 1)}</td></tr>
              <tr><td style={td}>Default return</td><td style={{ ...td, textAlign: 'right' }}>{fmtPct(plan.assumptions.defaultReturnPct / 100, 1)}</td></tr>
              <tr><td style={td}>Safe withdrawal rate</td><td style={{ ...td, textAlign: 'right' }}>{fmtPct((plan.assumptions.safeWithdrawalRatePct ?? 4) / 100, 1)}</td></tr>
              <tr><td style={td}>State effective tax</td><td style={{ ...td, textAlign: 'right' }}>{fmtPct(plan.assumptions.stateEffectiveTaxPct / 100, 1)}</td></tr>
              <tr><td style={td}>Local income tax</td><td style={{ ...td, textAlign: 'right' }}>{fmtPct(plan.assumptions.localIncomeTaxPct / 100, 1)}</td></tr>
              <tr><td style={td}>Heir tax rate (pre-tax estate)</td><td style={{ ...td, textAlign: 'right' }}>{fmtPct(plan.assumptions.heirTaxRatePct / 100, 0)}</td></tr>
              <tr><td style={td}>Social Security COLA</td><td style={{ ...td, textAlign: 'right' }}>{plan.assumptions.ssCola.mode === 'matchInflation' ? 'inflation, except 3.6% into 2027 if projected; no start-year increase' : `${plan.assumptions.ssCola.annualPct}% fixed`}</td></tr>
              <tr><td style={td}>SS trust-fund cut</td><td style={{ ...td, textAlign: 'right' }}>{plan.assumptions.ssHaircut ? `${plan.assumptions.ssHaircut.cutPct}% from ${plan.assumptions.ssHaircut.fromYear}` : 'none (scheduled benefits)'}</td></tr>
            </tbody>
          </table>
        </ScrollRegion>
        <p className="muted small">
          Federal tax brackets, contribution limits, RMD tables, Medicare/IRMAA, and FPL come from dated parameter
          sets; values beyond the latest published year are indexed forward at the assumed inflation rate.
          {projectedParametersSentence(view.startYear, plan.assumptions) === null
            ? null
            : ` ${projectedParametersSentence(view.startYear, plan.assumptions)}`}
        </p>
      </section>

      {result.warnings.length > 0 ? (
        <section className="report-section">
          <h2>Modeling notes</h2>
          <ul>
            {result.warnings.map((w) => <li key={w}>{w}</li>)}
          </ul>
        </section>
      ) : null}

      {/* Appendix */}
      <section className="report-section report-appendix">
        <h2>Year-by-year appendix (nominal $)</h2>
        <ScrollRegion label="Year-by-year appendix" grow>
          <table className="report-table report-appendix-table">
            <caption className="sr-only">Year-by-year appendix, nominal dollars</caption>
          <thead>
            <tr>
              <th scope="col">Year</th><th scope="col">Age</th><th scope="col" style={{ textAlign: 'right' }}>Income</th><th scope="col" style={{ textAlign: 'right' }}>Expenses</th>
              <th scope="col" style={{ textAlign: 'right' }}>Contrib.</th><th scope="col" style={{ textAlign: 'right' }}>Match</th>
              <th scope="col" style={{ textAlign: 'right' }}>RMD</th><th scope="col" style={{ textAlign: 'right' }}>Conv.</th><th scope="col" style={{ textAlign: 'right' }}>Tax</th>
              {hasCarryforward ? <th scope="col" style={{ textAlign: 'right' }}>Loss CF</th> : null}
              <th scope="col" style={{ textAlign: 'right' }}>Investable</th><th scope="col" style={{ textAlign: 'right' }}>Net worth</th>
            </tr>
          </thead>
          <tbody>
            {result.years.map((y: YearResult) => (
              <tr key={y.year}>
                <td style={td}>{y.year}</td>
                <td style={td}>{y.people.map((p) => (p.alive ? p.ageAttained : '—')).join('/')}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.incomes.total)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.expenses.total)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.contributions)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.employerMatch)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.rmd)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.rothConversion)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(taxAndPenalties(y))}</td>
                {hasCarryforward ? <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.capitalLossCarryforwardRemaining)}</td> : null}
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.investableTotal)}</td>
                <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(y.netWorth)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        </ScrollRegion>
      </section>

      {inheritedSchedules.length > 0 ? (
        <section className="report-section report-appendix">
          <h2>Inherited account schedules (nominal $)</h2>
          <p className="muted small">
            Compact schedule per inherited account. Full notes and citations are on the Results page.
          </p>
          {inheritedSchedules.map((account) => (
            <div key={account.accountId} className="mt-ms">
              <h3 style={{ fontSize: '1rem', margin: '0 0 0.35rem' }}>
                {account.accountName}: {account.regimeLabel}
              </h3>
              {account.isRefusal ? (
                <p className="muted small">
                  Needs review: the model does not cover these facts, so it shows the limitation rather than guessing.
                  The schedule below uses the simpler planning estimate.
                </p>
              ) : null}
              {account.isSuccessorScope ? (
                <p className="muted small">
                  After the beneficiary&apos;s death the account passes to a successor; successor schedules are not
                  modeled and no amounts are forced.
                </p>
              ) : null}
              {account.isLegacyApproximation && !account.isRefusal ? (
                <p className="muted small">Planning estimate (beneficiary details not supplied).</p>
              ) : null}
              {account.finalDeadlineYear !== null ? (
                <p className="muted small">Final deadline year: {account.finalDeadlineYear}</p>
              ) : null}
              {account.needsProfessionalConfirmation ? <ProfessionalConfirmationMarker compact /> : null}
              <ScrollRegion label={`${account.accountName} schedule`} grow>
                <table className="report-table report-appendix-table">
                  <caption className="sr-only">{`${account.accountName} distribution schedule`}</caption>
                <thead>
                  <tr>
                    <th scope="col">Year</th>
                    <th scope="col">Kind</th>
                    <th scope="col" style={{ textAlign: 'right' }}>Required</th>
                    <th scope="col" style={{ textAlign: 'right' }}>Executed</th>
                  </tr>
                </thead>
                <tbody>
                  {account.years.map((row) => (
                    <tr key={row.year}>
                      <td style={td}>{row.year}</td>
                      <td style={td}>{row.kindLabel}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(row.requiredAmount)}</td>
                      <td style={{ ...td, textAlign: 'right' }}>{fmtMoney(row.executedRequiredAmount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              </ScrollRegion>
            </div>
          ))}
        </section>
      ) : null}
    </article>
  )
}

function ReportKpi({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="report-kpi">
      <span className="kpi-label">{label}</span>
      <span className="kpi-value">{value}</span>
      <span className="kpi-sub">{sub}</span>
    </div>
  )
}

export function ReportPage() {
  const { planId } = useParams()
  if (!planId) return null
  return (
    <PlanProvider planId={planId}>
      <ReportBody />
    </PlanProvider>
  )
}
