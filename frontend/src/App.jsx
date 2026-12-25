import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  AlertCircle,
  CalendarDays,
  Download,
  LogOut,
  Menu,
  Moon,
  Plus,
  Search,
  Sun,
  X,
} from 'lucide-react'
import './App.css'
import { AuthScreen } from './components/AuthScreen'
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
import {
  AUTH_REQUIRED_EVENT,
  clearAuthStorage,
  getExpenses,
  getStoredAuthUser,
  getSummary,
  saveAuthSession,
} from './services/api'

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

const GUEST_ACTION_MESSAGE =
  'Please sign in to save expenses and use AI insights.'

const PREVIEW_EXPENSE_TEMPLATES = [
  { title: 'Weekly groceries', amount: 6280, category: 'FOOD', daysAgo: 1 },
  { title: 'Electricity and utilities', amount: 3900, category: 'BILLS', daysAgo: 4 },
  { title: 'Metro and auto rides', amount: 1850, category: 'TRAVEL', daysAgo: 3 },
  { title: 'Home essentials', amount: 2750, category: 'SHOPPING', daysAgo: 6 },
  { title: 'Weekend cafe', amount: 1280, category: 'FOOD', daysAgo: 8 },
  { title: 'Monthly internet', amount: 1199, category: 'BILLS', daysAgo: 10 },
  { title: 'Pharmacy', amount: 840, category: 'HEALTH', daysAgo: 12 },
  { title: 'Streaming subscription', amount: 649, category: 'ENTERTAINMENT', daysAgo: 15 },
  { title: 'Cab to the airport', amount: 2350, category: 'TRAVEL', daysAgo: 19 },
  { title: 'Household supplies', amount: 1890, category: 'SHOPPING', daysAgo: 21 },
]

