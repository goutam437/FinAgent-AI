import {
  Bot,
  FileUp,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  PiggyBank,
  ReceiptText,
  Sparkles,
  WalletCards,
  X,
} from 'lucide-react'

const NAV_ITEMS = [
  { id: 'overview', label: 'Dashboard', detail: 'Your finances at a glance', icon: LayoutDashboard },
  { id: 'expenses', label: 'Transactions', detail: 'Manage your spending', icon: ReceiptText },
  { id: 'budgets', label: 'Smart Budgets', detail: 'Plan your monthly limits', icon: PiggyBank },
  { id: 'advisor', label: 'AI Financial Advisor', detail: 'Personalized guidance', icon: Bot },
  { id: 'import', label: 'Bank Statement Import', detail: 'Import a CSV statement', icon: FileUp },
]

export function Sidebar({
  activeTab,
  onNavigate,
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onClose,
  user,
  onLogout,
}) {
  const avatarLabel =
    user?.fullName?.trim()?.charAt(0).toUpperCase() ||
    user?.email?.charAt(0).toUpperCase() ||
    'U'

  return (
    <>
      {mobileOpen && (
        <button
          className="sidebar-backdrop"
          type="button"
          onClick={onClose}
          aria-label="Close navigation menu"
        />
      )}
      <aside
        className={[
          'sidebar',
          collapsed ? 'sidebar-collapsed' : '',
          mobileOpen ? 'sidebar-mobile-open' : '',
        ]
          .filter(Boolean)
          .join(' ')}
        aria-label="Main navigation"
      >
        <div className="sidebar-brand">
          <span className="sidebar-brand-mark" aria-hidden="true">
            <WalletCards />
          </span>
          <span className="sidebar-brand-copy">
            <span className="sidebar-brand-name">
              FinAgent <span>AI</span>
            </span>
            <span className="sidebar-brand-subtitle">Personal finance, made simple</span>
          </span>
          <button
            className="sidebar-mobile-close"
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
          >
            <X />
          </button>
        </div>

        <div className="sidebar-section-label">Workspace</div>
        <nav className="sidebar-nav">
          {NAV_ITEMS.map(({ id, label, detail, icon: Icon }) => (
            <button
              className={`sidebar-link ${activeTab === id ? 'sidebar-link-active' : ''}`}
              key={id}
              type="button"
              onClick={() => onNavigate(id)}
              aria-current={activeTab === id ? 'page' : undefined}
              title={collapsed ? label : undefined}
            >
              <span className="sidebar-link-icon" aria-hidden="true">
                <Icon />
              </span>
              <span className="sidebar-link-copy">
                <span className="sidebar-link-title">{label}</span>
                <span className="sidebar-link-detail">{detail}</span>
              </span>
              {activeTab === id && <ChevronRight className="sidebar-link-arrow" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-spacer" />
        <div className="sidebar-ai-card">
          <span className="sidebar-ai-icon" aria-hidden="true">
            <Sparkles />
          </span>
          <span className="sidebar-ai-copy">
            <span className="sidebar-ai-title">Your financial overview</span>
            <span className="sidebar-ai-subtitle">Clear insights for better decisions.</span>
          </span>
        </div>
        <button
          className="sidebar-collapse-button"
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
          title={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          {collapsed ? <PanelLeftOpen /> : <PanelLeftClose />}
          <span>{collapsed ? 'Expand sidebar' : 'Collapse sidebar'}</span>
          <ChevronLeft className="sidebar-collapse-chevron" />
        </button>
        {user && (
          <div className="sidebar-account bg-slate-50 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700/80 text-slate-900 dark:text-slate-100 dark:!bg-slate-800/80 dark:!border-slate-700/80 dark:!text-slate-100">
            <div className="sidebar-account-profile" title={user.email}>
              <span className="sidebar-account-avatar" aria-hidden="true">
                {avatarLabel}
              </span>
              <span className="sidebar-account-copy">
                <span className="sidebar-account-name dark:text-slate-100 dark:!text-slate-100">
                  {user.fullName || 'Account'}
                </span>
                <span className="sidebar-account-email dark:text-slate-400 dark:!text-slate-400">
                  {user.email}
                </span>
              </span>
            </div>
            <button
              className="sidebar-logout text-slate-600 dark:text-slate-300 hover:bg-rose-50 dark:hover:bg-rose-500/15 hover:text-rose-600 dark:hover:text-rose-400 dark:!text-slate-300 dark:hover:!bg-rose-500/15 dark:hover:!text-rose-400"
              type="button"
              onClick={onLogout}
              aria-label="Log out"
              title={collapsed ? 'Log out' : undefined}
            >
              <LogOut aria-hidden="true" />
              <span>Log out</span>
            </button>
          </div>
        )}
        <div className="sidebar-footer">
          <span className="sidebar-footer-dot" />
          <span className="sidebar-footer-copy">Your finances, in one place</span>
        </div>
      </aside>
    </>
  )
}
