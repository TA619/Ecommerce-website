import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  ShoppingBag,
  Package,
  Search,
  CreditCard,
  CheckCircle2,
  Trash2,
  X,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import AppShell from '@/components/AppShell';
import ProductImage from '@/components/ProductImage';
import OrderCard from '@/components/OrderCard';

const CustomerDashboard = ({ user, onLogout, theme, onToggleTheme }) => {
  const [activeTab, setActiveTab] = useState('products');
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState([]);
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [selectedCity, setSelectedCity] = useState('all');
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [minPrice, setMinPrice] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [checkingOut, setCheckingOut] = useState(false);

  useEffect(() => {
    initializeStore();
    checkStripeReturn();
  }, []);

  const initializeStore = async () => {
    try {
      const [prodsRes, ordersRes, citiesRes, catsRes] = await Promise.all([
        api.get('/customer/products'),
        api.get('/customer/orders'),
        api.get('/cities'),
        api.get('/categories'),
      ]);
      const loadedProducts = prodsRes.data;
      setProducts(loadedProducts);
      setOrders(ordersRes.data);
      setCities(citiesRes.data);
      setCategories(catsRes.data);

      const hasLocalStock = loadedProducts.some(
        (p) => p.retailer_city.toLowerCase() === (user.city || '').toLowerCase()
      );
      setSelectedCity(hasLocalStock ? user.city : 'all');
    } catch {
      toast.error('Failed to load storefront');
    }
  };

  const fetchOrders = async () => {
    try {
      const res = await api.get('/customer/orders');
      setOrders(res.data);
    } catch {
      toast.error('Failed to fetch orders');
    }
  };

  const fetchProducts = async () => {
    try {
      const res = await api.get('/customer/products');
      setProducts(res.data);
    } catch {
      toast.error('Failed to refresh products');
    }
  };

  const checkStripeReturn = () => {
    const urlParams = new URLSearchParams(window.location.search);
    const sessionId = urlParams.get('session_id');
    const paymentStatus = urlParams.get('payment');

    if (paymentStatus === 'cancelled') {
      toast.error('Payment was cancelled');
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    if (sessionId) {
      toast.info('Verifying payment...');
      let attempts = 0;
      const pollStatus = async () => {
        if (attempts >= 5) {
          toast.error('Payment verification timed out. Check My Orders.');
          window.history.replaceState({}, document.title, window.location.pathname);
          return;
        }
        try {
          const response = await api.get(`/payments/checkout-status/${sessionId}`);
          if (response.data.payment_status === 'paid') {
            toast.success('Payment verified and order placed');
            setCart([]);
            await Promise.all([fetchOrders(), fetchProducts()]);
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
          }
          if (response.data.status === 'expired') {
            toast.error('Payment session expired');
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
          }
          attempts += 1;
          setTimeout(pollStatus, 2000);
        } catch {
          toast.error('Error verifying payment');
          window.history.replaceState({}, document.title, window.location.pathname);
        }
      };
      pollStatus();
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      if (
        selectedCity &&
        selectedCity !== 'all' &&
        p.retailer_city.toLowerCase() !== selectedCity.toLowerCase()
      ) {
        return false;
      }
      if (selectedCategory && selectedCategory !== 'all' && p.product_category !== selectedCategory) {
        return false;
      }
      if (searchQuery) {
        const q = searchQuery.toLowerCase();
        const match =
          p.product_name.toLowerCase().includes(q) ||
          p.product_description.toLowerCase().includes(q) ||
          p.retailer_name.toLowerCase().includes(q);
        if (!match) return false;
      }
      if (minPrice !== '' && p.customer_price < parseFloat(minPrice)) return false;
      if (maxPrice !== '' && p.customer_price > parseFloat(maxPrice)) return false;
      return true;
    });
  }, [products, selectedCity, selectedCategory, searchQuery, minPrice, maxPrice]);

  const addToCart = (product) => {
    const existing = cart.find((item) => item.id === product.id);
    if (existing) {
      if (existing.quantity >= product.stock) {
        toast.error(`Only ${product.stock} units available`);
        return;
      }
      setCart(
        cart.map((item) =>
          item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item
        )
      );
    } else {
      setCart([...cart, { ...product, quantity: 1 }]);
    }
    toast.success(`${product.product_name} added to bag`);
  };

  const removeFromCart = (productId) => {
    setCart(cart.filter((item) => item.id !== productId));
  };

  const updateCartQuantity = (productId, quantity) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setCart(cart.map((item) => (item.id === productId ? { ...item, quantity } : item)));
  };

  const handleInstantCheckout = async (method = 'pqc_mock') => {
    if (cart.length === 0) return;
    setCheckingOut(true);
    try {
      const res = await api.post('/payments/mock-checkout', {
        cart_items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity })),
        payment_method: method,
      });
      toast.success(
        `Order confirmed across ${res.data.orders.length} shipment${
          res.data.orders.length > 1 ? 's' : ''
        }`
      );
      setCart([]);
      setShowCart(false);
      setActiveTab('orders');
      await Promise.all([fetchOrders(), fetchProducts()]);
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Checkout failed');
    } finally {
      setCheckingOut(false);
    }
  };

  const handleStripeCheckout = async () => {
    if (cart.length === 0) return;
    setCheckingOut(true);
    try {
      const res = await api.post('/payments/create-checkout', {
        cart_items: cart.map((item) => ({ product_id: item.id, quantity: item.quantity })),
        origin_url: window.location.origin,
      });
      if (res.data.url) {
        window.location.href = res.data.url;
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Stripe checkout unavailable');
    } finally {
      setCheckingOut(false);
    }
  };

  const cartTotal = cart.reduce((sum, item) => sum + item.customer_price * item.quantity, 0);
  const totalCartUnits = cart.reduce((sum, item) => sum + item.quantity, 0);
  const uniqueRetailersInCart = new Set(cart.map((item) => item.retailer_id)).size;
  const totalSpent = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total_amount, 0);

  const navItems = [
    { id: 'products', label: 'Storefront', icon: Package, count: filteredProducts.length, testId: 'products-tab' },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: orders.length, testId: 'orders-tab' },
  ];

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      title="Marketplace"
      subtitle={selectedCity === 'all' ? 'All cities' : `${selectedCity} local catalog`}
      cartCount={totalCartUnits}
      onOpenCart={() => setShowCart(true)}
      theme={theme}
      onToggleTheme={onToggleTheme}
    >
      <div
        className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border border border-border rounded-xl bg-card mb-8"
        data-testid="customer-dashboard-title"
      >
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Orders Placed</p>
          <p className="text-2xl font-semibold text-foreground tabular-nums mt-1" data-testid="total-orders-count">
            {orders.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Total Spent</p>
          <p
            className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1"
            data-testid="total-spent"
          >
            ${totalSpent.toFixed(2)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Bag Subtotal</p>
          <div className="flex items-baseline gap-2 mt-1">
            <p className="text-2xl font-semibold text-foreground tabular-nums" data-testid="cart-items-count">
              {totalCartUnits}
            </p>
            <span className="text-xs text-muted-foreground tabular-nums">
              (${cartTotal.toFixed(2)})
            </span>
          </div>
        </div>
      </div>

      {activeTab === 'products' ? (
        <div className="space-y-6">
          <div className="minimal-card p-3.5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
              <div className="lg:col-span-4 relative">
                <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  placeholder="Search products or merchants..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-8 h-9 text-sm"
                  data-testid="search-input"
                />
              </div>

              <div className="lg:col-span-3">
                <Select value={selectedCity} onValueChange={setSelectedCity}>
                  <SelectTrigger data-testid="city-filter" className="h-9 text-sm">
                    <SelectValue placeholder="All Cities" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Cities</SelectItem>
                    {cities.map((city) => (
                      <SelectItem key={city} value={city} data-testid={`city-option-${city}`}>
                        {city}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="lg:col-span-2">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger data-testid="category-filter" className="h-9 text-sm">
                    <SelectValue placeholder="All Categories" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Categories</SelectItem>
                    {categories.map((cat) => (
                      <SelectItem key={cat} value={cat} data-testid={`category-option-${cat}`}>
                        {cat}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div className="lg:col-span-2 flex gap-2">
                <Input
                  type="number"
                  placeholder="Min $"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  className="h-9 text-sm"
                  data-testid="min-price-input"
                />
                <Input
                  type="number"
                  placeholder="Max $"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  className="h-9 text-sm"
                  data-testid="max-price-input"
                />
              </div>

              <div className="lg:col-span-1">
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  onClick={() => {
                    setSelectedCity('all');
                    setSelectedCategory('all');
                    setSearchQuery('');
                    setMinPrice('');
                    setMaxPrice('');
                  }}
                  className="w-full h-9 text-xs text-muted-foreground hover:text-foreground"
                  data-testid="clear-filters-button"
                >
                  Reset
                </Button>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <p>
              <span className="font-medium text-foreground tabular-nums" data-testid="products-count">
                {filteredProducts.length}
              </span>{' '}
              items available
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="products-grid">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="minimal-card overflow-hidden flex flex-col"
                data-testid={`product-card-${product.id}`}
              >
                <ProductImage
                  src={product.product_image_url || product.product_image}
                  alt={product.product_name}
                  className="w-full aspect-[4/3] object-cover border-b border-border"
                />

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {product.product_category}
                    </p>
                    <h3 className="text-sm font-semibold text-foreground">
                      {product.product_name}
                    </h3>
                    <p className="text-xs text-muted-foreground">
                      {product.retailer_name} · {product.retailer_city}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-2 pt-1">
                      {product.product_description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-border">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-semibold text-foreground tabular-nums">
                        ${product.customer_price.toFixed(2)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {product.stock} left
                      </span>
                    </div>

                    <Button
                      onClick={() => addToCart(product)}
                      disabled={product.stock === 0}
                      size="sm"
                      className="w-full h-8 text-xs"
                      data-testid={`add-to-cart-${product.id}`}
                    >
                      {product.stock === 0 ? 'Sold Out' : 'Add to Bag'}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="minimal-card text-center py-12" data-testid="no-products-message">
              <p className="text-muted-foreground text-sm">No products match your filters.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-foreground">Order History</h2>
            <p className="text-xs text-muted-foreground">Verified digital receipts enabled</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="orders-list">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                partyLabel="Merchant"
                partyName={order.seller_name}
              />
            ))}
          </div>
          {orders.length === 0 && (
            <div className="minimal-card text-center py-12" data-testid="no-orders-message">
              <p className="text-muted-foreground text-sm">You haven&apos;t placed any orders yet.</p>
            </div>
          )}
        </div>
      )}

      {showCart && (
        <div className="fixed inset-0 z-50 flex justify-end" data-testid="cart-dialog">
          <div
            className="fixed inset-0 bg-foreground/20 backdrop-blur-xs"
            onClick={() => setShowCart(false)}
          />
          <aside className="relative z-10 w-full max-w-md bg-card text-card-foreground border-l border-border h-full flex flex-col shadow-xl">
            <div className="px-6 py-4 border-b border-border flex items-center justify-between">
              <div>
                <h2 className="text-base font-semibold text-foreground">Your Bag</h2>
                <p className="text-xs text-muted-foreground">
                  {totalCartUnits} item{totalCartUnits !== 1 ? 's' : ''}
                  {uniqueRetailersInCart > 1
                    ? ` · Splits into ${uniqueRetailersInCart} shipments`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="p-1.5 rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
                aria-label="Close bag"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3.5 p-3 rounded-lg border border-border bg-background"
                  data-testid={`cart-item-${item.id}`}
                >
                  <ProductImage
                    src={item.product_image_url || item.product_image}
                    alt={item.product_name}
                    className="w-16 h-16 rounded-md object-cover border border-border shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-foreground truncate">
                      {item.product_name}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.retailer_name} · ${item.customer_price.toFixed(2)}
                    </p>
                    <div className="flex items-center gap-2 mt-2">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 w-6 p-0 text-xs"
                        onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                        data-testid={`decrease-quantity-${item.id}`}
                      >
                        -
                      </Button>
                      <span
                        className="text-xs font-medium text-foreground w-5 text-center tabular-nums"
                        data-testid={`cart-quantity-${item.id}`}
                      >
                        {item.quantity}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-6 w-6 p-0 text-xs"
                        onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                        disabled={item.quantity >= item.stock}
                        data-testid={`increase-quantity-${item.id}`}
                      >
                        +
                      </Button>
                    </div>
                  </div>
                  <div className="flex flex-col items-end justify-between">
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive"
                      onClick={() => removeFromCart(item.id)}
                      data-testid={`remove-from-cart-${item.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                    <p className="text-sm font-semibold text-foreground tabular-nums">
                      ${(item.customer_price * item.quantity).toFixed(2)}
                    </p>
                  </div>
                </div>
              ))}

              {cart.length === 0 && (
                <div className="text-center py-16" data-testid="empty-cart-message">
                  <ShoppingBag className="w-9 h-9 mx-auto text-muted-foreground/40 mb-2" />
                  <p className="text-muted-foreground text-sm">Your bag is empty</p>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-border space-y-3 bg-muted/30">
                <div className="flex justify-between items-baseline">
                  <span className="text-sm text-muted-foreground">Total</span>
                  <span
                    className="text-xl font-semibold text-foreground tabular-nums"
                    data-testid="cart-total"
                  >
                    ${cartTotal.toFixed(2)}
                  </span>
                </div>

                <Button
                  onClick={() => handleInstantCheckout('instant_demo')}
                  disabled={checkingOut}
                  className="w-full h-10 text-sm"
                  data-testid="checkout-button"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  {checkingOut ? 'Processing...' : 'Complete Order'}
                </Button>

                <Button
                  variant="outline"
                  onClick={handleStripeCheckout}
                  disabled={checkingOut}
                  className="w-full h-9 text-xs"
                  data-testid="stripe-checkout-button"
                >
                  <CreditCard className="w-3.5 h-3.5 mr-2" />
                  Pay with Card (Stripe)
                </Button>
              </div>
            )}
          </aside>
        </div>
      )}
    </AppShell>
  );
};

export default CustomerDashboard;
