import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  ShoppingBag,
  Package,
  ShoppingCart,
  MapPin,
  Search,
  CreditCard,
  CheckCircle2,
  Trash2,
  Sparkles,
  DollarSign,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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

const CustomerDashboard = ({ user, onLogout }) => {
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
    toast.success(`${product.product_name} added to cart`);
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
    { id: 'products', label: 'Marketplace', icon: Package, count: filteredProducts.length, testId: 'products-tab' },
    { id: 'orders', label: 'My Orders', icon: ShoppingBag, count: orders.length, testId: 'orders-tab' },
  ];

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      title="Marketplace"
      subtitle={`Browse local and regional merchants · Active region: ${selectedCity === 'all' ? 'All Cities' : selectedCity}`}
      cartCount={totalCartUnits}
      onOpenCart={() => setShowCart(true)}
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4" data-testid="customer-dashboard-title">
        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Orders Placed</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-1" data-testid="total-orders-count">
              {orders.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-blue-500/15 border border-blue-500/25 flex items-center justify-center">
            <ShoppingBag className="w-5 h-5 text-blue-400" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Total Spent</p>
            <p className="text-2xl font-bold text-emerald-400 tabular-nums mt-1" data-testid="total-spent">
              ${totalSpent.toFixed(2)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Cart Subtotal</p>
            <p className="text-2xl font-bold text-sky-400 tabular-nums mt-1" data-testid="cart-items-count">
              ${cartTotal.toFixed(2)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 text-sky-400" />
          </div>
        </div>
      </div>

      {activeTab === 'products' ? (
        <div className="space-y-6">
          {/* Featured Storefront Banner */}
          <div className="surface-panel p-6 bg-dot-grid relative overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-blue-500/15 border border-blue-500/30 text-blue-300 text-xs font-medium">
                  <Sparkles className="w-3.5 h-3.5" />
                  Regional Storefronts
                </span>
                <h2 className="text-2xl font-bold text-white">
                  {selectedCity === 'all'
                    ? 'Discover products across all cities'
                    : `In-stock near ${selectedCity}`}
                </h2>
                <p className="text-sm text-slate-400">
                  Switch cities or categories below to compare retailer inventory in real time.
                </p>
              </div>

              {/* City Quick Switcher Pills */}
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCity('all')}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
                    selectedCity === 'all'
                      ? 'bg-blue-600 border-blue-500 text-white'
                      : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                  }`}
                >
                  All Cities
                </button>
                {cities.map((city) => (
                  <button
                    key={city}
                    type="button"
                    onClick={() => setSelectedCity(city)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition flex items-center gap-1.5 ${
                      selectedCity.toLowerCase() === city.toLowerCase()
                        ? 'bg-blue-600 border-blue-500 text-white'
                        : 'bg-white/[0.04] border-white/10 text-slate-300 hover:bg-white/[0.08]'
                    }`}
                  >
                    <MapPin className="w-3 h-3" />
                    {city}
                  </button>
                ))}
              </div>
            </div>

            {/* Category Quick Chips */}
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2 mt-5 pt-4 border-t border-white/[0.08]">
                <span className="text-xs text-slate-400 mr-1">Categories:</span>
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                    selectedCategory === 'all'
                      ? 'bg-white/15 text-white border border-white/20'
                      : 'bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]'
                  }`}
                >
                  All
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3 py-1 rounded-lg text-xs font-medium transition ${
                      selectedCategory === cat
                        ? 'bg-white/15 text-white border border-white/20'
                        : 'bg-white/[0.03] text-slate-400 hover:text-white border border-white/[0.06]'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search & Detailed Filters + Product Grid */}
          <div className="surface-panel p-6 space-y-6">
            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  placeholder="Search products or retailers..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="search-input"
                  className="bg-black/30 border-white/10 pl-9 h-10"
                />
              </div>

              <div className="w-36 shrink-0">
                <Select value={selectedCity} onValueChange={setSelectedCity}>
                  <SelectTrigger data-testid="city-filter" className="bg-black/30 border-white/10 h-10">
                    <SelectValue placeholder="City" />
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

              <div className="w-44 shrink-0">
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger data-testid="category-filter" className="bg-black/30 border-white/10 h-10">
                    <SelectValue placeholder="Category" />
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

              <div className="flex items-center gap-2 shrink-0">
                <Input
                  type="number"
                  placeholder="Min $"
                  value={minPrice}
                  onChange={(e) => setMinPrice(e.target.value)}
                  data-testid="min-price-input"
                  className="bg-black/30 border-white/10 h-10 w-24"
                  min="0"
                />
                <Input
                  type="number"
                  placeholder="Max $"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  data-testid="max-price-input"
                  className="bg-black/30 border-white/10 h-10 w-24"
                  min="0"
                />
              </div>

              <Button
                variant="outline"
                className="h-10 border-white/10 bg-white/[0.03] hover:bg-white/[0.08] shrink-0"
                onClick={() => {
                  setSearchQuery('');
                  setMinPrice('');
                  setMaxPrice('');
                  setSelectedCity('all');
                  setSelectedCategory('all');
                }}
                data-testid="clear-filters-button"
              >
                Reset
              </Button>
            </div>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <span>
                Showing{' '}
                <span className="text-white font-semibold tabular-nums" data-testid="products-count">
                  {filteredProducts.length}
                </span>{' '}
                available products
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="products-grid">
              {filteredProducts.map((product) => {
                const inCart = cart.find((c) => c.id === product.id);
                return (
                  <div
                    key={product.id}
                    className="product-tile group overflow-hidden flex flex-col justify-between"
                    data-testid={`product-card-${product.id}`}
                  >
                    <div>
                      <div className="relative overflow-hidden bg-slate-900">
                        <ProductImage
                          src={product.product_image_url}
                          alt={product.product_name}
                          className="w-full aspect-[16/10] object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                        <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs font-medium text-white">
                          {product.product_category}
                        </span>
                        {inCart && (
                          <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-blue-600 text-xs font-semibold text-white shadow">
                            In cart ({inCart.quantity})
                          </span>
                        )}
                      </div>

                      <div className="p-4 space-y-1.5">
                        <h3 className="text-base font-semibold text-white leading-snug">
                          {product.product_name}
                        </h3>
                        <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                          {product.product_description}
                        </p>
                        <p className="text-slate-300 text-xs pt-1 flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-blue-400" />
                          {product.retailer_name} · {product.retailer_city}
                        </p>
                      </div>
                    </div>

                    <div className="px-4 pb-4 pt-3 border-t border-white/[0.06] space-y-3">
                      <div className="flex justify-between items-center">
                        <span className="text-xl font-bold text-white tabular-nums">
                          ${Number(product.customer_price).toFixed(2)}
                        </span>
                        <span className="text-xs font-medium text-emerald-400 tabular-nums">
                          {product.stock} in stock
                        </span>
                      </div>
                      <Button
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium"
                        onClick={() => addToCart(product)}
                        disabled={product.stock === 0}
                        data-testid={`add-to-cart-${product.id}`}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        {inCart ? `Add Another (${inCart.quantity} in cart)` : 'Add to Cart'}
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>

            {filteredProducts.length === 0 && (
              <div className="text-center py-12" data-testid="no-products-message">
                <Package className="w-10 h-10 mx-auto text-slate-600 mb-3" />
                <p className="text-slate-400 text-sm">No products match the selected filters.</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="surface-panel p-6 space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-white">Order History &amp; Tracking</h2>
            <p className="text-xs text-slate-400">Live fulfillment timeline and verifiable receipts</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="orders-list">
            {orders.map((order) => (
              <OrderCard
                key={order.id}
                order={order}
                partyLabel="Retailer"
                partyName={order.seller_name}
              />
            ))}
          </div>
          {orders.length === 0 && (
            <div className="text-center py-12" data-testid="no-orders-message">
              <ShoppingBag className="w-10 h-10 mx-auto text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm">No orders placed yet.</p>
            </div>
          )}
        </div>
      )}

      {/* Cart & Dual-Mode Checkout Dialog */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="bg-[#0d121e] border-white/10 max-w-2xl" data-testid="cart-dialog">
          <DialogHeader>
            <DialogTitle className="text-white text-lg flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-blue-400" />
              Shopping Cart ({totalCartUnits} items)
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-3 max-h-80 overflow-y-auto pr-1">
            {cart.map((item) => (
              <div
                key={item.id}
                className="flex gap-4 p-3.5 bg-black/30 border border-white/10 rounded-xl items-center"
                data-testid={`cart-item-${item.id}`}
              >
                <ProductImage
                  src={item.product_image_url}
                  alt={item.product_name}
                  className="w-16 h-16 object-cover rounded-lg shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <h4 className="text-white text-sm font-semibold truncate">{item.product_name}</h4>
                  <p className="text-slate-400 text-xs">
                    {item.retailer_name} ({item.retailer_city})
                  </p>
                  <p className="text-emerald-400 font-mono tabular-nums text-xs font-semibold mt-1">
                    ${Number(item.customer_price).toFixed(2)} each · Subtotal: $
                    {(Number(item.customer_price) * item.quantity).toFixed(2)}
                  </p>
                </div>

                <div className="flex items-center gap-1.5">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 border-white/10"
                    onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                    data-testid={`decrease-quantity-${item.id}`}
                  >
                    -
                  </Button>
                  <span
                    className="text-white font-mono tabular-nums w-7 text-center text-sm"
                    data-testid={`cart-quantity-${item.id}`}
                  >
                    {item.quantity}
                  </span>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8 border-white/10"
                    onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                    disabled={item.quantity >= item.stock}
                    data-testid={`increase-quantity-${item.id}`}
                  >
                    +
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-8 text-rose-400 hover:text-rose-300"
                    onClick={() => removeFromCart(item.id)}
                    data-testid={`remove-from-cart-${item.id}`}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            ))}
          </div>

          {cart.length === 0 ? (
            <div className="text-center py-8" data-testid="empty-cart-message">
              <ShoppingCart className="w-10 h-10 mx-auto text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm">Your cart is empty.</p>
            </div>
          ) : (
            <div className="border-t border-white/10 pt-4 space-y-4">
              {uniqueRetailersInCart > 1 && (
                <p className="text-xs text-sky-300 bg-sky-500/10 border border-sky-500/20 rounded-lg p-2.5">
                  Multi-retailer cart: checkout will automatically split into{' '}
                  {uniqueRetailersInCart} separate fulfillment orders.
                </p>
              )}

              <div className="rounded-xl bg-black/25 border border-white/[0.07] p-3.5 space-y-2 text-sm">
                <div className="flex justify-between text-slate-400">
                  <span>Items ({totalCartUnits})</span>
                  <span className="font-mono tabular-nums">${cartTotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-slate-400">
                  <span>Fulfillment</span>
                  <span className="text-emerald-400">Free regional delivery</span>
                </div>
                <div className="flex justify-between items-center pt-2 border-t border-white/10">
                  <span className="text-white font-semibold">Order Total</span>
                  <span className="text-2xl font-bold text-white tabular-nums" data-testid="cart-total">
                    ${cartTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <Button
                  onClick={() => handleInstantCheckout('pqc_mock')}
                  disabled={checkingOut}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white h-10 font-semibold"
                  data-testid="checkout-button"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  {checkingOut ? 'Processing...' : 'Instant Checkout'}
                </Button>
                <Button
                  variant="outline"
                  className="border-white/10 bg-white/[0.03] hover:bg-white/[0.08] h-10 font-semibold"
                  onClick={handleStripeCheckout}
                  disabled={checkingOut}
                  data-testid="stripe-checkout-button"
                >
                  <CreditCard className="w-4 h-4 mr-2" />
                  Pay with Stripe
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default CustomerDashboard;
