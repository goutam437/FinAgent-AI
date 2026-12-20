import { useId, useState } from 'react'
import {
  Film,
  FileUp,
  HeartPulse,
  Plane,
  Plus,
  Receipt,
  ReceiptText,
  Shapes,
  ShoppingBag,
  Trash2,
  Utensils,
  Upload,
  WandSparkles,
} from 'lucide-react'
import { addExpense, deleteExpense, uploadCsv } from '../services/api'

const CATEGORIES = [
  'FOOD',
  'TRAVEL',
  'SHOPPING',
  'BILLS',
  'ENTERTAINMENT',
  'HEALTH',
  'OTHER',
]

const CATEGORY_ICONS = {
  FOOD: Utensils,
  TRAVEL: Plane,
  SHOPPING: ShoppingBag,
  BILLS: Receipt,
  ENTERTAINMENT: Film,
  HEALTH: HeartPulse,
  OTHER: Shapes,
}

const EMPTY_FORM = {
  title: '',
  amount: '',
  category: 'FOOD',
  date: getTodayInputDate(),
  description: '',
}

function getTodayInputDate() {
  const date = new Date()
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
}

function formatCurrency(value) {
  const amount = Number(value)
  if (!Number.isFinite(amount)) return '—'
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 2,
  }).format(amount)
}

