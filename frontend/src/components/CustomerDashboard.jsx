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
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import Navbar from '@/components/Navbar';
import ProductImage from '@/components/ProductImage';
import OrderCard from '@/components/OrderCard';

const CustomerDashboard = ({ user, onLogout }) => {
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
            toast.success('Payment verified! Order placed.');
            setCart([]);
            await Promise.all([fetchOrders(), fetchProducts()]);
            window.history.replaceState({}, document.title, window.location.pathname);
            return;
          }
          if (response.data.status === 'expired') {
            toast.error('Payment session expired.');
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

  return (
    <div className="min-h-screen">
      <Navbar
        user={user}
        onLogout={onLogout}
        cartCount={totalCartUnits}
        onOpenCart={() => setShowCart(true)}
      />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-7">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight" data-testid="customer-dashboard-title">
            Marketplace
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Browse verified local retailers, filter by city or category, and check out seamlessly.
          </p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Orders Placed
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white tabular-nums" data-testid="total-orders-count">
                {orders.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Active &amp; completed orders</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Total Spent
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-emerald-400 tabular-nums" data-testid="total-spent">
                ${totalSpent.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">Lifetime order value</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Cart Subtotal
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-blue-400 tabular-nums" data-testid="cart-items-count">
                ${cartTotal.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">{totalCartUnits} item(s) in bag</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="products" className="space-y-5">
          <TabsList className="surface-panel p-1 inline-flex">
            <TabsTrigger value="products" data-testid="products-tab">
              <Package className="w-4 h-4 mr-2" />
              Browse Products ({filteredProducts.length})
            </TabsTrigger>
            <TabsTrigger value="orders" data-testid="orders-tab">
              <ShoppingBag className="w-4 h-4 mr-2" />
              My Orders ({orders.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <div className="surface-panel p-6 space-y-6">
              {/* Search & Filters */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
                <div className="relative md:col-span-4">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    type="text"
                    placeholder="Search products or retailers..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    data-testid="search-input"
                    className="bg-slate-900/90 border-white/10 pl-9 h-10"
                  />
                </div>

                <div className="md:col-span-2">
                  <Select value={selectedCity} onValueChange={setSelectedCity}>
                    <SelectTrigger data-testid="city-filter" className="bg-slate-900/90 border-white/10 h-10">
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

                <div className="md:col-span-2">
                  <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                    <SelectTrigger data-testid="category-filter" className="bg-slate-900/90 border-white/10 h-10">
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

                <div className="md:col-span-2 flex gap-2">
                  <Input
                    type="number"
                    placeholder="Min $"
                    value={minPrice}
                    onChange={(e) => setMinPrice(e.target.value)}
                    data-testid="min-price-input"
                    className="bg-slate-900/90 border-white/10 h-10"
                    min="0"
                  />
                  <Input
                    type="number"
                    placeholder="Max $"
                    value={maxPrice}
                    onChange={(e) => setMaxPrice(e.target.value)}
                    data-testid="max-price-input"
                    className="bg-slate-900/90 border-white/10 h-10"
                    min="0"
                  />
                </div>

                <div className="md:col-span-2 flex gap-2">
                  <Button
                    variant="outline"
                    className="flex-1 h-10 border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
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

              <div className="text-xs text-slate-400">
                Showing{' '}
                <span className="text-white font-semibold" data-testid="products-count">
                  {filteredProducts.length}
                </span>{' '}
                available products
              </div>

              {/* Product Grid */}
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="products-grid">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="product-tile p-4 flex flex-col justify-between gap-4"
                    data-testid={`product-card-${product.id}`}
                  >
                    <div>
                      <ProductImage
                        src={product.product_image_url}
                        alt={product.product_name}
                        className="w-full aspect-[16/10] object-cover rounded-lg mb-3.5"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-white leading-snug">
                          {product.product_name}
                        </h3>
                        <span className="px-2 py-0.5 bg-white/[0.06] border border-white/10 text-slate-300 rounded-md text-[11px] shrink-0">
                          {product.product_category}
                        </span>
                      </div>
                      <p className="text-slate-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                        {product.product_description}
                      </p>
                      <p className="text-slate-400 text-xs mt-2.5 flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-blue-400" />
                        {product.retailer_name} • {product.retailer_city}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/10">
                      <div className="flex justify-between items-center">
                        <span className="text-xl font-bold text-white tabular-nums">
                          ${Number(product.customer_price).toFixed(2)}
                        </span>
                        <span className="text-xs text-slate-400">In stock: {product.stock}</span>
                      </div>
                      <Button
                        className="w-full bg-blue-600 hover:bg-blue-500 text-white"
                        onClick={() => addToCart(product)}
                        disabled={product.stock === 0}
                        data-testid={`add-to-cart-${product.id}`}
                      >
                        <ShoppingCart className="w-4 h-4 mr-2" />
                        Add to Cart
                      </Button>
                    </div>
                  </div>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div className="text-center py-12" data-testid="no-products-message">
                  <Package className="w-10 h-10 mx-auto text-slate-600 mb-3" />
                  <p className="text-slate-400 text-sm">No products match the selected filters.</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="orders">
            <div className="surface-panel p-6 space-y-4">
              <h2 className="text-lg font-semibold text-white">Order History &amp; Receipts</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="orders-list">
                {orders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    partyLabel="Retailer"
                    partyName={order.seller_name}
                    accentClass="text-emerald-400"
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
          </TabsContent>
        </Tabs>
      </main>

      {/* Cart & Dual-Mode Checkout Dialog */}
      <Dialog open={showCart} onOpenChange={setShowCart}>
        <DialogContent className="bg-[#0d121e] border-white/10 max-w-2xl" data-testid="cart-dialog">
          <DialogHeader>
            <DialogTitle className="text-white text-lg flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-blue-400" />
              Shopping Cart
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
                  <p className="text-emerald-400 font-mono tabular-nums text-sm font-semibold mt-0.5">
                    ${Number(item.customer_price).toFixed(2)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    className="border-white/10"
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
                    className="border-white/10"
                    onClick={() => updateCartQuantity(item.id, item.quantity + 1)}
                    disabled={item.quantity >= item.stock}
                    data-testid={`increase-quantity-${item.id}`}
                  >
                    +
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-rose-400 hover:text-rose-300"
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
                  Multi-retailer cart detected: checkout will automatically split into{' '}
                  {uniqueRetailersInCart} separate fulfillment orders.
                </p>
              )}

              <div className="flex justify-between items-center">
                <span className="text-slate-300 font-semibold text-sm">Order Total</span>
                <span className="text-2xl font-bold text-white tabular-nums" data-testid="cart-total">
                  ${cartTotal.toFixed(2)}
                </span>
              </div>

              <div className="grid sm:grid-cols-2 gap-3">
                <Button
                  onClick={() => handleInstantCheckout('pqc_mock')}
                  disabled={checkingOut}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white"
                  data-testid="checkout-button"
                >
                  <CheckCircle2 className="w-4 h-4 mr-2" />
                  {checkingOut ? 'Processing...' : 'Instant Checkout'}
                </Button>
                <Button
                  variant="outline"
                  className="border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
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
    </div>
  );
};

export default CustomerDashboard;
