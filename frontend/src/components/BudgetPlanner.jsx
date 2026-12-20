import { useState } from 'react'
import {
  Film,
  HeartPulse,
  Plane,
  Receipt,
  Shapes,
  ShoppingBag,
  Sparkles,
  Utensils,
} from 'lucide-react'

const STORAGE_KEY = 'finagent-monthly-budgets'
const CATEGORIES = [
  { id: 'FOOD', label: 'Food & dining', icon: Utensils },
  { id: 'TRAVEL', label: 'Travel', icon: Plane },
  { id: 'SHOPPING', label: 'Shopping', icon: ShoppingBag },
  { id: 'BILLS', label: 'Bills & utilities', icon: Receipt },
  { id: 'ENTERTAINMENT', label: 'Entertainment', icon: Film },
  { id: 'HEALTH', label: 'Health', icon: HeartPulse },
  { id: 'OTHER', label: 'Other', icon: Shapes },
]

function readStoredBudgets() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return { budgets: {}, error: '' }
    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return { budgets: {}, error: 'Your saved budget settings could not be read.' }
    }
    return { budgets: parsed, error: '' }
  } catch {
    return { budgets: {}, error: 'Your saved budget settings could not be read.' }
  }
}

function formatCurrency(value) {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Number(value) || 0)
}

function getCurrentMonthKey() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

function getProgressState(spent, budget) {
  if (!budget) return { label: 'Set a monthly limit', tone: 'unset' }
  const ratio = spent / budget
  if (ratio >= 1) return { label: 'Over budget', tone: 'over' }
  if (ratio >= 0.75) return { label: 'Near your limit', tone: 'near' }
  return { label: 'On track', tone: 'track' }
}

export function BudgetPlanner({ expenses, loading }) {
  const [stored] = useState(readStoredBudgets)
  const [budgets, setBudgets] = useState(stored.budgets)
  const [saveMessage, setSaveMessage] = useState(stored.error)
  const monthKey = getCurrentMonthKey()
  const currentMonthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  function amountForCategory(category) {
    return expenses.reduce((total, expense) => {
      const date = String(expense.date ?? expense.expenseDate ?? '')
      const sameMonth = date.startsWith(monthKey)
      const sameCategory =
        String(expense.category ?? 'OTHER').toUpperCase() === category
      return sameMonth && sameCategory ? total + Number(expense.amount || 0) : total
    }, 0)
  }

  function updateBudget(category, value) {
    const next = { ...budgets }
    if (value === '') {
      delete next[category]
    } else {
      const amount = Number(value)
      if (!Number.isFinite(amount) || amount < 0) return
      next[category] = amount
    }
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
      setBudgets(next)
      setSaveMessage('')
    } catch {
      setSaveMessage('This budget could not be saved. Check your browser storage settings.')
    }
  }

  const budgetTotal = CATEGORIES.reduce(
    (total, category) => total + (Number(budgets[category.id]) || 0),
    0,
  )
  const spentTotal = expenses.reduce((total, expense) => {
    const date = String(expense.date ?? expense.expenseDate ?? '')
    return date.startsWith(monthKey) ? total + Number(expense.amount || 0) : total
  }, 0)

  return (
    <div className="budget-page">
      <div className="page-intro-row">
        <div>
          <p className="welcome-kicker">Make room for what matters</p>
          <h2 className="welcome-title">Smart budgets</h2>
          <p className="welcome-subtitle">
            Set a monthly spending plan and keep your goals in sight.
          </p>
        </div>
        <span className="period-label">{currentMonthLabel}</span>
      </div>

      <section className="surface budget-overview-card">
        <div className="budget-overview-icon" aria-hidden="true">
          <Sparkles />
        </div>
        <div className="budget-overview-copy">
          <p className="budget-overview-title">Your monthly plan</p>
          <p className="budget-overview-subtitle">
            Budgets are saved on this device. Spending updates from your transactions.
          </p>
        </div>
        <div className="budget-overview-stat">
          <span>Total planned</span>
          <strong>{formatCurrency(budgetTotal)}</strong>
        </div>
        <div className="budget-overview-stat">
          <span>Spent this month</span>
          <strong>{loading ? 'Updating…' : formatCurrency(spentTotal)}</strong>
        </div>
      </section>

      {saveMessage && (
        <p className="budget-save-message" role="status">
          {saveMessage}
        </p>
      )}

      <div className="budget-grid">
        {CATEGORIES.map(({ id, label, icon: Icon }) => {
          const budget = Number(budgets[id]) || 0
          const spent = loading ? null : amountForCategory(id)
          const ratio = budget > 0 ? spent / budget : 0
          const state = getProgressState(spent ?? 0, budget)
          return (
            <article className="surface budget-card" key={id}>
              <div className="budget-card-heading">
                <span className="budget-category-icon" aria-hidden="true">
                  <Icon />
                </span>
                <div className="budget-category-copy">
                  <h3>{label}</h3>
                  <span>{id.charAt(0) + id.slice(1).toLowerCase()}</span>
                </div>
                <span className={`budget-status budget-status-${state.tone}`}>
                  <span />
                  {state.label}
                </span>
              </div>

              <div className="budget-progress-labels">
                <span>{loading ? 'Updating…' : `Spent ${formatCurrency(spent)}`}</span>
                <span>{loading ? '—' : budget > 0 ? `${Math.round(ratio * 100)}%` : '—'}</span>
              </div>
              <div
                className={`budget-progress-track budget-progress-${state.tone}`}
                role="progressbar"
                aria-label={`${label} monthly budget`}
                aria-valuemin={0}
                aria-valuemax={budget || 100}
                aria-valuenow={budget && spent !== null ? Math.min(spent, budget) : 0}
              >
                <div
                  className="budget-progress-fill"
                  style={{ width: `${loading ? 0 : Math.min(ratio * 100, 100)}%` }}
                />
              </div>

              <label className="budget-limit-field">
                <span>Monthly limit</span>
                <span className="budget-input-wrap">
                  <span>₹</span>
                  <input
                    type="number"
                    min="0"
                    step="100"
                    inputMode="decimal"
                    value={budgets[id] ?? ''}
                    onChange={(event) => updateBudget(id, event.target.value)}
                    placeholder="Set amount"
                    aria-label={`${label} monthly spending limit`}
                  />
                </span>
              </label>
            </article>
          )
        })}
      </div>
    </div>
  )
}
