import { useState } from 'react'
import {
  Activity,
  ArrowDownRight,
  CircleDollarSign,
  Tags,
} from 'lucide-react'

const CATEGORY_COLORS = [
  '#6366F1',
  '#10B981',
  '#F59E0B',
  '#F43F5E',
  '#06B6D4',
  '#8B5CF6',
  '#64748B',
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

function getCategoryEntries(summary) {
  const breakdown =
    summary?.categoryBreakdown ??
    summary?.categoryTotals ??
    summary?.categories ??
    summary?.spendingByCategory ??
    []

  if (Array.isArray(breakdown)) {
    return breakdown
      .map((item) => ({
        name: item.category ?? item.name ?? item.label ?? 'Other',
        amount: Number(
          item.amount ??
            item.total ??
            item.spending ??
            item.totalSpending ??
            item.totalAmount ??
            0,
        ),
        percentage: Number(item.percentage ?? item.percent),
      }))
      .filter((item) => Number.isFinite(item.amount))
  }

  if (breakdown && typeof breakdown === 'object') {
    return Object.entries(breakdown).map(([name, value]) => ({
      name,
      amount: Number(
        typeof value === 'object' && value !== null
          ? value.amount ?? value.total ?? value.spending ?? 0
          : value,
      ),
      percentage: Number(
        typeof value === 'object' && value !== null
          ? value.percentage ?? value.percent
          : undefined,
      ),
    }))
  }

  return []
}

function titleCase(value) {
  return String(value)
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase())
}

