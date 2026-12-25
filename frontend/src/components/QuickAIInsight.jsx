import { ArrowUpRight, Lightbulb } from 'lucide-react'

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(Number(value) || 0)
}

export function QuickAIInsight({ onOpenAdvisor, transactionCount = 0, spending = 0 }) {
  const count = Number(transactionCount) || 0
  const average = count > 0 ? Number(spending) / count : 0
  return (
    <section className="surface quick-insight-card financial-summary-card" aria-labelledby="quick-insight-title">
      <div className="quick-insight-top">
        <span className="quick-insight-icon" aria-hidden="true">
          <Lightbulb />
        </span>
        <span className="quick-insight-label">Financial summary</span>
      </div>
      <h2 className="quick-insight-title" id="quick-insight-title">
        Executive overview
      </h2>
      <div className="financial-summary-metrics">
        <div>
          <span>Transactions</span>
          <strong>{count.toLocaleString('en-IN')}</strong>
        </div>
        <div>
          <span>Average spend</span>
          <strong className="tabular-amount">{formatCurrency(average)}</strong>
        </div>
      </div>
      <div className="quick-insight-actions">
        <button className="primary-button" type="button" onClick={onOpenAdvisor}>
          Open financial insights <ArrowUpRight aria-hidden="true" />
        </button>
      </div>
    </section>
  )
}
