import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ShoppingBag, Store, ShoppingCart, Edit, Trash2, Search } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import AppShell from '@/components/AppShell';
import ProductImage from '@/components/ProductImage';
import OrderCard from '@/components/OrderCard';

const RetailerDashboard = ({ user, onLogout, theme, onToggleTheme }) => {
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
    { id: 'browse', label: 'Wholesale', icon: ShoppingCart, count: wholesalerProducts.length, testId: 'browse-tab' },
    { id: 'inventory', label: 'Inventory', icon: Store, count: myInventory.length, testId: 'inventory-tab' },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: salesOrders.length + purchaseOrders.length, testId: 'orders-tab' },
  ];

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      title="Retail Storefront"
      subtitle={`${user.city} inventory and sourcing`}
      theme={theme}
      onToggleTheme={onToggleTheme}
    >
      <div
        className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-border border border-border rounded-xl bg-card mb-8"
        data-testid="retailer-dashboard-title"
      >
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Storefront SKUs</p>
          <p className="text-2xl font-semibold text-foreground tabular-nums mt-1" data-testid="inventory-count">
            {myInventory.length}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Customer Sales</p>
          <p
            className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1"
            data-testid="sales-revenue"
          >
            ${totalRevenue.toFixed(2)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Wholesale Spend</p>
          <p className="text-2xl font-semibold text-foreground tabular-nums mt-1" data-testid="total-spent">
            ${totalSpent.toFixed(2)}
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Net Margin</p>
          <p
            className={`text-2xl font-semibold tabular-nums mt-1 ${
              totalRevenue - totalSpent >= 0
                ? 'text-emerald-600 dark:text-emerald-400'
                : 'text-foreground'
            }`}
            data-testid="profit"
          >
            ${(totalRevenue - totalSpent).toFixed(2)}
          </p>
        </div>
      </div>

      {activeTab === 'browse' && (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-foreground">Wholesale Marketplace</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Filter catalog..."
                className="pl-8 h-9 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="wholesaler-products-grid">
            {filteredWholesaler.map((product) => (
              <div
                key={product.id}
                className="minimal-card overflow-hidden flex flex-col"
                data-testid={`wholesaler-product-${product.id}`}
              >
                <ProductImage
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-44 object-cover border-b border-border"
                />

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {product.category}
                    </p>
                    <h3 className="text-sm font-semibold text-foreground">{product.name}</h3>
                    <p className="text-xs text-muted-foreground">
                      {product.wholesaler_name}
                      {product.wholesaler_city ? ` · ${product.wholesaler_city}` : ''}
                    </p>
                    <p className="text-xs text-muted-foreground line-clamp-2 pt-1">
                      {product.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-border">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-semibold text-foreground tabular-nums">
                        ${product.price.toFixed(2)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {product.stock} available
                      </span>
                    </div>

                    <Button
                      onClick={() => {
                        setSelectedProduct(product);
                        setPurchaseForm({
                          quantity: '5',
                          customer_price: (product.price * 1.25).toFixed(2),
                        });
                      }}
                      disabled={product.stock === 0}
                      size="sm"
                      className="w-full h-8 text-xs"
                      data-testid={`purchase-button-${product.id}`}
                    >
                      {product.stock === 0 ? 'Out of Stock' : 'Source Stock'}
                    </Button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {activeTab === 'inventory' && (
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-foreground">
            Storefront Inventory ({user.city})
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="inventory-grid">
            {myInventory.map((item) => {
              const cost = Number(item.wholesale_price || 0);
              const marginPct =
                cost > 0
                  ? (((item.customer_price - cost) / cost) * 100).toFixed(0)
                  : 0;
              return (
                <div
                  key={item.id}
                  className="minimal-card overflow-hidden flex flex-col"
                  data-testid={`inventory-item-${item.id}`}
                >
                  <ProductImage
                    src={item.product_image_url || item.product_image}
                    alt={item.product_name}
                    className="w-full h-40 object-cover border-b border-border"
                  />

                  <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-1">
                      <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                        {item.product_category}
                      </p>
                      <h3 className="text-sm font-semibold text-foreground">{item.product_name}</h3>
                    </div>

                    <div className="space-y-3 pt-2 border-t border-border">
                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div>
                          <p className="text-muted-foreground">Cost</p>
                          <p className="font-medium text-foreground tabular-nums">
                            ${Number(item.wholesale_price || 0).toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Retail</p>
                          <p className="font-semibold text-foreground tabular-nums">
                            ${item.customer_price.toFixed(2)}
                          </p>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Margin</p>
                          <p className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                            +{marginPct}%
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground">
                        <span>Stock on hand</span>
                        <span className="font-medium text-foreground tabular-nums">{item.stock} units</span>
                      </div>

                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setEditInventory(item)}
                          className="flex-1 h-8 text-xs"
                          data-testid={`edit-inventory-${item.id}`}
                        >
                          <Edit className="w-3.5 h-3.5 mr-1.5" />
                          Update
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDeleteInventory(item.id)}
                          className="h-8 text-xs text-destructive hover:text-destructive"
                          data-testid={`delete-inventory-${item.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {myInventory.length === 0 && (
            <div className="minimal-card text-center py-12" data-testid="no-inventory-message">
              <p className="text-muted-foreground text-sm">
                Your storefront is empty. Source products from the Wholesale tab.
              </p>
            </div>
          )}
        </div>
      )}

      {activeTab === 'orders' && (
        <div className="space-y-8">
          <div className="space-y-4">
            <h2 className="text-base font-semibold text-foreground">Customer Sales Orders</h2>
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
              <p className="minimal-card text-muted-foreground text-sm py-8 text-center">
                No customer sales yet.
              </p>
            )}
          </div>

          <div className="space-y-4">
            <h2 className="text-base font-semibold text-foreground">Wholesale Restock Purchases</h2>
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
              <p className="minimal-card text-muted-foreground text-sm py-8 text-center">
                No restock orders yet.
              </p>
            )}
          </div>
        </div>
      )}

      <Dialog
        open={Boolean(selectedProduct)}
        onOpenChange={(open) => {
          if (!open) setSelectedProduct(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Source Stock — {selectedProduct?.name}</DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <form onSubmit={handlePurchaseFromWholesaler} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Quantity (Max {selectedProduct.stock})</Label>
                <Input
                  type="number"
                  min="1"
                  max={selectedProduct.stock}
                  value={purchaseForm.quantity}
                  onChange={(e) => setPurchaseForm({ ...purchaseForm, quantity: e.target.value })}
                  required
                  data-testid="purchase-quantity-input"
                />
              </div>

              <div className="space-y-1.5">
                <Label>Retail Customer Price ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={selectedProduct.price}
                  value={purchaseForm.customer_price}
                  onChange={(e) =>
                    setPurchaseForm({ ...purchaseForm, customer_price: e.target.value })
                  }
                  required
                  data-testid="customer-price-input"
                />
                <p className="text-xs text-muted-foreground">
                  Wholesale unit cost: ${selectedProduct.price.toFixed(2)}
                </p>
              </div>

              <div className="rounded-lg border border-border bg-muted/50 p-3.5 space-y-1.5 text-sm">
                <div className="flex justify-between text-muted-foreground">
                  <span>Order Total</span>
                  <span className="font-semibold text-foreground tabular-nums">
                    ${(selectedProduct.price * (Number(purchaseForm.quantity) || 0)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>Est. Gross Profit</span>
                  <span className="font-medium text-emerald-600 dark:text-emerald-400 tabular-nums">
                    $
                    {(
                      ((Number(purchaseForm.customer_price) || 0) - selectedProduct.price) *
                      (Number(purchaseForm.quantity) || 0)
                    ).toFixed(2)}
                  </span>
                </div>
              </div>

              <Button
                type="submit"
                disabled={purchasing}
                className="w-full"
                data-testid="confirm-purchase-button"
              >
                {purchasing ? 'Processing...' : 'Confirm Wholesale Purchase'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(editInventory)}
        onOpenChange={(open) => {
          if (!open) setEditInventory(null);
        }}
      >
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Update Listing — {editInventory?.product_name}</DialogTitle>
          </DialogHeader>
          {editInventory && (
            <form onSubmit={handleUpdateInventory} className="space-y-4 pt-2">
              <div className="space-y-1.5">
                <Label>Customer Price ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min={editInventory.wholesale_price}
                  value={editInventory.customer_price}
                  onChange={(e) =>
                    setEditInventory({ ...editInventory, customer_price: e.target.value })
                  }
                  required
                  data-testid="edit-price-input"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Stock Quantity</Label>
                <Input
                  type="number"
                  min="0"
                  value={editInventory.stock}
                  onChange={(e) => setEditInventory({ ...editInventory, stock: e.target.value })}
                  required
                  data-testid="edit-stock-input"
                />
              </div>
              <Button
                type="submit"
                disabled={updatingInv}
                className="w-full"
                data-testid="update-inventory-button"
              >
                {updatingInv ? 'Saving...' : 'Save Changes'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default RetailerDashboard;
