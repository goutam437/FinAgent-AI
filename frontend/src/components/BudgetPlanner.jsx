import { useState } from 'react'
import {
  AlertCircle,
  Film,
  HeartPulse,
  Plane,
  Receipt,
  Shapes,
  ShoppingBag,
  FileText,
  WandSparkles,
  Utensils,
} from 'lucide-react'
import { analyzeFinances } from '../services/api'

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
const DEFAULT_BUDGETS = {
  FOOD: 12000,
  TRAVEL: 6000,
  SHOPPING: 8000,
  BILLS: 15000,
  ENTERTAINMENT: 5000,
  HEALTH: 5000,
  OTHER: 5000,
}
const BUDGET_ADVISORY_QUERY =
  'Give me a category-wise monthly budget plan and saving recommendations based on my spending.'

function readStoredBudgets() {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY)
    if (!saved) return { budgets: { ...DEFAULT_BUDGETS }, error: '' }
    const parsed = JSON.parse(saved)
    if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
      return {
        budgets: { ...DEFAULT_BUDGETS },
        error: 'Your saved budget settings could not be read. Defaults were restored.',
      }
    }
    const merged = { ...DEFAULT_BUDGETS }
    CATEGORIES.forEach(({ id }) => {
      const amount = Number(parsed[id])
      if (Number.isFinite(amount) && amount >= 0) merged[id] = amount
    })
    return { budgets: merged, error: '' }
  } catch {
    return {
      budgets: { ...DEFAULT_BUDGETS },
      error: 'Your saved budget settings could not be read. Defaults were restored.',
    }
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
  if (!budget) return { label: 'Limit not set', tone: 'unset', percentage: 0 }
  const ratio = spent / budget
  const percentage = ratio * 100
  if (ratio >= 1) return { label: 'Over budget', tone: 'over', percentage }
  if (ratio >= 0.75) return { label: 'Near limit', tone: 'near', percentage }
  return { label: 'On track', tone: 'track', percentage }
}

function normalizeAdvisory(result) {
  if (typeof result === 'string') return result
  const report =
    result?.finalAnswer ??
    result?.finalAdvice ??
    result?.advice ??
    result?.recommendation ??
    result?.response ??
    result?.analysis ??
    result?.result ??
    result?.message
  if (typeof report === 'string') return report
  if (report) return JSON.stringify(report, null, 2)
  return 'No budget recommendation was returned. Please try again.'
}

export function BudgetPlanner({ expenses, loading, onRequireAuth }) {
  const [stored] = useState(readStoredBudgets)
  const [budgets, setBudgets] = useState(stored.budgets)
  const [saveMessage, setSaveMessage] = useState(stored.error)
  const [advisory, setAdvisory] = useState('')
  const [advisoryError, setAdvisoryError] = useState('')
  const [generating, setGenerating] = useState(false)
  const monthKey = getCurrentMonthKey()
  const currentMonthLabel = new Intl.DateTimeFormat('en-US', {
    month: 'long',
    year: 'numeric',
  }).format(new Date())

  function amountForCategory(category) {
    const expenseList = Array.isArray(expenses) ? expenses : []
    return expenseList.reduce((total, expense) => {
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

  async function generateBudgetPlan() {
    if (onRequireAuth && !onRequireAuth()) return
    setGenerating(true)
    setAdvisoryError('')
    try {
      const result = await analyzeFinances(BUDGET_ADVISORY_QUERY)
      setAdvisory(normalizeAdvisory(result))
    } catch (error) {
      setAdvisoryError(
        error?.message ||
          'The budget plan could not be generated. Please try again in a moment.',
      )
    } finally {
      setGenerating(false)
    }
  }

  const budgetTotal = CATEGORIES.reduce(
    (total, category) => total + (Number(budgets[category.id]) || 0),
    0,
  )
  const safeExpenses = Array.isArray(expenses) ? expenses : []
  const spentTotal = safeExpenses.reduce((total, expense) => {
    const date = String(expense.date ?? expense.expenseDate ?? '')
    return date.startsWith(monthKey) ? total + Number(expense.amount || 0) : total
  }, 0)
  const remainingAllowance = budgetTotal - spentTotal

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

      <section className="budget-summary-strip" aria-label="Monthly budget summary">
        <article className="surface budget-summary-card">
          <span className="budget-summary-label">Total monthly budget</span>
          <strong className="budget-summary-value">{formatCurrency(budgetTotal)}</strong>
          <p>Configured category limits</p>
        </article>
        <article className="surface budget-summary-card">
          <span className="budget-summary-label">Spent this month</span>
          <strong className="budget-summary-value">
            {loading ? 'Updating…' : formatCurrency(spentTotal)}
          </strong>
          <p>{currentMonthLabel}</p>
        </article>
        <article
          className={`surface budget-summary-card ${
            remainingAllowance >= 0 ? 'budget-summary-positive' : 'budget-summary-negative'
          }`}
        >
          <span className="budget-summary-label">Remaining safe allowance</span>
          <strong className="budget-summary-value">
            {loading ? 'Updating…' : formatCurrency(remainingAllowance)}
          </strong>
          <p>{remainingAllowance >= 0 ? 'Available to spend' : 'Over the configured budget'}</p>
        </article>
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
          const percentage = state.percentage
          return (
            <article className="surface budget-card" key={id}>
              <div className="budget-card-heading">
                <span className="budget-category-icon" aria-hidden="true">
                  <Icon />
                </span>
                <div className="budget-category-copy">
                  <h3>{label}</h3>
                  <span>{id.charAt(0) + id.slice(1).toLowerCase()} category</span>
                </div>
                <span className={`budget-status budget-status-${state.tone}`}>
                  <span />
                  {state.label}
                </span>
              </div>

              <div className="budget-progress-labels">
                <span>
                  {loading
                    ? 'Updating…'
                    : `${formatCurrency(spent)} / ${formatCurrency(budget)}`}
                </span>
                <span className="budget-percentage">
                  {loading ? '—' : budget > 0 ? `${percentage.toFixed(1)}%` : '0.0%'}
                </span>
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

      <section className="surface budget-advisory-card" aria-labelledby="budget-advisory-title">
        <div className="budget-advisory-heading">
          <span className="budget-advisory-icon" aria-hidden="true">
            <FileText />
          </span>
          <div>
            <p className="budget-advisory-kicker">Executive budget report</p>
            <h3 id="budget-advisory-title">AI Budget Advisory</h3>
          </div>
        </div>

        <button
          className="primary-button budget-advisory-button"
          type="button"
          onClick={generateBudgetPlan}
          disabled={generating}
        >
          {generating ? (
            <span className="spinner" />
          ) : (
            <WandSparkles aria-hidden="true" />
          )}
          {generating ? 'Generating plan…' : 'Generate AI Budget Plan'}
        </button>

        {advisoryError && (
          <p className="budget-advisory-error" role="alert">
            <AlertCircle aria-hidden="true" />
            {advisoryError}
          </p>
        )}
        {advisory && (
          <div className="budget-advisory-report" aria-live="polite">
            <p>{advisory}</p>
          </div>
        )}
        {!advisory && !advisoryError && (
          <p className="budget-advisory-empty">
            Generate a category-wise plan based on your current spending and configured limits.
          </p>
        )}
      </section>
    </div>
  )
}
