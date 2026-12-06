import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  ShoppingBag,
  Store,
  ShoppingCart,
  Edit,
  Trash2,
  TrendingUp,
  Search,
  DollarSign,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import AppShell from '@/components/AppShell';
import ProductImage from '@/components/ProductImage';
import OrderCard from '@/components/OrderCard';

const RetailerDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('browse');
  const [wholesalerProducts, setWholesalerProducts] = useState([]);
  const [myInventory, setMyInventory] = useState([]);
  const [purchaseOrders, setPurchaseOrders] = useState([]);
  const [salesOrders, setSalesOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');

  const [selectedProduct, setSelectedProduct] = useState(null);
  const [purchaseForm, setPurchaseForm] = useState({ quantity: '1', customer_price: '' });
  const [purchasing, setPurchasing] = useState(false);

  const [editInventory, setEditInventory] = useState(null);
  const [updatingInv, setUpdatingInv] = useState(false);

  useEffect(() => {
    refreshAll();
  }, []);

  const refreshAll = async () => {
    await Promise.all([fetchWholesalerProducts(), fetchMyInventory(), fetchOrders()]);
  };

  const fetchWholesalerProducts = async () => {
    try {
      const response = await api.get('/wholesaler/products');
      setWholesalerProducts(response.data);
    } catch {
      toast.error('Failed to fetch wholesaler catalog');
    }
  };

  const fetchMyInventory = async () => {
    try {
      const response = await api.get('/retailer/inventory');
      setMyInventory(response.data);
    } catch {
      toast.error('Failed to fetch inventory');
    }
  };

  const fetchOrders = async () => {
    try {
      const [purchases, sales] = await Promise.all([
        api.get('/retailer/orders/purchases'),
        api.get('/retailer/orders/sales'),
      ]);
      setPurchaseOrders(purchases.data);
      setSalesOrders(sales.data);
    } catch {
      toast.error('Failed to fetch orders');
    }
  };

  const handlePurchaseFromWholesaler = async (e) => {
    e.preventDefault();
    if (!selectedProduct) return;
    setPurchasing(true);

    try {
      await api.post('/retailer/purchase', {
        wholesaler_product_id: selectedProduct.id,
        quantity: Number(purchaseForm.quantity),
        customer_price: Number(purchaseForm.customer_price),
      });

      toast.success('Stock purchased and added to your storefront');
      setSelectedProduct(null);
      setPurchaseForm({ quantity: '1', customer_price: '' });
      await refreshAll();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to complete purchase');
    } finally {
      setPurchasing(false);
    }
  };

  const handleUpdateInventory = async (e) => {
    e.preventDefault();
    if (!editInventory) return;
    setUpdatingInv(true);

    try {
      await api.put(`/retailer/inventory/${editInventory.id}`, {
        customer_price: Number(editInventory.customer_price),
        stock: Number(editInventory.stock),
      });
      toast.success('Inventory updated');
      setEditInventory(null);
      fetchMyInventory();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update inventory');
    } finally {
      setUpdatingInv(false);
    }
  };

  const handleDeleteInventory = async (inventoryId) => {
    if (!window.confirm('Remove this product from your storefront?')) return;
    try {
      await api.delete(`/retailer/inventory/${inventoryId}`);
      toast.success('Product removed from inventory');
      fetchMyInventory();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to remove product');
    }
  };

  const handleUpdateSaleStatus = async (orderId, nextStatus) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status: nextStatus });
      toast.success(`Customer order marked ${nextStatus}`);
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update order status');
    }
  };

  const totalRevenue = salesOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total_amount, 0);
  const totalSpent = purchaseOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total_amount, 0);

  const filteredWholesaler = wholesalerProducts.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.wholesaler_name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navItems = [
    { id: 'browse', label: 'Source Wholesale', icon: ShoppingCart, count: wholesalerProducts.length, testId: 'browse-tab' },
    { id: 'inventory', label: 'My Inventory', icon: Store, count: myInventory.length, testId: 'inventory-tab' },
    { id: 'orders', label: 'Sales & Restocks', icon: ShoppingBag, count: salesOrders.length + purchaseOrders.length, testId: 'orders-tab' },
  ];

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      title="Retail Storefront & Sourcing"
      subtitle={`Procure wholesale stock, manage ${user.city} pricing, and fulfill customer orders`}
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="retailer-dashboard-title">
        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Store SKUs</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-1" data-testid="inventory-count">
              {myInventory.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
            <Store className="w-5 h-5 text-indigo-400" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Sales Revenue</p>
            <p className="text-2xl font-bold text-emerald-400 tabular-nums mt-1" data-testid="sales-revenue">
              ${totalRevenue.toFixed(2)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-emerald-400" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Wholesale Spend</p>
            <p className="text-2xl font-bold text-sky-400 tabular-nums mt-1" data-testid="total-spent">
              ${totalSpent.toFixed(2)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center">
            <ShoppingCart className="w-5 h-5 text-sky-400" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Net Cashflow</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-1" data-testid="profit">
              ${(totalRevenue - totalSpent).toFixed(2)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-500/25 flex items-center justify-center">
            <TrendingUp className="w-5 h-5 text-amber-400" />
          </div>
        </div>
      </div>

      {activeTab === 'browse' && (
        <div className="surface-panel p-6 space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div>
              <h2 className="text-lg font-semibold text-white">Wholesaler Catalog</h2>
              <p className="text-xs text-slate-400">Purchase stock directly from verified suppliers</p>
            </div>
            <div className="relative flex-1 min-w-[220px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search wholesale products or suppliers..."
                className="pl-9 bg-black/30 border-white/10 h-10"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="wholesaler-products-grid">
            {filteredWholesaler.map((product) => (
              <div
                key={product.id}
                className="product-tile group overflow-hidden flex flex-col justify-between"
                data-testid={`wholesaler-product-${product.id}`}
              >
                <div>
                  <div className="relative overflow-hidden bg-slate-900">
                    <ProductImage
                      src={product.image_url}
                      alt={product.name}
                      className="w-full aspect-[16/10] object-cover transition-transform duration-300 group-hover:scale-105"
                    />
                    <span className="absolute top-3 left-3 px-2.5 py-0.5 rounded-full bg-black/65 backdrop-blur-md border border-white/15 text-xs font-medium text-white">
                      {product.category}
                    </span>
                  </div>
                  <div className="p-4 space-y-1.5">
                    <h3 className="text-base font-semibold text-white">{product.name}</h3>
                    <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                    <p className="text-slate-400 text-xs pt-1">Supplier: {product.wholesaler_name}</p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-3 border-t border-white/[0.06] space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xl font-bold text-white tabular-nums">
                      ${Number(product.price).toFixed(2)}
                    </span>
                    <span className="text-xs text-slate-400 tabular-nums">
                      Available: {product.stock}
                    </span>
                  </div>
                  <Button
                    className="w-full bg-blue-600 hover:bg-blue-500 text-white"
                    disabled={product.stock === 0}
                    onClick={() => {
                      setSelectedProduct(product);
                      setPurchaseForm({
                        quantity: '1',
                        customer_price: (product.price * 1.35).toFixed(2),
                      });
                    }}
                    data-testid={`purchase-button-${product.id}`}
                  >
                    {product.stock === 0 ? 'Out of Stock' : 'Purchase Stock'}
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="surface-panel p-6 space-y-6">
          <div>
            <h2 className="text-lg font-semibold text-white">Storefront Inventory ({user.city})</h2>
            <p className="text-xs text-slate-400">Adjust retail pricing, profit margins, and available units</p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="inventory-grid">
            {myInventory.map((item) => {
              const cost = Number(item.wholesale_price);
              const price = Number(item.customer_price);
              const unitProfit = price - cost;
              const marginPct = cost > 0 ? Math.round((unitProfit / cost) * 100) : 0;

              return (
                <div
                  key={item.id}
                  className="product-tile group overflow-hidden flex flex-col justify-between"
                  data-testid={`inventory-item-${item.id}`}
                >
                  <div>
                    <div className="relative overflow-hidden bg-slate-900">
                      <ProductImage
                        src={item.product_image_url}
                        alt={item.product_name}
                        className="w-full aspect-[16/10] object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <span className="absolute top-3 right-3 px-2.5 py-0.5 rounded-full bg-emerald-500/20 backdrop-blur-md border border-emerald-400/30 text-xs font-semibold text-emerald-300 tabular-nums">
                        +{marginPct}% margin
                      </span>
                    </div>

                    <div className="p-4 space-y-1.5">
                      <h3 className="text-base font-semibold text-white">{item.product_name}</h3>
                      <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                        {item.product_description}
                      </p>
                    </div>
                  </div>

                  <div className="px-4 pb-4 pt-3 border-t border-white/[0.06] space-y-3">
                    <div className="grid grid-cols-2 gap-2.5 text-xs bg-black/25 border border-white/[0.06] p-3 rounded-xl">
                      <div>
                        <span className="text-slate-400 block">Cost</span>
                        <span className="text-slate-200 font-mono tabular-nums font-semibold">
                          ${cost.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Retail Price</span>
                        <span className="text-emerald-400 font-mono tabular-nums font-semibold">
                          ${price.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Profit / Unit</span>
                        <span className="text-sky-400 font-mono tabular-nums font-semibold">
                          +${unitProfit.toFixed(2)}
                        </span>
                      </div>
                      <div>
                        <span className="text-slate-400 block">Stock</span>
                        <span className="text-white font-mono tabular-nums font-semibold">
                          {item.stock}
                        </span>
                      </div>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="flex-1 border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
                        onClick={() => setEditInventory({ ...item })}
                        data-testid={`edit-inventory-${item.id}`}
                      >
                        <Edit className="w-3.5 h-3.5 mr-1.5" />
                        Edit Pricing / Stock
                      </Button>
                      <Button
                        size="sm"
                        variant="destructive"
                        onClick={() => handleDeleteInventory(item.id)}
                        data-testid={`delete-inventory-${item.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {myInventory.length === 0 && (
            <div className="text-center py-12" data-testid="no-inventory-message">
              <Store className="w-10 h-10 mx-auto text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm">
                No inventory yet. Purchase stock from wholesalers to begin selling.
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-6">
          <div className="surface-panel p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Customer Sales Orders</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="sales-orders-list">
              {salesOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  partyLabel="Customer"
                  partyName={order.buyer_name}
                  canUpdateStatus
                  onUpdateStatus={handleUpdateSaleStatus}
                />
              ))}
            </div>
            {salesOrders.length === 0 && (
              <p className="text-slate-400 text-sm py-6 text-center">No customer sales yet.</p>
            )}
          </div>

          <div className="surface-panel p-6 space-y-4">
            <h2 className="text-lg font-semibold text-white">Wholesale Restock Purchases</h2>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="purchase-orders-list">
              {purchaseOrders.map((order) => (
                <OrderCard
                  key={order.id}
                  order={order}
                  partyLabel="Wholesaler"
                  partyName={order.seller_name}
                />
              ))}
            </div>
            {purchaseOrders.length === 0 && (
              <p className="text-slate-400 text-sm py-6 text-center">No restock orders yet.</p>
            )}
          </div>
        </div>
      )}

      {/* Controlled Purchase From Wholesaler Dialog */}
      <Dialog
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null);
        }}
      >
        <DialogContent className="bg-[#0d121e] border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">
              Purchase {selectedProduct?.name}
            </DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <form onSubmit={handlePurchaseFromWholesaler} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">
                  Quantity (max {selectedProduct.stock})
                </Label>
                <Input
                  data-testid="purchase-quantity-input"
                  type="number"
                  min="1"
                  max={selectedProduct.stock}
                  value={purchaseForm.quantity}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })}
                  required
                  className="bg-black/30 border-white/10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Customer Retail Price ($)</Label>
                <Input
                  data-testid="customer-price-input"
                  type="number"
                  step="0.01"
                  min={selectedProduct.price}
                  value={purchaseForm.customer_price}
                  onChange={(e) =>
                    setPurchaseForm({ ...purchaseForm, customer_price: e.target.value })
                  }
                  required
                  className="bg-black/30 border-white/10"
                />
                <p className="text-slate-400 text-xs">
                  Wholesale unit cost: ${Number(selectedProduct.price).toFixed(2)}
                </p>
              </div>
              <div className="bg-black/30 border border-white/10 p-3.5 rounded-xl space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Cost</span>
                  <span className="text-white font-mono tabular-nums">
                    ${(selectedProduct.price * (Number(purchaseForm.quantity) || 0)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Projected Retail Value</span>
                  <span className="text-emerald-400 font-mono tabular-nums">
                    $
                    {(
                      (Number(purchaseForm.customer_price) || 0) *
                      (Number(purchaseForm.quantity) || 0)
                    ).toFixed(2)}
                  </span>
                </div>
              </div>
              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white"
                disabled={purchasing}
                data-testid="confirm-purchase-button"
              >
                {purchasing ? 'Processing...' : 'Confirm Purchase'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      {/* Single Controlled Edit Inventory Dialog */}
      <Dialog
        open={Boolean(editInventory)}
        onOpenChange={(open) => {
          if (!open) setEditInventory(null);
        }}
      >
        <DialogContent className="bg-[#0d121e] border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">
              Edit {editInventory?.product_name}
            </DialogTitle>
          </DialogHeader>
          {editInventory && (
            <form onSubmit={handleUpdateInventory} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Customer Price ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={editInventory.customer_price}
                  onChange={(e) =>
                    setEditInventory({ ...editInventory, customer_price: e.target.value })
                  }
                  required
                  className="bg-black/30 border-white/10"
                  data-testid="edit-price-input"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Stock</Label>
                <Input
                  type="number"
                  min="0"
                  value={editInventory.stock}
                  onChange={(e) => setEditInventory({ ...editInventory, stock: e.target.value })}
                  required
                  className="bg-black/30 border-white/10"
                  data-testid="edit-stock-input"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white"
                disabled={updatingInv}
                data-testid="update-inventory-button"
              >
                {updatingInv ? 'Updating...' : 'Save Changes'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default RetailerDashboard;
