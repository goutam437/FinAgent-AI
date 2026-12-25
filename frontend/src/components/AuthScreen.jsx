import { useState } from 'react'
import {
  ArrowRight,
  Check,
  Eye,
  EyeOff,
  FileSpreadsheet,
  LoaderCircle,
  LockKeyhole,
  Mail,
  Moon,
  ShieldCheck,
  Sun,
  UserRound,
  WalletCards,
} from 'lucide-react'
import { loginUser, registerUser } from '../services/api'

function getAuthErrorMessage(error) {
  const responseData = error?.response?.data
  const backendMessage = responseData?.message
  if (typeof backendMessage === 'string' && backendMessage.trim()
      && !/^Request failed with status code \d+$/i.test(backendMessage.trim())) {
    return backendMessage
  }

  const statusMessages = {
    409: 'An account with this email already exists. Please sign in.',
    401: 'Invalid email or password.',
    403: 'Access denied or session expired. Please try again.',
    400: 'Please check your details and try again.',
  }
  if (statusMessages[error?.response?.status]) {
    return statusMessages[error.response.status]
  }
  if (!error?.response || error?.code === 'ERR_NETWORK') {
    return 'Unable to reach server. Please check your connection.'
  }
  return 'Unable to complete your request. Please try again.'
}

export function AuthScreen({
  onAuthenticated,
  theme,
  onToggleTheme,
  notice = '',
  initialMode = 'login',
}) {
  const [mode, setMode] = useState(initialMode)
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [loading, setLoading] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const isRegistering = mode === 'register'

  async function handleSubmit(event) {
    event.preventDefault()
    setLoading(true)
    setErrorMessage('')

    try {
      const authResponse = isRegistering
        ? await registerUser({ fullName: fullName.trim(), email: email.trim(), password })
        : await loginUser({ email: email.trim(), password })
      onAuthenticated(authResponse)
    } catch (error) {
      setErrorMessage(getAuthErrorMessage(error))
    } finally {
      setLoading(false)
    }
  }

  function toggleMode() {
    setMode((current) => (current === 'login' ? 'register' : 'login'))
    setErrorMessage('')
  }

  function toggleTheme() {
    const nextTheme = theme === 'dark' ? 'light' : 'dark'
    window.localStorage.setItem('theme', nextTheme)
    document.documentElement.classList.toggle('dark', nextTheme === 'dark')
    onToggleTheme(nextTheme)
  }

  return (
    <main className="auth-screen dark:bg-slate-950 dark:text-slate-100" data-theme={theme}>
      <section className="auth-brand-panel" aria-labelledby="auth-intro-title">
        <div className="auth-grid-pattern" aria-hidden="true" />
        <div className="auth-brand-panel-content">
          <div className="auth-brand">
            <span className="auth-brand-mark" aria-hidden="true">
              <WalletCards />
            </span>
            <span>
              FinAgent <strong>AI</strong>
            </span>
          </div>

          <div className="auth-showcase">
            <p className="auth-eyebrow">A more considered way to manage money</p>
            <h1 id="auth-intro-title">Precision control over every rupee you spend.</h1>
            <p className="auth-showcase-copy">
              See the details clearly, plan with purpose, and make confident decisions
              about what comes next.
            </p>

            <div
              className="auth-preview-card border border-slate-200 bg-white text-slate-900 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100 dark:!border-slate-800 dark:!bg-slate-900 dark:!text-slate-100"
              aria-label="Sample financial overview"
            >
              <div className="auth-preview-header">
                <span className="auth-preview-label dark:text-slate-400 dark:!text-slate-400">
                  Your financial overview
                </span>
                <span className="auth-preview-updated dark:text-slate-400 dark:!text-slate-400">
                  <span />
                  Updated today
                </span>
              </div>

              <div className="auth-budget-preview border-slate-200 dark:border-slate-800 dark:!border-slate-800">
                <div className="auth-budget-copy">
                  <div>
                    <span className="auth-preview-label dark:text-slate-400 dark:!text-slate-400">
                      Monthly budget health
                    </span>
                    <strong className="dark:text-slate-100 dark:!text-slate-100">
                      ₹42,800 <span className="dark:text-slate-400 dark:!text-slate-400">of ₹60,000</span>
                    </strong>
                  </div>
                  <span className="auth-budget-status dark:bg-emerald-950 dark:text-emerald-300 dark:!bg-emerald-950 dark:!text-emerald-300">
                    <Check aria-hidden="true" /> On track
                  </span>
                </div>
                <div
                  className="auth-budget-track dark:bg-slate-800 dark:!bg-slate-800"
                  aria-label="71 percent of budget used"
                >
                  <span />
                </div>
                <span className="auth-budget-caption dark:text-slate-400 dark:!text-slate-400">
                  71% of your monthly budget used
                </span>
              </div>

              <div className="auth-category-preview border-slate-200 dark:border-slate-800 dark:!border-slate-800">
                <div className="auth-category-heading">
                  <span className="auth-preview-label dark:text-slate-400 dark:!text-slate-400">
                    Category insights
                  </span>
                  <span className="dark:text-slate-400 dark:!text-slate-400">This month</span>
                </div>
                <div className="auth-category-row">
                  <span className="dark:text-slate-300 dark:!text-slate-300"><i className="auth-category-dot auth-category-dot-home" /> Home &amp; bills</span>
                  <strong className="dark:text-slate-100 dark:!text-slate-100">₹18,400</strong>
                </div>
                <div className="auth-category-row">
                  <span className="dark:text-slate-300 dark:!text-slate-300"><i className="auth-category-dot auth-category-dot-food" /> Food &amp; dining</span>
                  <strong className="dark:text-slate-100 dark:!text-slate-100">₹8,250</strong>
                </div>
                <div className="auth-category-row">
                  <span className="dark:text-slate-300 dark:!text-slate-300"><i className="auth-category-dot auth-category-dot-travel" /> Travel</span>
                  <strong className="dark:text-slate-100 dark:!text-slate-100">₹5,600</strong>
                </div>
              </div>

              <div className="auth-encrypted-note">
                <ShieldCheck aria-hidden="true" />
                <span>
                  <strong className="dark:text-slate-100 dark:!text-slate-100">Encrypted private workspace</strong>
                  <small className="dark:text-slate-400 dark:!text-slate-400">
                    Your personal financial details stay protected.
                  </small>
                </span>
              </div>
            </div>

            <ul className="auth-trust-points">
              <li><ShieldCheck aria-hidden="true" /> Bank-grade JWT privacy</li>
              <li><FileSpreadsheet aria-hidden="true" /> Automated CSV statement parsing</li>
              <li><Check aria-hidden="true" /> Actionable spending insights</li>
            </ul>
          </div>
        </div>
      </section>

      <section className="auth-form-panel" aria-labelledby="auth-form-title">
        <div className="auth-form-panel-top">
          <div className="auth-mobile-brand">
            <span className="auth-brand-mark" aria-hidden="true">
              <WalletCards />
            </span>
            <span className="dark:text-slate-100">FinAgent <strong>AI</strong></span>
          </div>
          <button
            className="auth-theme-toggle dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
            title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} mode`}
          >
            {theme === 'dark' ? <Sun aria-hidden="true" /> : <Moon aria-hidden="true" />}
          </button>
        </div>

        <div
          key={mode}
          className="auth-form-card border border-slate-200 bg-white text-slate-900 shadow-lg dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100"
        >
          <div
            className="auth-segment-tabs dark:border-slate-800 dark:bg-slate-950"
            role="group"
            aria-label="Authentication mode"
          >
            <button
              className={`auth-segment-tab dark:text-slate-300 ${!isRegistering ? 'auth-segment-tab-active dark:bg-slate-900 dark:text-emerald-300' : 'dark:hover:bg-slate-800'}`}
              type="button"
              aria-pressed={!isRegistering}
              onClick={() => {
                if (isRegistering) toggleMode()
              }}
            >
              Sign In
            </button>
            <button
              className={`auth-segment-tab dark:text-slate-300 ${isRegistering ? 'auth-segment-tab-active dark:bg-slate-900 dark:text-emerald-300' : 'dark:hover:bg-slate-800'}`}
              type="button"
              aria-pressed={isRegistering}
              onClick={() => {
                if (!isRegistering) toggleMode()
              }}
            >
              Create Account
            </button>
          </div>

          <div className="auth-card-heading">
            <p className="auth-card-kicker dark:text-emerald-300">
              {isRegistering ? 'Get started' : 'Welcome back'}
            </p>
            <h2 id="auth-form-title" className="dark:text-slate-100">
              {isRegistering ? 'Create your account' : 'Sign in to your account'}
            </h2>
            <p className="dark:text-slate-400">
              {isRegistering
                ? 'Set up your personal finance workspace.'
                : 'Pick up where you left off with your finances.'}
            </p>
          </div>

          {notice && (
            <p className="auth-modal-notice" role="status">
              {notice}
            </p>
          )}

          <form className="auth-form" onSubmit={handleSubmit}>
            {isRegistering && (
              <label className="auth-field dark:text-slate-300">
                <span>Full name</span>
                <span className="auth-input-wrap">
                  <UserRound className="auth-input-icon dark:text-slate-500" aria-hidden="true" />
                  <input
                    className="dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                    autoComplete="name"
                    type="text"
                    value={fullName}
                    onChange={(event) => setFullName(event.target.value)}
                    placeholder="Your name"
                    required
                  />
                </span>
              </label>
            )}
            <label className="auth-field dark:text-slate-300">
              <span>Email address</span>
              <span className="auth-input-wrap">
                <Mail className="auth-input-icon dark:text-slate-500" aria-hidden="true" />
                <input
                  className="dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                  autoComplete="email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="you@example.com"
                  required
                />
              </span>
            </label>
            <label className="auth-field dark:text-slate-300">
              <span>Password</span>
              <span className="auth-input-wrap auth-password-wrap relative flex items-center">
                <LockKeyhole
                  className="auth-input-icon absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none dark:text-slate-500"
                  aria-hidden="true"
                />
                <input
                  className="dark:border-slate-800 dark:bg-slate-950 dark:text-slate-100 dark:placeholder:text-slate-500"
                  autoComplete={isRegistering ? 'new-password' : 'current-password'}
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="Enter your password"
                  required
                />
                <button
                  className="auth-password-toggle dark:text-slate-300 dark:hover:bg-slate-800 dark:hover:text-emerald-300"
                  type="button"
                  onClick={() => setShowPassword((current) => !current)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  aria-pressed={showPassword}
                >
                  {showPassword ? <EyeOff aria-hidden="true" /> : <Eye aria-hidden="true" />}
                </button>
              </span>
            </label>

            {errorMessage && (
              <p className="auth-error dark:text-red-300" role="alert">
                {errorMessage}
              </p>
            )}

            <button
              className="auth-submit dark:bg-emerald-600 dark:hover:bg-emerald-500"
              type="submit"
              disabled={loading}
            >
              <span>
                {loading
                  ? (isRegistering ? 'Creating account...' : 'Signing in...')
                  : (isRegistering ? 'Create account' : 'Sign in')}
              </span>
              {loading
                ? <LoaderCircle className="auth-spinner" aria-hidden="true" />
                : <ArrowRight aria-hidden="true" />}
            </button>
          </form>

          <p className="auth-footnote dark:border-slate-800 dark:text-slate-400">
            By continuing, you agree to keep your account credentials private.
          </p>
        </div>
      </section>
    </main>
  )
}
