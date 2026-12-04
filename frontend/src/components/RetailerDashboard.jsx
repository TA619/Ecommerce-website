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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import Navbar from '@/components/Navbar';
import ProductImage from '@/components/ProductImage';
import OrderCard from '@/components/OrderCard';

const RetailerDashboard = ({ user, onLogout }) => {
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

      toast.success('Wholesale stock purchased and added to inventory');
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

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={onLogout} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-7">
        <div>
          <h1 className="text-2xl font-bold text-white tracking-tight" data-testid="retailer-dashboard-title">
            Retailer Storefront &amp; Sourcing
          </h1>
          <p className="text-sm text-slate-400 mt-0.5">
            Procure wholesale stock, manage regional retail pricing, and fulfill customer orders.
          </p>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Store SKUs
              </CardTitle>
              <Store className="w-4 h-4 text-indigo-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white tabular-nums" data-testid="inventory-count">
                {myInventory.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Listed in {user.city}</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Sales Revenue
              </CardTitle>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-emerald-400 tabular-nums" data-testid="sales-revenue">
                ${totalRevenue.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">Across {salesOrders.length} customer orders</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Wholesale Spend
              </CardTitle>
              <ShoppingCart className="w-4 h-4 text-sky-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-sky-400 tabular-nums" data-testid="total-spent">
                ${totalSpent.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">Across {purchaseOrders.length} restock orders</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Net Cashflow
              </CardTitle>
              <TrendingUp className="w-4 h-4 text-amber-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white tabular-nums" data-testid="profit">
                ${(totalRevenue - totalSpent).toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">Sales minus wholesale spend</p>
            </CardContent>
          </Card>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="browse" className="space-y-5">
          <TabsList className="surface-panel p-1 inline-flex flex-wrap">
            <TabsTrigger value="browse" data-testid="browse-tab">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Source Wholesale ({wholesalerProducts.length})
            </TabsTrigger>
            <TabsTrigger value="inventory" data-testid="inventory-tab">
              <Store className="w-4 h-4 mr-2" />
              My Inventory ({myInventory.length})
            </TabsTrigger>
            <TabsTrigger value="orders" data-testid="orders-tab">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Orders ({salesOrders.length + purchaseOrders.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="browse">
            <div className="surface-panel p-6 space-y-5">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <h2 className="text-lg font-semibold text-white">Wholesaler Catalog</h2>
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search wholesale products or suppliers..."
                    className="pl-9 bg-slate-900/90 border-white/10 h-10"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="wholesaler-products-grid">
                {filteredWholesaler.map((product) => (
                  <div
                    key={product.id}
                    className="product-tile p-4 flex flex-col justify-between gap-4"
                    data-testid={`wholesaler-product-${product.id}`}
                  >
                    <div>
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        className="w-full aspect-[16/10] object-cover rounded-lg mb-3.5"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-white">{product.name}</h3>
                        <span className="px-2 py-0.5 bg-white/[0.06] border border-white/10 text-slate-300 rounded-md text-[11px] shrink-0">
                          {product.category}
                        </span>
                      </div>
                      <p className="text-slate-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                      <p className="text-slate-500 text-xs mt-2">Supplier: {product.wholesaler_name}</p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/10">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-white tabular-nums">
                          ${Number(product.price).toFixed(2)}
                        </span>
                        <span className="text-xs text-slate-400">Available: {product.stock}</span>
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
          </TabsContent>

          <TabsContent value="inventory">
            <div className="surface-panel p-6 space-y-5">
              <h2 className="text-lg font-semibold text-white">Storefront Inventory ({user.city})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="inventory-grid">
                {myInventory.map((item) => {
                  const unitProfit = Number(item.customer_price) - Number(item.wholesale_price);
                  return (
                    <div
                      key={item.id}
                      className="product-tile p-4 flex flex-col justify-between gap-4"
                      data-testid={`inventory-item-${item.id}`}
                    >
                      <div>
                        <ProductImage
                          src={item.product_image_url}
                          alt={item.product_name}
                          className="w-full aspect-[16/10] object-cover rounded-lg mb-3.5"
                        />
                        <h3 className="text-base font-semibold text-white">{item.product_name}</h3>
                        <p className="text-slate-400 text-xs mt-1 line-clamp-2 leading-relaxed">
                          {item.product_description}
                        </p>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-white/10">
                        <div className="grid grid-cols-2 gap-2.5 text-xs bg-black/25 border border-white/5 p-3 rounded-lg">
                          <div>
                            <span className="text-slate-400 block">Cost</span>
                            <span className="text-slate-200 font-mono tabular-nums font-semibold">
                              ${Number(item.wholesale_price).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Retail Price</span>
                            <span className="text-emerald-400 font-mono tabular-nums font-semibold">
                              ${Number(item.customer_price).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-slate-400 block">Margin / Unit</span>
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
          </TabsContent>

          <TabsContent value="orders">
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
                      accentClass="text-emerald-400"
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
                      accentClass="text-sky-400"
                    />
                  ))}
                </div>
                {purchaseOrders.length === 0 && (
                  <p className="text-slate-400 text-sm py-6 text-center">No restock orders yet.</p>
                )}
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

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
                  className="bg-slate-900 border-white/10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Set Customer Retail Price ($)</Label>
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
                  className="bg-slate-900 border-white/10"
                />
                <p className="text-slate-400 text-xs">
                  Wholesale unit cost: ${Number(selectedProduct.price).toFixed(2)}
                </p>
              </div>
              <div className="bg-black/30 border border-white/10 p-3.5 rounded-lg space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-slate-400">Total Cost:</span>
                  <span className="text-white font-mono tabular-nums">
                    ${(selectedProduct.price * (Number(purchaseForm.quantity) || 0)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-400">Projected Retail Value:</span>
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
                  className="bg-slate-900 border-white/10"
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
                  className="bg-slate-900 border-white/10"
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
    </div>
  );
};

export default RetailerDashboard;
