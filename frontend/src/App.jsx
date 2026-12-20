import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Download,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react'
import './App.css'
import { AdvisorPanel } from './components/AdvisorPanel'
import { BudgetPlanner } from './components/BudgetPlanner'
import {
  CsvUploadCard,
  ExpenseForm,
  ExpensesTable,
} from './components/ExpensePanel'
import { QuickAIInsight } from './components/QuickAIInsight'
import { Sidebar } from './components/Sidebar'
import { SummaryBar } from './components/SummaryBar'
import { ToastStack } from './components/ToastStack'
import { getExpenses, getSummary } from './services/api'

const TAB_TITLES = {
  overview: 'Dashboard',
  expenses: 'Transactions',
  budgets: 'Smart Budgets',
  advisor: 'AI Financial Advisor',
  import: 'Bank Statement Import',
}

const CATEGORIES = [
  'ALL',
  'FOOD',
  'TRAVEL',
  'SHOPPING',
  'BILLS',
  'ENTERTAINMENT',
  'HEALTH',
  'OTHER',
]

function getErrorMessage(error) {
  const message =
    error?.response?.data?.message ?? error?.response?.data?.error ?? ''
  if (
    typeof message === 'string' &&
    message.length < 180 &&
    !/(localhost|https?:\/\/|exception|stack trace|internal server error|econnrefused|axios)/i.test(
      message,
    )
  ) {
    return message
  }
  return 'We couldn’t complete that right now. Please try again in a moment.'
}

function normalizeExpenses(result) {
  if (Array.isArray(result)) return result
  if (Array.isArray(result?.content)) return result.content
  if (Array.isArray(result?.expenses)) return result.expenses
  if (Array.isArray(result?.data)) return result.data
  return []
}

function getCategoryName(expense) {
  return String(expense.category ?? 'OTHER').toLowerCase()
}

function csvCell(value) {
  const original = String(value ?? '')
  const protectedValue = /^[\s]*[=+\-@]/.test(original) ? `'${original}` : original
  return `"${protectedValue.replaceAll('"', '""')}"`
}

function exportExpenses(expenses) {
  const headings = ['date', 'title', 'amount', 'category', 'description']
  const rows = expenses.map((expense) => [
    expense.date ?? expense.expenseDate ?? '',
    expense.title ?? expense.name ?? '',
    expense.amount ?? '',
    expense.category ?? 'OTHER',
    expense.description ?? '',
  ])
  const csv = [headings, ...rows].map((row) => row.map(csvCell).join(',')).join('\r\n')
  const blob = new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `finagent-transactions-${new Date().toISOString().slice(0, 10)}.csv`
  link.click()
  URL.revokeObjectURL(url)
}