function formatDate(value) {
  if (!value) return '—'
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`)
  return Number.isNaN(date.getTime())
    ? String(value)
    : new Intl.DateTimeFormat('en-IN', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(date)
}

function categoryClass(category) {
  const normalized = String(category ?? 'OTHER').toLowerCase()
  return `badge-${CATEGORIES.map((item) => item.toLowerCase()).includes(normalized) ? normalized : 'other'}`
}

function normalizeUploadFeedback(result) {
  if (typeof result === 'string') return result
  const imported =
    result?.importedRows ?? result?.importedCount ?? result?.successCount ?? result?.imported
  const rejected =
    result?.rejectedRows ?? result?.rejectedCount ?? result?.failureCount ?? result?.rejected
  if (imported !== undefined || rejected !== undefined) {
    return `${Number(imported ?? 0)} row${Number(imported ?? 0) === 1 ? '' : 's'} imported · ${Number(rejected ?? 0)} rejected`
  }
  return result?.message ?? 'CSV processed successfully.'
}

export function ExpenseForm({ onRefresh, onError, onNotice }) {
  const [form, setForm] = useState(EMPTY_FORM)
  const [saving, setSaving] = useState(false)

  function updateField(event) {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  async function handleSubmit(event) {
    event.preventDefault()
    setSaving(true)
    onError('')
    onNotice('')
    try {
      await addExpense({
        ...form,
        amount: Number(form.amount),
      })
      setForm({ ...EMPTY_FORM, date: getTodayInputDate() })
      onNotice?.('Expense added')
      await onRefresh()
    } catch (error) {
      onError(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="surface panel" aria-labelledby="add-expense-heading">
      <div className="panel-heading">
        <div className="panel-heading-main">
          <span className="panel-icon" aria-hidden="true">
            <Plus />
          </span>
          <div>
            <h2 className="panel-title" id="add-expense-heading">
              Add an expense
            </h2>
            <p className="panel-description">Keep your spending records up to date.</p>
          </div>
        </div>
      </div>

      <div className="form-helper-row">
        <button
          className="sample-expense-button"
          type="button"
          onClick={() =>
            setForm({
              title: 'Coffee with friends',
              amount: '320',
              category: 'FOOD',
              date: getTodayInputDate(),
              description: 'Coffee and a snack',
            })
          }
        >
          <WandSparkles aria-hidden="true" />
          Auto-fill sample
        </button>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="form-grid">
          <label className="field">
            <span className="field-label">Title</span>
            <input
              className="field-control"
              name="title"
              value={form.title}
              onChange={updateField}
              placeholder="e.g. Weekly groceries"
              maxLength={120}
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Amount (₹)</span>
            <input
              className="field-control"
              name="amount"
              value={form.amount}
              onChange={updateField}
              type="number"
              min="0.01"
              step="0.01"
              placeholder="0.00"
              required
            />
          </label>
          <label className="field">
            <span className="field-label">Category</span>
            <select
              className="field-control"
              name="category"
              value={form.category}
              onChange={updateField}
            >
              {CATEGORIES.map((category) => (
                <option key={category} value={category}>
                  {category.charAt(0) + category.slice(1).toLowerCase()}
                </option>
              ))}
            </select>
          </label>
          <label className="field">
            <span className="field-label">Date</span>
            <input
              className="field-control"
              name="date"
              value={form.date}
              onChange={updateField}
              type="date"
              required
            />
          </label>
          <label className="field field-full">
            <span className="field-label">Description</span>
            <textarea
              className="field-control"
              name="description"
              value={form.description}
              onChange={updateField}
              placeholder="Add a note (optional)"
              maxLength={500}
            />
          </label>
        </div>
        <div className="form-submit-row">
          <button className="primary-button" type="submit" disabled={saving}>
            {saving ? <span className="spinner" /> : <Plus />}
            {saving ? 'Saving…' : 'Add expense'}
          </button>
        </div>
      </form>
    </section>
  )
}

export function CsvUploadCard({ onRefresh, onError, onNotice }) {
  const [file, setFile] = useState(null)
  const [uploading, setUploading] = useState(false)
  const [feedback, setFeedback] = useState('')
  const [uploadError, setUploadError] = useState('')
  const [dragActive, setDragActive] = useState(false)

  function selectFile(selectedFile) {
    if (!selectedFile) return
    if (!selectedFile.name.toLowerCase().endsWith('.csv')) {
      setFile(null)
      setFeedback('')
      setUploadError('Please choose a CSV file.')
      return
    }
    setFile(selectedFile)
    setFeedback('')
    setUploadError('')
  }

  async function handleUpload() {
    if (!file) return
    setUploading(true)
    setFeedback('')
    setUploadError('')
    onError('')
    try {
      const result = await uploadCsv(file)
      const uploadMessage = normalizeUploadFeedback(result)
      setFeedback(uploadMessage)
      onNotice?.('CSV imported')
      setFile(null)
      const input = document.getElementById('csv-upload')
      if (input) input.value = ''
      await onRefresh()
    } catch (error) {
      onError(error.message)
    } finally {
      setUploading(false)
    }
  }

  return (
    <section className="surface panel" aria-labelledby="csv-upload-heading">
      <div className="panel-heading">
        <div className="panel-heading-main">
          <span className="panel-icon" aria-hidden="true">
            <FileUp />
          </span>
          <div>
            <h2 className="panel-title" id="csv-upload-heading">
              Import a statement
            </h2>
            <p className="panel-description">Add multiple transactions from a CSV file.</p>
          </div>
        </div>
      </div>

      <div
        className={`upload-dropzone ${dragActive ? 'upload-dropzone-active' : ''}`}
        onDragEnter={(event) => {
          event.preventDefault()
          setDragActive(true)
        }}
        onDragOver={(event) => event.preventDefault()}
        onDragLeave={(event) => {
          if (event.currentTarget === event.target) setDragActive(false)
        }}
        onDrop={(event) => {
          event.preventDefault()
          setDragActive(false)
          selectFile(event.dataTransfer.files?.[0])
        }}
      >
        <div className="upload-file-info">
          <span className="upload-file-icon" aria-hidden="true">
            <ReceiptText />
          </span>
          <div className="upload-copy">
            <p className="upload-name">{file?.name ?? 'Choose a bank statement'}</p>
            <p className="upload-hint">Bank statement · CSV file</p>
          </div>
        </div>
        <label className="secondary-button" htmlFor="csv-upload">
          <Upload />
          Browse files
        </label>
        <input
          className="visually-hidden"
          id="csv-upload"
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const selectedFile = event.target.files?.[0]
            selectFile(selectedFile)
          }}
        />
      </div>
      <div className="form-submit-row">
        <button
          className="primary-button"
          type="button"
          onClick={handleUpload}
          disabled={!file || uploading}
        >
          {uploading ? <span className="spinner" /> : <Upload />}
          {uploading ? 'Uploading…' : 'Upload CSV'}
        </button>
      </div>
      {feedback && (
        <p className="feedback feedback-success" role="status">
          {feedback}
        </p>
      )}
      {uploadError && (
        <p className="feedback feedback-error" role="alert">
          {uploadError}
        </p>
      )}
    </section>
  )
}

export function ExpensesTable({
  expenses,
  loading,
  onRefresh,
  onError,
  maxRows,
  title = 'Recent expenses',
  action,
  showActions = true,
  showHeading = true,
  emptyTitle = 'No transactions yet',
  emptyCopy = 'Add an expense or import a statement to get started.',
  onNotice,
}) {
  const [deletingId, setDeletingId] = useState(null)
  const headingId = useId()
  const visibleExpenses =
    maxRows === undefined ? expenses : expenses.slice(0, maxRows)

  async function handleDelete(id) {
    setDeletingId(id)
    onError('')
    try {
      await deleteExpense(id)
      await onRefresh()
      onNotice?.('Transaction deleted')
    } catch (error) {
      onError(error.message)
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section
      className={`surface panel ${showHeading ? '' : 'expense-table-panel'}`}
      aria-label={showHeading ? undefined : title}
      aria-labelledby={showHeading ? headingId : undefined}
    >
      {showHeading && (
        <div className="panel-heading table-heading">
          <div className="panel-heading-main">
            <span className="panel-icon" aria-hidden="true">
              <ReceiptText />
            </span>
            <div>
              <h2 className="panel-title" id={headingId}>{title}</h2>
              <p className="panel-description">Your latest recorded transactions.</p>
            </div>
          </div>
          <div className="table-heading-actions">
            {!loading && (
              <span className="count-pill">
                {maxRows === undefined
                  ? `${expenses.length} records`
                  : `${visibleExpenses.length} of ${expenses.length}`}
              </span>
            )}
            {action}
          </div>
        </div>
      )}

      {loading ? (
        <div className="table-wrap table-skeleton-wrap" aria-label="Loading transactions">
          <table className="expense-table">
            <thead>
              <tr>
                <th scope="col">Expense</th>
                <th scope="col">Category</th>
                <th scope="col">Date</th>
                <th scope="col">Amount</th>
                {showActions && <th scope="col" />}
              </tr>
            </thead>
            <tbody>
              {[1, 2, 3, 4, 5].map((row) => (
                <tr className="skeleton-table-row" key={row}>
                  <td><span className="skeleton skeleton-table-title" /></td>
                  <td><span className="skeleton skeleton-table-category" /></td>
                  <td><span className="skeleton skeleton-table-date" /></td>
                  <td><span className="skeleton skeleton-table-amount" /></td>
                  {showActions && <td><span className="skeleton skeleton-table-action" /></td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : expenses.length ? (
        <div className="table-wrap">
          <table className={`expense-table ${showActions ? '' : 'expense-table-no-actions'}`}>
            <thead>
              <tr>
                <th scope="col">Expense</th>
                <th scope="col">Category</th>
                <th scope="col">Date</th>
                <th scope="col">Amount</th>
                {showActions && (
                  <th scope="col">
                    <span className="visually-hidden">Actions</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {visibleExpenses.map((expense, index) => {
                const id = expense.id ?? expense.expenseId
                const category = String(expense.category ?? 'OTHER').toUpperCase()
                const CategoryIcon = CATEGORY_ICONS[category] ?? Shapes
                return (
                  <tr key={id ?? `${expense.title}-${expense.date}-${index}`}>
                    <td className="expense-title">
                      {expense.title ?? expense.name ?? 'Untitled expense'}
                      {expense.description && (
                        <div className="expense-description">{expense.description}</div>
                      )}
                    </td>
                    <td>
                      <span className={`category-badge ${categoryClass(expense.category)}`}>
                        <CategoryIcon aria-hidden="true" />
                        {String(expense.category ?? 'OTHER').toLowerCase()}
                      </span>
                    </td>
                    <td>{formatDate(expense.date ?? expense.expenseDate)}</td>
                    <td className="expense-amount">
                      {formatCurrency(expense.amount)}
                    </td>
                    {showActions && (
                      <td>
                        <button
                          className="delete-button"
                          type="button"
                          onClick={() => handleDelete(id)}
                          disabled={id === undefined || deletingId === id}
                          aria-label={`Delete ${expense.title ?? 'expense'}`}
                          title={id === undefined ? 'Expense has no identifier' : 'Delete expense'}
                        >
                          {deletingId === id ? <span className="spinner" /> : <Trash2 />}
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="empty-state">
          <span className="empty-state-icon" aria-hidden="true">
            <ReceiptText />
          </span>
          <p className="empty-state-title">{emptyTitle}</p>
          <p className="empty-state-copy">{emptyCopy}</p>
        </div>
      )}
    </section>
  )
}
