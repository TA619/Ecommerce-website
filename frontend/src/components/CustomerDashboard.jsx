import { useEffect, useMemo, useState } from 'react';
import { toast } from 'sonner';
import {
  ShoppingBag,
  Package,
  MapPin,
  Search,
  CreditCard,
  CheckCircle2,
  Trash2,
  X,
  ArrowUpRight,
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
      subtitle={`Verified local merchants · ${selectedCity === 'all' ? 'All Cities' : selectedCity}`}
      cartCount={totalCartUnits}
      onOpenCart={() => setShowCart(true)}
    >
      {/* Unified Hairline Metric Bar */}
      <div
        className="metric-strip grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-[#EAE7E0]"
        data-testid="customer-dashboard-title"
      >
        <div className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Orders Placed</p>
            <p className="text-2xl font-bold text-zinc-950 tabular-nums mt-1" data-testid="total-orders-count">
              {orders.length}
            </p>
          </div>
          <ShoppingBag className="w-5 h-5 text-zinc-400" />
        </div>
        <div className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Total Spent</p>
            <p className="text-2xl font-bold text-emerald-700 tabular-nums mt-1" data-testid="total-spent">
              ${totalSpent.toFixed(2)}
            </p>
          </div>
          <ArrowUpRight className="w-5 h-5 text-emerald-600" />
        </div>
        <div className="p-5 flex items-center justify-between">
          <div>
            <p className="text-xs font-medium text-zinc-500">Bag Subtotal</p>
            <p className="text-2xl font-bold text-zinc-950 tabular-nums mt-1" data-testid="cart-items-count">
              ${cartTotal.toFixed(2)}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setShowCart(true)}
            className="text-xs font-semibold text-zinc-900 underline underline-offset-4 hover:text-zinc-600"
          >
            View bag ({totalCartUnits})
          </button>
        </div>
      </div>

      {activeTab === 'products' ? (
        <div className="space-y-6">
          {/* Editorial Contrast Storefront Banner */}
          <div className="rounded-2xl bg-[#141518] text-white p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2 max-w-xl">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-300">
                <MapPin className="w-3.5 h-3.5" />
                {selectedCity === 'all' ? 'All Regional Storefronts' : `Curated in ${selectedCity}`}
              </span>
              <h2 className="text-2xl sm:text-3xl font-semibold tracking-tight">
                {selectedCity === 'all'
                  ? 'Shop verified merchants across every city'
                  : `Local retail inventory ready in ${selectedCity}`}
              </h2>
              <p className="text-sm text-zinc-400">
                Direct pricing from regional retailers with automatic multi-store cart splitting.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setSelectedCity('all')}
                className={`px-3.5 py-2 rounded-full text-xs font-medium transition ${
                  selectedCity === 'all'
                    ? 'bg-white text-zinc-950'
                    : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                }`}
              >
                All Cities
              </button>
              {cities.map((city) => (
                <button
                  key={city}
                  type="button"
                  onClick={() => setSelectedCity(city)}
                  className={`px-3.5 py-2 rounded-full text-xs font-medium transition flex items-center gap-1.5 ${
                    selectedCity.toLowerCase() === city.toLowerCase()
                      ? 'bg-white text-zinc-950'
                      : 'bg-white/10 text-zinc-200 hover:bg-white/20'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  {city}
                </button>
              ))}
            </div>
          </div>

          {/* Category Strip + Borderless Filter Toolbar */}
          <div className="space-y-4">
            {categories.length > 0 && (
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedCategory('all')}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                    selectedCategory === 'all'
                      ? 'bg-zinc-900 border-zinc-900 text-white'
                      : 'bg-white border-[#E6E4DF] text-zinc-700 hover:border-zinc-400'
                  }`}
                >
                  All Categories
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition ${
                      selectedCategory === cat
                        ? 'bg-zinc-900 border-zinc-900 text-white'
                        : 'bg-white border-[#E6E4DF] text-zinc-700 hover:border-zinc-400'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            )}

            <div className="flex flex-wrap items-center gap-3">
              <div className="relative flex-1 min-w-[220px]">
                <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <Input
                  type="text"
                  placeholder="Search products or merchants..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  data-testid="search-input"
                  className="bg-white border-[#E6E4DF] pl-9 h-10 text-zinc-900"
                />
              </div>

              <div className="w-36 shrink-0">
                <Select value={selectedCity} onValueChange={setSelectedCity}>
                  <SelectTrigger data-testid="city-filter" className="bg-white border-[#E6E4DF] h-10 text-zinc-900">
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
                  <SelectTrigger data-testid="category-filter" className="bg-white border-[#E6E4DF] h-10 text-zinc-900">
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
                  className="bg-white border-[#E6E4DF] h-10 w-24 text-zinc-900"
                  min="0"
                />
                <Input
                  type="number"
                  placeholder="Max $"
                  value={maxPrice}
                  onChange={(e) => setMaxPrice(e.target.value)}
                  data-testid="max-price-input"
                  className="bg-white border-[#E6E4DF] h-10 w-24 text-zinc-900"
                  min="0"
                />
              </div>

              <Button
                variant="outline"
                className="h-10 border-[#E6E4DF] bg-white hover:bg-[#EFECE6] text-zinc-700 shrink-0"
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
          </div>

          <div className="text-xs text-zinc-500">
            Showing{' '}
            <span className="text-zinc-900 font-semibold tabular-nums" data-testid="products-count">
              {filteredProducts.length}
            </span>{' '}
            available products
          </div>

          {/* Borderless Gallery Grid directly on Alabaster Canvas */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6" data-testid="products-grid">
            {filteredProducts.map((product) => {
              const inCart = cart.find((c) => c.id === product.id);
              return (
                <div
                  key={product.id}
                  className="merch-card group overflow-hidden flex flex-col justify-between"
                  data-testid={`product-card-${product.id}`}
                >
                  <div>
                    <div className="relative overflow-hidden bg-[#EFECE6]">
                      <ProductImage
                        src={product.product_image_url}
                        alt={product.product_name}
                        className="w-full aspect-[4/3] object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-white/90 backdrop-blur-sm border border-zinc-200 text-xs font-medium text-zinc-800">
                        {product.product_category}
                      </span>
                      {inCart && (
                        <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-zinc-900 text-xs font-semibold text-white shadow">
                          In bag ({inCart.quantity})
                        </span>
                      )}
                    </div>

                    <div className="p-5 space-y-1.5">
                      <div className="flex items-start justify-between gap-3">
                        <h3 className="text-base font-semibold text-zinc-950 leading-snug">
                          {product.product_name}
                        </h3>
                        <span className="text-lg font-bold text-zinc-950 tabular-nums shrink-0">
                          ${Number(product.customer_price).toFixed(2)}
                        </span>
                      </div>
                      <p className="text-zinc-500 text-xs line-clamp-2 leading-relaxed">
                        {product.product_description}
                      </p>
                      <div className="pt-2 flex items-center justify-between text-xs">
                        <span className="text-zinc-600 flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5 text-zinc-400" />
                          {product.retailer_name} · {product.retailer_city}
                        </span>
                        <span className="text-emerald-700 font-medium tabular-nums">
                          {product.stock} left
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="px-5 pb-5">
                    <Button
                      className="w-full h-10 bg-zinc-900 hover:bg-zinc-800 text-white font-medium rounded-lg"
                      onClick={() => addToCart(product)}
                      disabled={product.stock === 0}
                      data-testid={`add-to-cart-${product.id}`}
                    >
                      <ShoppingBag className="w-4 h-4 mr-2" />
                      {inCart ? `Add Another (${inCart.quantity} in bag)` : 'Add to Bag'}
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>

          {filteredProducts.length === 0 && (
            <div className="editorial-card text-center py-12" data-testid="no-products-message">
              <Package className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
              <p className="text-zinc-500 text-sm">No products match the selected filters.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <div>
            <h2 className="text-lg font-semibold text-zinc-950">Order History &amp; Tracking</h2>
            <p className="text-xs text-zinc-500">Live fulfillment timeline and verifiable receipts</p>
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
            <div className="editorial-card text-center py-12" data-testid="no-orders-message">
              <ShoppingBag className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
              <p className="text-zinc-500 text-sm">No orders placed yet.</p>
            </div>
          )}
        </div>
      )}

      {/* True Slide-Over Right Shopping Bag Drawer */}
      {showCart && (
        <div className="fixed inset-0 z-50 flex justify-end" data-testid="cart-dialog">
          <div
            className="fixed inset-0 bg-black/40 backdrop-blur-xs"
            onClick={() => setShowCart(false)}
          />
          <div className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-[#E6E4DF] flex flex-col">
            <div className="h-16 px-6 border-b border-[#EFECE6] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <ShoppingBag className="w-5 h-5 text-zinc-900" />
                <h2 className="text-base font-semibold text-zinc-950">
                  Shopping Bag ({totalCartUnits})
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowCart(false)}
                className="p-1.5 rounded-lg text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6 space-y-3">
              {cart.map((item) => (
                <div
                  key={item.id}
                  className="flex gap-3.5 p-3 bg-[#FAF9F6] border border-[#EAE7E0] rounded-xl items-center"
                  data-testid={`cart-item-${item.id}`}
                >
                  <ProductImage
                    src={item.product_image_url}
                    alt={item.product_name}
                    className="w-16 h-16 object-cover rounded-lg shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <h4 className="text-zinc-950 text-sm font-semibold truncate">
                      {item.product_name}
                    </h4>
                    <p className="text-zinc-500 text-xs">
                      {item.retailer_name} ({item.retailer_city})
                    </p>
                    <p className="text-zinc-900 font-mono tabular-nums text-xs font-semibold mt-1">
                      ${(Number(item.customer_price) * item.quantity).toFixed(2)}
                    </p>
                  </div>

                  <div className="flex items-center gap-1">
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 w-7 p-0 border-zinc-300 bg-white text-zinc-800"
                      onClick={() => updateCartQuantity(item.id, item.quantity - 1)}
                      data-testid={`decrease-quantity-${item.id}`}
                    >
                      -
                    </Button>
                    <span
                      className="text-zinc-950 font-mono tabular-nums w-6 text-center text-xs font-semibold"
                      data-testid={`cart-quantity-${item.id}`}
                    >
                      {item.quantity}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      className="h-7 w-7 p-0 border-zinc-300 bg-white text-zinc-800"
                      onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      data-testid={`increase-quantity-${item.id}`}
                    >
                      +
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-7 w-7 p-0 text-zinc-400 hover:text-rose-600"
                      onClick={() => removeFromCart(item.id)}
                      data-testid={`remove-from-cart-${item.id}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </Button>
                  </div>
                </div>
              ))}

              {cart.length === 0 && (
                <div className="text-center py-16" data-testid="empty-cart-message">
                  <ShoppingBag className="w-10 h-10 mx-auto text-zinc-300 mb-3" />
                  <p className="text-zinc-500 text-sm">Your bag is empty.</p>
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-6 border-t border-[#EFECE6] bg-[#FAF9F6] space-y-4">
                {uniqueRetailersInCart > 1 && (
                  <p className="text-xs text-zinc-700 bg-white border border-[#E6E4DF] rounded-lg p-2.5">
                    Multi-retailer bag: checkout will split into {uniqueRetailersInCart} separate
                    fulfillment orders.
                  </p>
                )}

                <div className="space-y-1.5 text-sm">
                  <div className="flex justify-between text-zinc-500">
                    <span>Items ({totalCartUnits})</span>
                    <span className="font-mono tabular-nums">${cartTotal.toFixed(2)}</span>
                  </div>
                  <div className="flex justify-between text-zinc-500">
                    <span>Shipping</span>
                    <span className="text-emerald-700 font-medium">Free</span>
                  </div>
                  <div className="flex justify-between items-center pt-2 border-t border-zinc-200">
                    <span className="text-zinc-950 font-semibold">Total</span>
                    <span className="text-2xl font-bold text-zinc-950 tabular-nums" data-testid="cart-total">
                      ${cartTotal.toFixed(2)}
                    </span>
                  </div>
                </div>

                <div className="grid gap-2.5">
                  <Button
                    onClick={() => handleInstantCheckout('pqc_mock')}
                    disabled={checkingOut}
                    className="w-full h-11 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold"
                    data-testid="checkout-button"
                  >
                    <CheckCircle2 className="w-4 h-4 mr-2" />
                    {checkingOut ? 'Processing...' : 'Instant Checkout'}
                  </Button>
                  <Button
                    variant="outline"
                    className="w-full h-10 border-zinc-300 bg-white hover:bg-zinc-100 text-zinc-800 font-medium"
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
          </div>
        </div>
      )}
    </AppShell>
  );
};

export default CustomerDashboard;
