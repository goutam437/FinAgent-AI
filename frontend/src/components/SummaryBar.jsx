import { useMemo, useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  CircleDollarSign,
  Tags,
} from 'lucide-react'

const CATEGORY_COLORS = [
  '#059669',
  '#0F766E',
  '#D97706',
  '#64748B',
  '#0284C7',
  '#475569',
  '#A16207',
]

function formatCurrency(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '₹0.00'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

function titleCase(value) {
  return String(value || 'Other')
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

function getCategoryEntries(summary, expenses) {
  const breakdown =
    summary?.categoryBreakdown ??
    summary?.categoryTotals ??
    summary?.categories ??
    summary?.spendingByCategory ??
    null

  let entries = []
  if (Array.isArray(breakdown)) {
    entries = breakdown.map((item) => ({
      name: item.category ?? item.name ?? item.label ?? 'Other',
      amount: Number(item.amount ?? item.total ?? item.spending ?? item.totalSpending ?? 0),
    }))
  } else if (breakdown && typeof breakdown === 'object') {
    entries = Object.entries(breakdown).map(([name, value]) => ({
      name,
      amount: Number(
        typeof value === 'object' && value !== null
          ? value.amount ?? value.total ?? value.spending ?? 0
          : value,
      ),
    }))
  }

  if (!entries.length && Array.isArray(expenses)) {
    const totals = {}
    expenses.forEach((expense) => {
      const category = String(expense.category ?? 'OTHER').toUpperCase()
      totals[category] = (totals[category] || 0) + Number(expense.amount || 0)
    })
    entries = Object.entries(totals).map(([name, amount]) => ({ name, amount }))
  }

  return entries
    .filter((item) => item.name && Number.isFinite(item.amount) && item.amount >= 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 7)
}

function getTrendEntries(expenses) {
  if (!Array.isArray(expenses) || !expenses.length) return []
  const totals = new Map()

  expenses.forEach((expense) => {
    const date = String(expense.date ?? expense.expenseDate ?? '').slice(0, 10)
    if (!date) return
    totals.set(date, (totals.get(date) || 0) + Number(expense.amount || 0))
  })

  return [...totals.entries()]
    .map(([date, amount]) => ({ date, amount }))
    .filter((item) => Number.isFinite(item.amount))
    .sort((a, b) => a.date.localeCompare(b.date))
    .slice(-30)
}

function formatShortDate(date) {
  const parsed = new Date(`${date}T00:00:00`)
  return Number.isNaN(parsed.getTime())
    ? date
    : new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short' }).format(parsed)
}

export function SummaryBar({ summary, expenses = [], loading }) {
  const [hoveredCategory, setHoveredCategory] = useState(null)
  const [hoveredTrend, setHoveredTrend] = useState(null)
  const expenseList = useMemo(
    () => (Array.isArray(expenses) ? expenses : []),
    [expenses],
  )

  const spending = Number(
    summary?.totalSpending ??
      summary?.totalAmount ??
      summary?.totalExpenses ??
      summary?.total ??
      0,
  )
  const today = new Date()
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  const monthlySpending = expenseList.reduce((total, expense) => {
    const date = String(expense.date ?? expense.expenseDate ?? '')
    return date.startsWith(currentMonth) ? total + Number(expense.amount || 0) : total
  }, 0)
  const elapsedDays = Math.max(today.getDate(), 1)
  const dailyAverage = monthlySpending / elapsedDays

  const categories = useMemo(
    () => getCategoryEntries(summary || {}, expenseList),
    [summary, expenseList],
  )
  const categoryTotal = categories.reduce((total, item) => total + item.amount, 0)
  const topCategory = categories[0] || null
  const topCategoryShare =
    topCategory && categoryTotal > 0 ? (topCategory.amount / categoryTotal) * 100 : 0

  const trend = useMemo(() => getTrendEntries(expenseList), [expenseList])
  const width = 720
  const height = 248
  const padding = { top: 18, right: 18, bottom: 38, left: 58 }
  const chartWidth = width - padding.left - padding.right
  const chartHeight = height - padding.top - padding.bottom
  const maxTrend = Math.max(...trend.map((item) => item.amount), 1)
  const points = trend.map((item, index) => ({
    ...item,
    x:
      trend.length === 1
        ? padding.left + chartWidth / 2
        : padding.left + (index / (trend.length - 1)) * chartWidth,
    y: padding.top + chartHeight - (item.amount / maxTrend) * chartHeight,
  }))

  let linePath = ''
  let areaPath = ''
  if (points.length) {
    linePath = points.reduce((path, point, index) => {
      if (index === 0) return `M ${point.x} ${point.y}`
      const previous = points[index - 1]
      const controlX = (previous.x + point.x) / 2
      return `${path} C ${controlX} ${previous.y}, ${controlX} ${point.y}, ${point.x} ${point.y}`
    }, '')
    const baseline = padding.top + chartHeight
    areaPath = `${linePath} L ${points[points.length - 1].x} ${baseline} L ${points[0].x} ${baseline} Z`
  }

  const circumference = 2 * Math.PI * 58

  function showCategory(category, index) {
    const percentage = categoryTotal > 0 ? (category.amount / categoryTotal) * 100 : 0
    setHoveredCategory({
      name: titleCase(category.name),
      amount: formatCurrency(category.amount),
      percentage: `${percentage.toFixed(1)}%`,
      color: CATEGORY_COLORS[index],
    })
  }

  return (
    <>
      <section className="summary-grid flagship-kpi-grid" aria-label="Executive financial KPIs">
        <article className="summary-card kpi-hero-card">
          <div className="summary-card-top">
            <span className="summary-label">Total expenses</span>
            <span className="summary-icon" aria-hidden="true"><CircleDollarSign /></span>
          </div>
          {loading ? (
            <div className="kpi-skeleton"><span className="skeleton skeleton-kpi-value" /></div>
          ) : (
            <>
              <p className="summary-value">{formatCurrency(spending)}</p>
              <span className="summary-caption">Across all transactions</span>
            </>
          )}
        </article>

        <article className="summary-card">
          <div className="summary-card-top">
            <span className="summary-label">Monthly spending</span>
            <span className="summary-icon" aria-hidden="true"><Activity /></span>
          </div>
          {loading ? (
            <div className="kpi-skeleton"><span className="skeleton skeleton-kpi-value" /></div>
          ) : (
            <>
              <p className="summary-value">{formatCurrency(monthlySpending)}</p>
              <span className="summary-caption">{new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric' }).format(today)}</span>
            </>
          )}
        </article>

        <article className="summary-card">
          <div className="summary-card-top">
            <span className="summary-label">Top category</span>
            <span className="summary-icon" aria-hidden="true"><Tags /></span>
          </div>
          {loading ? (
            <div className="kpi-skeleton"><span className="skeleton skeleton-kpi-value" /></div>
          ) : (
            <>
              <p className="summary-value summary-value-category">{topCategory ? titleCase(topCategory.name) : '—'}</p>
              <span className="summary-caption">
                {topCategory ? `${formatCurrency(topCategory.amount)} · ${topCategoryShare.toFixed(1)}% share` : 'No category data yet'}
              </span>
            </>
          )}
        </article>

        <article className="summary-card">
          <div className="summary-card-top">
            <span className="summary-label">Daily average</span>
            <span className="summary-icon" aria-hidden="true"><ArrowDownRight /></span>
          </div>
          {loading ? (
            <div className="kpi-skeleton"><span className="skeleton skeleton-kpi-value" /></div>
          ) : (
            <>
              <p className="summary-value">{formatCurrency(dailyAverage)}</p>
              <span className="summary-caption">This month, to date</span>
            </>
          )}
        </article>
      </section>

      <section className="dashboard-charts-grid flagship-charts-grid" aria-label="Spending visualizations">
        <article className="surface chart-card trend-card">
          <div className="chart-card-heading">
            <div>
              <h2 className="category-card-title">Spending overview</h2>
              <p className="category-card-subtitle">Daily spending trend</p>
            </div>
            <span className="chart-caption-pill">Last 30 activity dates</span>
          </div>

          {loading ? (
            <div className="trend-loading"><span className="skeleton" /><span className="skeleton" /><span className="skeleton" /></div>
          ) : points.length ? (
            <div className="trend-chart-wrap" onMouseLeave={() => setHoveredTrend(null)}>
              <svg className="trend-chart" viewBox={`0 0 ${width} ${height}`} role="img" aria-label="Chronological daily spending area chart">
                {[0, 0.25, 0.5, 0.75, 1].map((ratio) => {
                  const y = padding.top + chartHeight - ratio * chartHeight
                  return (
                    <g key={ratio}>
                      <line className="trend-grid-line" x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
                      <text className="trend-axis-label" x={padding.left - 10} y={y + 4} textAnchor="end">
                        {ratio === 0
                          ? '₹0'
                          : maxTrend * ratio >= 1000
                            ? `₹${(maxTrend * ratio / 1000).toFixed(1)}k`
                            : `₹${Math.round(maxTrend * ratio)}`}
                      </text>
                    </g>
                  )
                })}
                <path className="trend-area" d={areaPath} />
                <path className="trend-line" d={linePath} />
                {points.map((point, index) => (
                  <g key={`${point.date}-${index}`}>
                    {points.length <= 12 || index === 0 || index === points.length - 1 ? (
                      <text className="trend-axis-label" x={point.x} y={height - 10} textAnchor={index === 0 ? 'start' : index === points.length - 1 ? 'end' : 'middle'}>
                        {formatShortDate(point.date)}
                      </text>
                    ) : null}
                    <circle
                      className="trend-hit-point"
                      cx={point.x}
                      cy={point.y}
                      r="12"
                      onMouseEnter={() => setHoveredTrend(point)}
                      onFocus={() => setHoveredTrend(point)}
                      tabIndex="0"
                    />
                    <circle className="trend-visible-point" cx={point.x} cy={point.y} r={hoveredTrend?.date === point.date ? 5 : 3} />
                  </g>
                ))}
              </svg>
              {hoveredTrend && (
                <div
                  className="trend-tooltip"
                  style={{ left: `${(hoveredTrend.x / width) * 100}%`, top: `${(hoveredTrend.y / height) * 100}%` }}
                  role="status"
                >
                  <span>{formatShortDate(hoveredTrend.date)}</span>
                  <strong>{formatCurrency(hoveredTrend.amount)}</strong>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-chart">Spending activity will appear as transactions are recorded.</div>
          )}
        </article>

        <article className="surface chart-card category-donut-card">
          <div className="chart-card-heading">
            <div>
              <h2 className="category-card-title">Category distribution</h2>
              <p className="category-card-subtitle">Where your money goes</p>
            </div>
          </div>
          {loading ? (
            <div className="donut-chart-layout"><span className="skeleton skeleton-donut" /></div>
          ) : categories.length ? (
            <div className="donut-chart-layout">
              <div className="donut-chart" aria-label="Spending by category">
                <svg className="donut-chart-svg" viewBox="0 0 160 160" role="group" aria-label={`Spending total ${formatCurrency(categoryTotal)}`}>
                  <circle className="donut-chart-track" cx="80" cy="80" r="58" fill="none" strokeWidth="22" />
                  <g transform="rotate(-90 80 80)">
                    {categories.map((category, index) => {
                      const segmentLength = categoryTotal > 0 ? (category.amount / categoryTotal) * circumference : 0
                      const offset = categories.slice(0, index).reduce(
                        (total, previous) => total + (categoryTotal > 0 ? (previous.amount / categoryTotal) * circumference : 0),
                        0,
                      )
                      return (
                        <circle
                          key={category.name}
                          className="donut-chart-segment"
                          cx="80"
                          cy="80"
                          r="58"
                          fill="none"
                          stroke={CATEGORY_COLORS[index]}
                          strokeWidth={hoveredCategory?.name === titleCase(category.name) ? 28 : 22}
                          strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                          strokeDashoffset={-offset}
                          onMouseEnter={() => showCategory(category, index)}
                          onMouseLeave={() => setHoveredCategory(null)}
                          onFocus={() => showCategory(category, index)}
                          tabIndex="0"
                        />
                      )
                    })}
                  </g>
                </svg>
                <div className="donut-chart-center" aria-live="polite">
                  <span>{hoveredCategory?.name ?? 'Total spend'}</span>
                  <strong>{hoveredCategory?.amount ?? formatCurrency(categoryTotal)}</strong>
                  {hoveredCategory && <small>{hoveredCategory.percentage}</small>}
                </div>
              </div>
              <div className="donut-legend">
                {categories.map((category, index) => (
                  <div
                    className="donut-legend-item"
                    key={category.name}
                    onMouseEnter={() => showCategory(category, index)}
                    onMouseLeave={() => setHoveredCategory(null)}
                  >
                    <span className="donut-legend-dot" style={{ backgroundColor: CATEGORY_COLORS[index] }} />
                    <span className="donut-legend-name">{titleCase(category.name)}</span>
                    <span className="donut-legend-share">
                      {categoryTotal > 0 ? `${Math.round((category.amount / categoryTotal) * 100)}%` : '0%'}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <div className="empty-chart">Category totals will appear as transactions are recorded.</div>
          )}
        </article>
      </section>
    </>
  )
}
