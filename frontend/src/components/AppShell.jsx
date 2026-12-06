import { LogOut, MapPin, ShoppingBag, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ROLE_META = {
  wholesaler: {
    label: 'Wholesale Hub',
    dot: 'bg-amber-500',
  },
  retailer: {
    label: 'Retail Storefront',
    dot: 'bg-teal-600',
  },
  customer: {
    label: 'Marketplace',
    dot: 'bg-emerald-600',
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
    <div className="min-h-screen flex bg-[#F6F5F2] text-zinc-900">
      {/* Crisp Light Sidebar */}
      <aside className="hidden lg:flex w-64 flex-col border-r border-[#E6E4DF] bg-white sticky top-0 h-screen shrink-0">
        <div className="h-16 px-5 flex items-center gap-3 border-b border-[#EFECE6]">
          <div className="w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <span className="font-semibold text-zinc-950 text-sm tracking-tight block leading-none">
              NexusChain
            </span>
            <span className="text-[11px] text-zinc-500 mt-1 flex items-center gap-1.5">
              <span className={`w-1.5 h-1.5 rounded-full ${roleMeta.dot}`} />
              {roleMeta.label}
            </span>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onTabChange(item.id)}
                data-testid={item.testId}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-sm font-medium transition-colors duration-150 ${
                  active
                    ? 'bg-zinc-900 text-white shadow-sm'
                    : 'text-zinc-600 hover:text-zinc-950 hover:bg-[#F3F1EC]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-zinc-500'}`} />
                  {item.label}
                </span>
                {typeof item.count === 'number' && (
                  <span
                    className={`px-2 py-0.5 rounded-full text-xs tabular-nums ${
                      active ? 'bg-white/15 text-white' : 'bg-[#EFECE6] text-zinc-700'
                    }`}
                  >
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="p-3 border-t border-[#EFECE6] space-y-2">
          <div className="rounded-lg bg-[#F8F7F4] border border-[#EAE7E0] p-3 flex items-center gap-3">
            <div className="w-8 h-8 rounded-full bg-zinc-900 text-white flex items-center justify-center text-xs font-semibold shrink-0">
              {initials}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold text-zinc-900 truncate">{user.name}</p>
              <p className="text-[11px] text-zinc-500 flex items-center gap-1 truncate">
                <MapPin className="w-3 h-3 text-zinc-400 shrink-0" />
                {user.city}
              </p>
            </div>
          </div>

          <Button
            onClick={onLogout}
            variant="ghost"
            size="sm"
            className="w-full justify-start text-zinc-600 hover:text-zinc-950 hover:bg-[#F3F1EC]"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 mr-2" />
            Sign out
          </Button>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-30 h-16 border-b border-[#E6E4DF] bg-white/90 backdrop-blur-md px-4 sm:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="lg:hidden w-8 h-8 rounded-lg bg-zinc-900 flex items-center justify-center shrink-0">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <div className="min-w-0">
              <h1 className="text-base sm:text-lg font-semibold text-zinc-950 truncate">{title}</h1>
              {subtitle && (
                <p className="text-xs text-zinc-500 truncate hidden sm:block">{subtitle}</p>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            {primaryAction}

            {typeof cartCount === 'number' && onOpenCart && (
              <Button
                onClick={onOpenCart}
                size="sm"
                className="bg-zinc-900 hover:bg-zinc-800 text-white h-9 px-4 rounded-lg shadow-sm"
                data-testid="cart-button"
              >
                <ShoppingBag className="w-4 h-4 mr-2" />
                Bag ({cartCount})
              </Button>
            )}

            <Button
              onClick={onLogout}
              variant="outline"
              size="sm"
              className="lg:hidden h-9 border-[#E6E4DF] bg-white text-zinc-700"
            >
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </header>

        {/* Mobile Nav */}
        <div className="lg:hidden border-b border-[#E6E4DF] bg-white px-4 py-2 flex gap-2 overflow-x-auto">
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
                    ? 'bg-zinc-900 text-white'
                    : 'bg-[#F3F1EC] text-zinc-700'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {item.label}
                {typeof item.count === 'number' && ` (${item.count})`}
              </button>
            );
          })}
        </div>

        <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-8 py-7 space-y-7">
          {children}
        </main>
      </div>
    </div>
  );
};

export default AppShell;
