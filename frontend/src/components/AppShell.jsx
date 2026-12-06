import { LogOut, MapPin, ShoppingCart, Layers, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ROLE_META = {
  wholesaler: {
    label: 'Wholesale Hub',
    badge: 'bg-sky-500/15 text-sky-300 border-sky-500/30',
  },
  retailer: {
    label: 'Retail Storefront',
    badge: 'bg-indigo-500/15 text-indigo-300 border-indigo-500/30',
  },
  customer: {
    label: 'Customer Marketplace',
    badge: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
};

const AppShell = ({
  user,
  onLogout,
  navItems,
  activeTab,
  onTabChange,
  title,
  subtitle,
  primaryAction,
  cartCount,
  onOpenCart,
  children,
}) => {
  const roleMeta = ROLE_META[user.role] || ROLE_META.customer;
  const initials = (user.name || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="min-h-screen flex bg-[#070a11]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-white/[0.08] bg-[#0a0f1a]/95 sticky top-0 h-screen shrink-0">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-white/[0.08]">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shadow-md shadow-blue-500/20">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div>
            <span className="font-bold text-white tracking-tight text-base block leading-none">
              NexusChain
            </span>
            <span className="text-[11px] text-slate-400 mt-1 block">{roleMeta.label}</span>
          </div>
        </div>

        <nav className="flex-1 p-4 space-y-1.5">
          <p className="px-3 pb-2 text-[11px] font-semibold text-slate-500">Workspace</p>
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                data-testid={item.testId}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-150 ${
                  active
                    ? 'bg-blue-600/15 text-white border border-blue-500/30 shadow-sm'
                    : 'text-slate-400 hover:text-slate-100 hover:bg-white/[0.04] border border-transparent'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-blue-400' : 'text-slate-400'}`} />
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs tabular-nums ${
                      active
                        ? 'bg-blue-500/25 text-blue-200'
                        : 'bg-white/[0.06] text-slate-400'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-white/[0.08] space-y-3">
          <div className="rounded-xl bg-white/[0.03] border border-white/[0.07] p-3 flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-slate-700 to-slate-800 border border-white/10 flex items-center justify-center text-xs font-semibold text-white shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-white truncate">{user.name}</p>
              <p className="text-xs text-slate-400 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-blue-400 shrink-0" />
                {user.city}
              </p>
            </div>
          </div>

          <Button
            onClick={onLogout}
            variant="outline"
            size="sm"
            className="w-full justify-start border-white/10 bg-white/[0.02] hover:bg-white/[0.07] text-slate-300"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2 text-slate-400" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Top Header */}
        <header className="sticky top-0 z-30 h-16 border-b border-white/[0.08] bg-[#070a11]/85 backdrop-blur-xl px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-white truncate">{title}</h1>
              {subtitle && (
                <p className="text-xs text-slate-400 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <span
              className={`hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-xs font-medium ${roleMeta.badge}`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              {roleMeta.label}
            </span>

            {primaryAction}

            {typeof cartCount === 'number' && onOpenCart && (
              <Button
                onClick={onOpenCart}
                size="sm"
                className="bg-blue-600 hover:bg-blue-500 text-white shadow-sm shadow-blue-600/30 h-9 px-3.5"
                data-testid="cart-button"
              >
                <ShoppingCart className="w-4 h-4 mr-2" />
                Cart ({cartCount})
              </Button>
            )}

            <Button
              onClick={onLogout}
              variant="outline"
              size="sm"
              className="lg:hidden h-9 border-white/10 bg-white/[0.03] text-slate-200"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* Mobile Nav Strip */}
        <div className="lg:hidden border-b border-white/[0.08] bg-[#0a0f1a] px-4 py-2 flex gap-2 overflow-x-auto">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap ${
                  active
                    ? 'bg-blue-600 text-white'
                    : 'bg-white/[0.04] text-slate-400 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
                {typeof item.count === 'number' && ` (${item.count})`}
              </button>
            );
          })}
        </div>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-6 space-y-6">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
