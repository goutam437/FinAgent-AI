import {
  Bot,
  FileUp,
  ChevronLeft,
  ChevronRight,
  LayoutDashboard,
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
}) {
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
            <span className="sidebar-ai-title">Your money, made clearer.</span>
            <span className="sidebar-ai-subtitle">Insights powered by your AI team.</span>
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
        <div className="sidebar-footer">
          <span className="sidebar-footer-dot" />
          <span className="sidebar-footer-copy">Your finances, in one place</span>
        </div>
      </aside>
    </>
  )
}
