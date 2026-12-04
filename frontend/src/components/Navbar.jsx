import { LogOut, MapPin, ShoppingCart, Layers, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ROLE_STYLES = {
  wholesaler: {
    label: 'Wholesaler',
    pill: 'bg-sky-500/10 text-sky-300 border-sky-500/25',
  },
  retailer: {
    label: 'Retailer',
    pill: 'bg-indigo-500/10 text-indigo-300 border-indigo-500/25',
  },
  customer: {
    label: 'Marketplace',
    pill: 'bg-emerald-500/10 text-emerald-300 border-emerald-500/25',
  },
};

const Navbar = ({ user, onLogout, cartCount, onOpenCart }) => {
  const roleInfo = ROLE_STYLES[user.role] || ROLE_STYLES.customer;
  const initials = (user.name || 'U')
    .split(' ')
    .map((part) => part[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-[#090d16]/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm shrink-0">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-bold text-white tracking-tight text-base">NexusChain</span>
              <span
                className={`px-2 py-0.5 rounded-md border text-[11px] font-medium ${roleInfo.pill}`}
              >
                {roleInfo.label}
              </span>
            </div>
            <p className="text-xs text-slate-400 truncate hidden sm:block">
              {user.name}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 sm:gap-3">
          <div
            className="hidden md:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 text-xs text-slate-300"
            title="Active session encrypted"
          >
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
            <span>Encrypted Session</span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-white/[0.04] border border-white/10 text-xs text-slate-300">
            <MapPin className="w-3.5 h-3.5 text-slate-400" />
            <span>{user.city}</span>
          </div>

          <div className="hidden lg:flex items-center gap-2 pl-1 pr-2">
            <div className="w-7 h-7 rounded-full bg-slate-800 border border-white/10 flex items-center justify-center text-[11px] font-semibold text-slate-200">
              {initials}
            </div>
          </div>

          {typeof cartCount === 'number' && onOpenCart && (
            <Button
              onClick={onOpenCart}
              size="sm"
              className="bg-blue-600 hover:bg-blue-500 text-white h-9 px-3.5"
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
            className="h-9 border-white/10 bg-white/[0.03] hover:bg-white/[0.08] text-slate-200"
            data-testid="logout-button"
          >
            <LogOut className="w-4 h-4 sm:mr-1.5" />
            <span className="hidden sm:inline">Sign Out</span>
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