function App() {
  const [expenses, setExpenses] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)
  const [dashboardError, setDashboardError] = useState(false)
  const [toasts, setToasts] = useState([])
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [theme, setTheme] = useState(
    () => window.localStorage.getItem('finagent-theme') ?? 'dark',
  )

  const showToast = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((current) => [...current.slice(-2), { id, message, tone }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const refreshDashboard = useCallback(async () => {
    const [expensesResult, summaryResult] = await Promise.allSettled([
      getExpenses(),
      getSummary(),
    ])
    let hasFailures = false

    if (expensesResult.status === 'fulfilled') {
      setExpenses(normalizeExpenses(expensesResult.value))
    } else {
      hasFailures = true
    }

    if (summaryResult.status === 'fulfilled') {
      setSummary(summaryResult.value)
    } else {
      hasFailures = true
    }

    setDashboardError(hasFailures)
    setLoading(false)
  }, [])

  useEffect(() => {
    void Promise.resolve().then(refreshDashboard)
  }, [refreshDashboard])

  useEffect(() => {
    window.localStorage.setItem('finagent-theme', theme)
    document.documentElement.dataset.theme = theme
    document
      .querySelector('meta[name="theme-color"]')
      ?.setAttribute('content', theme === 'dark' ? '#0b1120' : '#f5f7fb')
  }, [theme])

  useEffect(() => {
    if (!addModalOpen) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') setAddModalOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [addModalOpen])

  const setActionErrorMessage = useCallback((message) => {
    if (message) showToast(getErrorMessage({ message }), 'error')
  }, [showToast])

  const setNoticeMessage = useCallback((message) => {
    if (message) showToast(message)
  }, [showToast])

  const filteredExpenses = useMemo(() => {
    const normalizedSearch = search.trim().toLowerCase()
    return expenses.filter((expense) => {
      const matchesSearch =
        !normalizedSearch ||
        [expense.title, expense.name, expense.description]
          .filter(Boolean)
          .some((value) => String(value).toLowerCase().includes(normalizedSearch))
      const matchesCategory =
        categoryFilter === 'ALL' ||
        getCategoryName(expense) === categoryFilter.toLowerCase()
      return matchesSearch && matchesCategory
    })
  }, [expenses, search, categoryFilter])

  const dateBadge = new Intl.DateTimeFormat('en-IN', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date())

  function navigateTo(tab) {
    setActiveTab(tab)
    setMobileSidebarOpen(false)
  }

  function openAddExpense() {
    setActiveTab('expenses')
    setMobileSidebarOpen(false)
    setAddModalOpen(true)
  }

  function closeAddExpense(message) {
    setAddModalOpen(false)
    if (message) setNoticeMessage(message)
  }

  return (
    <div
      className={`app-shell ${sidebarCollapsed ? 'app-shell-collapsed' : ''}`}
      data-active-tab={activeTab}
      data-theme={theme}
    >
      <Sidebar
        activeTab={activeTab}
        onNavigate={navigateTo}
        collapsed={sidebarCollapsed}
        onToggleCollapse={() => setSidebarCollapsed((current) => !current)}
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
      />

      <div className="shell-main">
        <header className="topbar">
          <div className="topbar-leading">
            <button
              className="mobile-menu-button"
              type="button"
              onClick={() => setMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
            >
              <Menu />
            </button>
            <div className="topbar-page-title">
              <span className="topbar-breadcrumb">FinAgent AI</span>
              <h1>{TAB_TITLES[activeTab]}</h1>
            </div>
          </div>
          <div className="topbar-meta">
            <span className="header-date-badge">
              <CalendarDays aria-hidden="true" />
              {dateBadge}
            </span>
            <button
              className="theme-toggle"
              type="button"
              onClick={() => setTheme((current) => (current === 'dark' ? 'light' : 'dark'))}
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            >
              {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
            </button>
            <button
              className="primary-button header-add-button"
              type="button"
              onClick={openAddExpense}
            >
              <Plus aria-hidden="true" />
              <span>Add expense</span>
            </button>
          </div>
        </header>

        <main className="dashboard">
          {dashboardError && (
            <div className="alert-banner" role="alert">
              <AlertCircle size={15} aria-hidden="true" />
              <div>
                <strong>Some of your latest activity couldn’t be loaded.</strong>{' '}
                Please try again in a moment.
              </div>
            </div>
          )}
          <section className="page-section" hidden={activeTab !== 'overview'}>
            <div className="welcome-row">
              <div>
                <p className="welcome-kicker">Your money, in focus</p>
                <h2 className="welcome-title">Financial overview</h2>
                <p className="welcome-subtitle">
                  A clearer picture of your spending, savings, and what comes next.
                </p>
              </div>
              <div className="period-label">
                <CalendarDays size={14} aria-hidden="true" />
                All-time overview
              </div>
            </div>

            <SummaryBar
              summary={summary}
              expenses={expenses}
              transactionCount={expenses.length}
              loading={loading}
            />

            <div className="overview-lower-grid">
              <ExpensesTable
                expenses={expenses}
                loading={loading}
                onRefresh={refreshDashboard}
                onError={setActionErrorMessage}
                maxRows={5}
                showActions={false}
                title="Recent transactions"
                onNotice={setNoticeMessage}
                action={
                  <button
                    className="table-action-link"
                    type="button"
                    onClick={() => navigateTo('expenses')}
                  >
                    View all
                  </button>
                }
              />
              <QuickAIInsight
                onOpenAdvisor={() => navigateTo('advisor')}
                onError={setActionErrorMessage}
              />
            </div>
          </section>

          <section className="page-section" hidden={activeTab !== 'expenses'}>
            <div className="page-intro-row">
              <div>
                <p className="welcome-kicker">Everyday spending, organized</p>
                <h2 className="welcome-title">Your transactions</h2>
                <p className="welcome-subtitle">
                  Find a purchase, review a category, or add something new.
                </p>
              </div>
              <span className="page-count-pill">
                {expenses.length} {expenses.length === 1 ? 'transaction' : 'transactions'}
              </span>
            </div>
            <section className="surface panel expense-management-panel">
              <div className="expense-toolbar">
                <div className="expense-toolbar-heading">
                  <h2 className="panel-title">All transactions</h2>
                  <p className="panel-description">
                    Search and filter your recorded expenses.
                  </p>
                </div>
                <div className="expense-toolbar-actions">
                  <label className="search-control">
                    <Search aria-hidden="true" />
                    <span className="visually-hidden">Search expenses</span>
                    <input
                      value={search}
                      onChange={(event) => setSearch(event.target.value)}
                      placeholder="Search transactions"
                      type="search"
                    />
                  </label>
                  <button
                    className="secondary-button export-button"
                    type="button"
                    onClick={() => exportExpenses(filteredExpenses)}
                    disabled={!filteredExpenses.length}
                  >
                    <Download aria-hidden="true" />
                    Export CSV
                  </button>
                </div>
              </div>
              <div className="category-pills" aria-label="Filter by category">
                {CATEGORIES.map((category) => (
                  <button
                    className={`category-filter-pill ${
                      categoryFilter === category ? 'category-filter-pill-active' : ''
                    }`}
                    key={category}
                    type="button"
                    onClick={() => setCategoryFilter(category)}
                    aria-pressed={categoryFilter === category}
                  >
                    {category === 'ALL'
                      ? 'All'
                      : category.charAt(0) + category.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>
              <div className="transaction-table-heading">
                <span>Showing {filteredExpenses.length} transactions</span>
                <button className="add-transaction-link" type="button" onClick={openAddExpense}>
                  <Plus aria-hidden="true" /> Add transaction
                </button>
              </div>
              <ExpensesTable
                expenses={filteredExpenses}
                loading={loading}
                onRefresh={refreshDashboard}
                onError={setActionErrorMessage}
                title="Transaction list"
                onNotice={setNoticeMessage}
                showHeading={false}
                emptyTitle={
                  search || categoryFilter !== 'ALL'
                    ? 'No matching transactions'
                    : 'No transactions yet'
                }
                emptyCopy={
                  search || categoryFilter !== 'ALL'
                    ? 'Try another search or choose a different category.'
                    : 'Add an expense or import a statement to get started.'
                }
              />
            </section>
          </section>

          <section className="page-section" hidden={activeTab !== 'budgets'}>
            <BudgetPlanner expenses={expenses} loading={loading} />
          </section>

          <section className="page-section" hidden={activeTab !== 'advisor'}>
            <div className="page-intro-row advisor-page-intro">
              <div>
                <p className="welcome-kicker">Intelligence for your everyday money</p>
                <h2 className="welcome-title">Your financial co-pilot</h2>
                <p className="welcome-subtitle">
                  Ask a question and get a thoughtful plan shaped around your spending.
                </p>
              </div>
              <span className="advisor-workspace-badge">
                <span className="connection-dot" />
                Here when you need it
              </span>
            </div>
            <AdvisorPanel onError={setActionErrorMessage} />
          </section>

          <section className="page-section" hidden={activeTab !== 'import'}>
            <div className="page-intro-row">
              <div>
                <p className="welcome-kicker">Bring everything into one place</p>
                <h2 className="welcome-title">Import a bank statement</h2>
                <p className="welcome-subtitle">
                  Add a CSV statement and we’ll bring those transactions into your overview.
                </p>
              </div>
            </div>
            <div className="import-page-grid">
              <CsvUploadCard
                onRefresh={refreshDashboard}
                onError={setActionErrorMessage}
                onNotice={setNoticeMessage}
              />
              <section className="surface csv-guide-card">
                <span className="csv-guide-icon" aria-hidden="true">
                  <CalendarDays />
                </span>
                <p className="csv-guide-kicker">A quick format guide</p>
                <h3>Simple to prepare, easy to import.</h3>
                <p className="csv-guide-copy">
                  Use one transaction per row. The first row should contain these column names:
                </p>
                <code className="csv-guide-code">
                  date,title,amount,category,description
                </code>
                <div className="csv-example">
                  <span>Example row</span>
                  <code>2026-12-17,Coffee,250,FOOD,Weekend cafe</code>
                </div>
                <p className="csv-guide-footnote">
                  Imported transactions will appear in your personal finance view after the
                  statement is processed.
                </p>
              </section>
            </div>
          </section>

          <div
            className="modal-backdrop"
            hidden={!addModalOpen}
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) closeAddExpense('')
            }}
          >
            <section
              className="add-expense-modal"
              role="dialog"
              aria-modal="true"
              aria-labelledby="add-expense-modal-title"
            >
              <div className="modal-heading">
                <div>
                  <p className="welcome-kicker">A little detail goes a long way</p>
                  <h2 id="add-expense-modal-title">Add an expense</h2>
                </div>
                <button
                  className="modal-close-button"
                  type="button"
                  onClick={() => closeAddExpense('')}
                  aria-label="Close add expense dialog"
                >
                  <X />
                </button>
              </div>
              <ExpenseForm
                onRefresh={refreshDashboard}
                onError={setActionErrorMessage}
                onNotice={closeAddExpense}
              />
            </section>
          </div>
        </main>
      </div>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default App
