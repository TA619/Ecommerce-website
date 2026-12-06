import { LogOut, MapPin, ShoppingCart, Layers } from 'lucide-react';
import { Button } from '@/components/ui/button';

const ROLE_LABELS = {
  wholesaler: 'Wholesaler',
  retailer: 'Retailer',
  customer: 'Customer',
};

const Navbar = ({ user, onLogout, cartCount, onOpenCart }) => {
  const roleLabel = ROLE_LABELS[user.role] || 'Workspace';

  return (
    <header className="sticky top-0 z-40 border-b border-zinc-800 bg-[#09090b]/95 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center shrink-0">
            <Layers className="w-4 h-4 text-white" />
          </div>
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-semibold text-zinc-100 text-sm tracking-normal">
              NexusChain
            </span>
            <span className="text-zinc-700">/</span>
            <span className="text-xs font-medium text-zinc-400">{roleLabel}</span>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <span className="hidden md:inline text-xs text-zinc-400 truncate max-w-[180px]">
            {user.name}
          </span>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md border border-zinc-800 bg-zinc-900 text-xs text-zinc-300">
            <MapPin className="w-3.5 h-3.5 text-zinc-400" />
            <span>{user.city}</span>
          </div>

          {typeof cartCount === 'number' && onOpenCart && (
            <Button
              onClick={onOpenCart}
              size="sm"
              className="bg-blue-600 hover:bg-blue-500 text-white h-8 px-3 font-medium transition-colors duration-150"
              data-testid="cart-button"
            >
              <ShoppingCart className="w-3.5 h-3.5 mr-1.5" />
              Cart ({cartCount})
            </Button>
          )}

          <Button
            onClick={onLogout}
            variant="outline"
            size="sm"
            className="h-8 border-zinc-800 bg-zinc-900 hover:bg-zinc-800 text-zinc-200 font-medium transition-colors duration-150"
            data-testid="logout-button"
          >
            <LogOut className="w-3.5 h-3.5 sm:mr-1.5" />
            <span className="hidden sm:inline">Sign out</span>
          </Button>
        </div>
      </div>
    </header>
  );
};

export default Navbar;