function createPreviewData() {
  const expenses = PREVIEW_EXPENSE_TEMPLATES.map((expense, index) => {
    const date = new Date()
    date.setDate(date.getDate() - expense.daysAgo)
    return {
      ...expense,
      id: `preview-${index + 1}`,
      date: `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`,
      description: 'Sample transaction for dashboard preview',
    }
  })
  const totalSpending = expenses.reduce((total, expense) => total + expense.amount, 0)
  return { expenses, summary: { totalSpending } }
}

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
  const [authUser, setAuthUser] = useState(getStoredAuthUser)
  const [previewData] = useState(createPreviewData)
  const [expenses, setExpenses] = useState(() =>
    authUser ? [] : previewData.expenses,
  )
  const [summary, setSummary] = useState(() =>
    authUser ? null : previewData.summary,
  )
  const [loading, setLoading] = useState(Boolean(authUser))
  const [dashboardError, setDashboardError] = useState(false)
  const [toasts, setToasts] = useState([])
  const [activeTab, setActiveTab] = useState('overview')
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false)
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false)
  const [search, setSearch] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('ALL')
  const [addModalOpen, setAddModalOpen] = useState(false)
  const [editingExpense, setEditingExpense] = useState(null)
  const [authModalOpen, setAuthModalOpen] = useState(false)
  const [authModalMessage, setAuthModalMessage] = useState('')
  const [authModalMode, setAuthModalMode] = useState('login')
  const [theme, setTheme] = useState(
    () => {
      const savedTheme = window.localStorage.getItem('theme')
      const initialTheme = savedTheme === 'dark' ? 'dark' : 'light'
      document.documentElement.classList.toggle('dark', initialTheme === 'dark')
      document.documentElement.dataset.theme = initialTheme
      return initialTheme
    },
  )

  const showToast = useCallback((message, tone = 'success') => {
    const id = `${Date.now()}-${Math.random()}`
    setToasts((current) => [...current.slice(-2), { id, message, tone }])
  }, [])

  const dismissToast = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id))
  }, [])

  const handleAuthRequired = useCallback(() => {
    if (!authUser) return
    clearAuthStorage()
    setAuthUser(null)
    setActiveTab('overview')
    setMobileSidebarOpen(false)
    setAddModalOpen(false)
    setEditingExpense(null)
    setExpenses(previewData.expenses)
    setSummary(previewData.summary)
    setDashboardError(false)
    setLoading(false)
    setAuthModalMessage('Your session expired. Please sign in again.')
    setAuthModalOpen(true)
  }, [authUser, previewData])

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
    window.addEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired)
    return () => window.removeEventListener(AUTH_REQUIRED_EVENT, handleAuthRequired)
  }, [handleAuthRequired])

  useEffect(() => {
    if (!authUser) return undefined
    void Promise.resolve().then(refreshDashboard)
    return undefined
  }, [authUser, refreshDashboard])

  useEffect(() => {
    window.localStorage.setItem('theme', theme)
    document.documentElement.dataset.theme = theme
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  useEffect(() => {
    if (!addModalOpen) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') setAddModalOpen(false)
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [addModalOpen])

  useEffect(() => {
    if (!authModalOpen) return undefined
    function closeOnEscape(event) {
      if (event.key === 'Escape') {
        setAuthModalOpen(false)
        setAuthModalMessage('')
      }
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [authModalOpen])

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
    if (!requireAuth()) return
    setActiveTab('expenses')
    setMobileSidebarOpen(false)
    setEditingExpense(null)
    setAddModalOpen(true)
  }

  function openEditExpense(expense) {
    if (!requireAuth()) return
    setActiveTab('expenses')
    setMobileSidebarOpen(false)
    setEditingExpense(expense)
    setAddModalOpen(true)
  }

  function closeAddExpense(message) {
    setAddModalOpen(false)
    setEditingExpense(null)
    if (message) setNoticeMessage(message)
  }

  function openAuthModal(message = '', mode = 'login') {
    setAuthModalMessage(message)
    setAuthModalMode(mode)
    setAuthModalOpen(true)
  }

  function requireAuth() {
    if (authUser) return true
    openAuthModal(GUEST_ACTION_MESSAGE)
    return false
  }

  function closeAuthModal() {
    setAuthModalOpen(false)
    setAuthModalMessage('')
    setAuthModalMode('login')
  }

  function handleAuthenticated(authResponse) {
    const user = saveAuthSession(authResponse)
    setAuthUser(user)
    setAuthModalOpen(false)
    setAuthModalMessage('')
    setAuthModalMode('login')
    setExpenses([])
    setSummary(null)
    setActiveTab('overview')
    setDashboardError(false)
    setLoading(true)
  }

  function handleLogout() {
    clearAuthStorage()
    setAuthUser(null)
    setActiveTab('overview')
    setMobileSidebarOpen(false)
    setAddModalOpen(false)
    setEditingExpense(null)
    setExpenses(previewData.expenses)
    setSummary(previewData.summary)
    setDashboardError(false)
    setLoading(false)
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
        user={authUser}
        onLogout={handleLogout}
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
              aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
              title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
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
            {authUser ? (
              <div className="header-account-controls">
                <span className="header-user-badge">
                  <span className="header-user-avatar" aria-hidden="true">
                    {(authUser.fullName || authUser.email || 'U').trim().charAt(0).toUpperCase()}
                  </span>
                  <span className="header-user-name">
                    {authUser.fullName || authUser.email || 'Account'}
                  </span>
                </span>
                <button
                  className="header-logout-button"
                  type="button"
                  onClick={handleLogout}
                >
                  <LogOut aria-hidden="true" />
                  <span>Log out</span>
                </button>
              </div>
            ) : (
              <div className="header-guest-controls">
                <button
                  className="header-sign-in-button"
                  type="button"
                  onClick={() => openAuthModal()}
                >
                  Sign In
                </button>
                <button
                  className="header-get-started-button"
                  type="button"
                  onClick={() => openAuthModal('', 'register')}
                >
                  Get Started
                </button>
              </div>
            )}
          </div>
        </header>

        <main className="dashboard">
          {!authUser && (
            <div className="preview-mode-banner" role="status">
              <span>
                <strong className="preview-mode-label">Preview Mode</strong> — Sign in to
                save your real data
              </span>
            </div>
          )}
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
                onRequireAuth={requireAuth}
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
                transactionCount={expenses.length}
                spending={
                  summary?.totalSpending ??
                  summary?.totalAmount ??
                  summary?.totalExpenses ??
                  summary?.total ??
                  0
                }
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
                <button className="primary-button add-transaction-button" type="button" onClick={openAddExpense}>
                  <Plus aria-hidden="true" /> Add transaction
                </button>
              </div>
              <ExpensesTable
                expenses={filteredExpenses}
                loading={loading}
                onRefresh={refreshDashboard}
                onError={setActionErrorMessage}
                onRequireAuth={requireAuth}
                onEdit={openEditExpense}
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
            <BudgetPlanner
              expenses={expenses}
              loading={loading}
              onRequireAuth={requireAuth}
            />
          </section>

          <section className="page-section" hidden={activeTab !== 'advisor'}>
            <div className="page-intro-row advisor-page-intro">
              <div>
                <p className="welcome-kicker">Financial insights &amp; advisory</p>
                <h2 className="welcome-title">Personal Financial Advisor</h2>
                <p className="welcome-subtitle">
                  Analyze your spending patterns and get tailored budget guidance.
                </p>
              </div>
              <span className="advisor-workspace-badge">
                <span className="connection-dot" />
                Here when you need it
              </span>
            </div>
            <AdvisorPanel
              onRequireAuth={requireAuth}
              onError={(message) => {
                if (message) showToast(message, 'error')
              }}
            />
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
                onRequireAuth={requireAuth}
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
                  <h2 id="add-expense-modal-title">
                    {editingExpense ? 'Edit expense' : 'Add an expense'}
                  </h2>
                </div>
                <button
                  className="modal-close-button"
                  type="button"
                  onClick={() => closeAddExpense('')}
                  aria-label={editingExpense ? 'Close edit expense dialog' : 'Close add expense dialog'}
                >
                  <X />
                </button>
              </div>
              <ExpenseForm
                key={editingExpense?.id ?? editingExpense?.expenseId ?? 'new-expense'}
                expenseToEdit={editingExpense}
                onRefresh={refreshDashboard}
                onError={setActionErrorMessage}
                onRequireAuth={requireAuth}
                onNotice={closeAddExpense}
              />
            </section>
          </div>
        </main>
      </div>
      {authModalOpen && (
        <div
          className="auth-modal-backdrop"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) closeAuthModal()
          }}
        >
          <section
            className="auth-modal-dialog"
            data-theme={theme}
            role="dialog"
            aria-modal="true"
            aria-label="Sign in to FinAgent AI"
          >
            <button
              className="auth-modal-close-button"
              type="button"
              onClick={closeAuthModal}
              aria-label="Close sign-in dialog"
            >
              <X aria-hidden="true" />
            </button>
            <AuthScreen
              onAuthenticated={handleAuthenticated}
              theme={theme}
              onToggleTheme={(nextTheme) => setTheme(nextTheme)}
              notice={authModalMessage}
              initialMode={authModalMode}
            />
          </section>
        </div>
      )}
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </div>
  )
}

export default App