export function SummaryBar({ summary, expenses, transactionCount, loading }) {
  const [hoveredCategory, setHoveredCategory] = useState(null)
  const expenseList = Array.isArray(expenses) ? expenses : []
  const spending = Number(
    summary?.totalSpending ??
      summary?.totalAmount ??
      summary?.totalExpenses ??
      summary?.total ??
      0,
  )
  const transactions = Number(
    summary?.totalTransactions ??
      summary?.transactionCount ??
      summary?.count ??
      transactionCount ??
      0,
  )
  const categories = getCategoryEntries(summary)
    .filter((item) => Number.isFinite(item.amount) && item.amount >= 0)
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 7)
  const categoryTotal = categories.reduce((total, item) => total + item.amount, 0)
  const topCategory = categories[0]
  const today = new Date()
  const currentMonth = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}`
  const dailyTotal = expenseList.reduce((total, expense) => {
    const date = String(expense.date ?? expense.expenseDate ?? '')
    return date.startsWith(currentMonth) ? total + Number(expense.amount || 0) : total
  }, 0)
  const dailyAverage = dailyTotal / today.getDate()
  const circumference = 2 * Math.PI * 58

  function showCategory(category, index) {
    const percentage =
      categoryTotal > 0 ? (category.amount / categoryTotal) * 100 : 0
    setHoveredCategory({
      name: titleCase(category.name),
      amount: formatCurrency(category.amount),
      percentage: `${percentage.toFixed(1)}%`,
      color: CATEGORY_COLORS[index],
    })
  }

  return (
    <>
      <section className="summary-grid" aria-label="Spending analytics">
        <article className="summary-card">
          <div className="summary-card-top">
            <span className="summary-label">Total spent</span>
            <span className="summary-icon" aria-hidden="true">
              <CircleDollarSign />
            </span>
          </div>
          {loading ? (
            <div className="kpi-skeleton" aria-label="Loading total spending">
              <span className="skeleton skeleton-kpi-value" />
              <span className="skeleton skeleton-kpi-caption" />
            </div>
          ) : (
            <>
              <p className="summary-value">{formatCurrency(spending)}</p>
              <span className="summary-caption">Across all your transactions</span>
            </>
          )}
        </article>

        <article className="summary-card">
          <div className="summary-card-top">
            <span className="summary-label">Transactions</span>
            <span className="summary-icon" aria-hidden="true">
              <Activity />
            </span>
          </div>
          {loading ? (
            <div className="kpi-skeleton" aria-label="Loading transactions">
              <span className="skeleton skeleton-kpi-value" />
              <span className="skeleton skeleton-kpi-caption" />
            </div>
          ) : (
            <>
              <p className="summary-value">{transactions.toLocaleString('en-IN')}</p>
              <span className="summary-caption">Expenses tracked so far</span>
            </>
          )}
        </article>

        <article className="summary-card">
          <div className="summary-card-top">
            <span className="summary-label">Highest spend category</span>
            <span className="summary-icon" aria-hidden="true">
              <Tags />
            </span>
          </div>
          {loading ? (
            <div className="kpi-skeleton" aria-label="Loading top category">
              <span className="skeleton skeleton-kpi-value" />
              <span className="skeleton skeleton-kpi-caption" />
            </div>
          ) : (
            <>
              <p className="summary-value summary-value-category">
                {topCategory ? titleCase(topCategory.name) : '—'}
              </p>
              <span className="summary-caption">
                {topCategory
                  ? `${formatCurrency(topCategory.amount)} spent`
                  : 'No category data yet'}
              </span>
            </>
          )}
        </article>

        <article className="summary-card">
          <div className="summary-card-top">
            <span className="summary-label">Daily average</span>
            <span className="summary-icon summary-icon-teal" aria-hidden="true">
              <ArrowDownRight />
            </span>
          </div>
          {loading ? (
            <div className="kpi-skeleton" aria-label="Loading daily average">
              <span className="skeleton skeleton-kpi-value" />
              <span className="skeleton skeleton-kpi-caption" />
            </div>
          ) : (
            <>
              <p className="summary-value">{formatCurrency(dailyAverage)}</p>
              <span className="summary-caption">This month, to date</span>
            </>
          )}
        </article>
      </section>

      <section className="dashboard-charts-grid" aria-label="Category spending charts">
        <article className="surface chart-card donut-card">
          <div className="chart-card-heading">
            <div>
              <h2 className="category-card-title">Spending mix</h2>
              <p className="category-card-subtitle">A snapshot by category</p>
            </div>
            <span className="chart-caption-pill">All time</span>
          </div>
          {loading ? (
            <div className="donut-chart-layout" aria-label="Loading spending mix">
              <span className="skeleton skeleton-donut" />
              <div className="donut-skeleton-legend">
                {[1, 2, 3, 4].map((item) => (
                  <span className="skeleton skeleton-legend-line" key={item} />
                ))}
              </div>
            </div>
          ) : categories.length ? (
            <div className="donut-chart-layout">
              <div className="donut-chart" aria-label="Spending by category">
                <svg
                  className="donut-chart-svg"
                  viewBox="0 0 160 160"
                  role="group"
                  aria-label={`Interactive spending donut chart totaling ${formatCurrency(categoryTotal)}`}
                >
                  <circle
                    className="donut-chart-track"
                    cx="80"
                    cy="80"
                    r="58"
                    fill="none"
                    strokeWidth="22"
                  />
                  <g transform="rotate(-90 80 80)">
                    {categories.map((category, index) => {
                      const segmentLength =
                        categoryTotal > 0
                          ? (category.amount / categoryTotal) * circumference
                          : 0
                      const offset = categories
                        .slice(0, index)
                        .reduce(
                          (total, previous) =>
                            total +
                            (categoryTotal > 0
                              ? (previous.amount / categoryTotal) * circumference
                              : 0),
                          0,
                        )
                      return (
                        <circle
                          key={category.name}
                          className={`donut-chart-segment ${
                            hoveredCategory?.name === titleCase(category.name)
                              ? 'donut-chart-segment-active'
                              : ''
                          }`}
                          cx="80"
                          cy="80"
                          r="58"
                          fill="none"
                          stroke={CATEGORY_COLORS[index]}
                          strokeWidth={
                            hoveredCategory?.name === titleCase(category.name) ? 29 : 22
                          }
                          strokeDasharray={`${segmentLength} ${circumference - segmentLength}`}
                          strokeDashoffset={-offset}
                          tabIndex="0"
                          role="button"
                          aria-label={`${titleCase(category.name)}: ${formatCurrency(category.amount)}, ${categoryTotal ? ((category.amount / categoryTotal) * 100).toFixed(1) : 0}%`}
                          onMouseEnter={() => showCategory(category, index)}
                          onMouseLeave={() => setHoveredCategory(null)}
                          onFocus={() => showCategory(category, index)}
                          onBlur={() => setHoveredCategory(null)}
                        />
                      )
                    })}
                  </g>
                </svg>
                <div className="donut-chart-center" aria-live="polite">
                  <span>{hoveredCategory?.name ?? 'Total spend'}</span>
                  <strong>{hoveredCategory?.amount ?? formatCurrency(categoryTotal)}</strong>
                  {hoveredCategory && <small>{hoveredCategory.percentage} of spend</small>}
                </div>
              </div>
              <div className="donut-legend">
                {categories.slice(0, 5).map((category, index) => (
                  <div
                    className="donut-legend-item"
                    key={category.name}
                    onMouseEnter={() => showCategory(category, index)}
                    onMouseLeave={() => setHoveredCategory(null)}
                  >
                    <span
                      className="donut-legend-dot"
                      style={{ backgroundColor: CATEGORY_COLORS[index] }}
                    />
                    <span className="donut-legend-name">{titleCase(category.name)}</span>
                    <span className="donut-legend-share">
                      {categoryTotal > 0
                        ? `${Math.round((category.amount / categoryTotal) * 100)}%`
                        : '0%'}
                    </span>
                  </div>
                ))}
              </div>
              {hoveredCategory && (
                <div className="chart-hover-tooltip" role="status">
                  <span style={{ backgroundColor: hoveredCategory.color }} />
                  <strong>{hoveredCategory.name}</strong>
                  <b>{hoveredCategory.amount}</b>
                  <small>{hoveredCategory.percentage}</small>
                </div>
              )}
            </div>
          ) : (
            <div className="empty-chart">
              Category insights will appear when you have transactions.
            </div>
          )}
        </article>

        <article className="surface chart-card bar-card">
          <div className="chart-card-heading">
            <div>
              <h2 className="category-card-title">Category breakdown</h2>
              <p className="category-card-subtitle">Where your money goes</p>
            </div>
          </div>
          {loading ? (
            <div className="category-list" aria-label="Loading category totals">
              {[1, 2, 3, 4].map((item) => (
                <div className="skeleton-category" key={item}>
                  <span className="skeleton skeleton-category-name" />
                  <span className="skeleton skeleton-category-value" />
                  <span className="skeleton skeleton-category-bar" />
                </div>
              ))}
            </div>
          ) : categories.length ? (
            <div className="category-list">
              {categories.map((category, index) => {
                const share =
                  Number.isFinite(category.percentage) && category.percentage >= 0
                    ? category.percentage
                    : categoryTotal > 0
                      ? (category.amount / categoryTotal) * 100
                      : 0
                return (
                  <div
                    className={`category-item ${
                      hoveredCategory?.name === titleCase(category.name)
                        ? 'category-item-active'
                        : ''
                    }`}
                    key={category.name}
                    tabIndex="0"
                    onMouseEnter={() => showCategory(category, index)}
                    onMouseLeave={() => setHoveredCategory(null)}
                    onFocus={() => showCategory(category, index)}
                    onBlur={() => setHoveredCategory(null)}
                  >
                    <div className="category-item-top">
                      <span className="category-name">{titleCase(category.name)}</span>
                      <span className="category-total">
                        {formatCurrency(category.amount)}
                      </span>
                    </div>
                    <div
                      className="progress-track"
                      role="progressbar"
                      aria-label={`${category.name} spending`}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.min(share, 100)}
                    >
                      <div
                        className="progress-fill"
                        style={{
                          width: `${Math.min(Math.max(share, 0), 100)}%`,
                          backgroundColor: CATEGORY_COLORS[index],
                        }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>
          ) : (
            <div className="empty-chart">
              Category totals will appear as you add expenses.
            </div>
          )}
          {hoveredCategory && !loading && categories.length > 0 && (
            <div className="chart-hover-tooltip bar-hover-tooltip" role="status">
              <span style={{ backgroundColor: hoveredCategory.color }} />
              <strong>{hoveredCategory.name}</strong>
              <b>{hoveredCategory.amount}</b>
              <small>{hoveredCategory.percentage}</small>
            </div>
          )}
        </article>
      </section>
    </>
  )
}
