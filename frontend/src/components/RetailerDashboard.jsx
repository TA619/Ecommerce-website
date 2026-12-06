import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { ShoppingBag, Store, ShoppingCart, Edit, Trash2, Search } from 'lucide-react';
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div>
          <h1 className="text-xl font-semibold text-zinc-100" data-testid="retailer-dashboard-title">
            Retailer storefront and sourcing
          </h1>
          <p className="text-xs text-zinc-400 mt-0.5">
            Procure wholesale stock, manage {user.city} pricing, and fulfill orders
          </p>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Store SKUs</span>
            <p className="text-2xl font-semibold text-zinc-100 tabular-nums mt-1" data-testid="inventory-count">
              {myInventory.length}
            </p>
          </div>
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Sales revenue</span>
            <p className="text-2xl font-semibold text-emerald-400 tabular-nums mt-1" data-testid="sales-revenue">
              ${totalRevenue.toFixed(2)}
            </p>
          </div>
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Wholesale spend</span>
            <p className="text-2xl font-semibold text-zinc-100 tabular-nums mt-1" data-testid="total-spent">
              ${totalSpent.toFixed(2)}
            </p>
          </div>
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Net cashflow</span>
            <p className="text-2xl font-semibold text-zinc-100 tabular-nums mt-1" data-testid="profit">
              ${(totalRevenue - totalSpent).toFixed(2)}
            </p>
          </div>
        </div>

        {/* Main Content */}
        <Tabs defaultValue="browse" className="space-y-4">
          <TabsList className="surface-panel p-1 inline-flex flex-wrap">
            <TabsTrigger value="browse" data-testid="browse-tab">
              <ShoppingCart className="w-4 h-4 mr-2" />
              Source wholesale ({wholesalerProducts.length})
            </TabsTrigger>
            <TabsTrigger value="inventory" data-testid="inventory-tab">
              <Store className="w-4 h-4 mr-2" />
              My inventory ({myInventory.length})
            </TabsTrigger>
            <TabsTrigger value="orders" data-testid="orders-tab">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Orders ({salesOrders.length + purchaseOrders.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="browse">
            <div className="surface-panel p-6 space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <h2 className="text-base font-semibold text-zinc-100">Wholesaler catalog</h2>
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search wholesale products or suppliers"
                    className="pl-9 bg-zinc-900 border-zinc-800 h-9"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="wholesaler-products-grid">
                {filteredWholesaler.map((product) => (
                  <div
                    key={product.id}
                    className="product-tile p-4 flex flex-col justify-between gap-4"
                    data-testid={`wholesaler-product-${product.id}`}
                  >
                    <div>
                      <ProductImage src={product.image_url} alt={product.name} className="w-full aspect-[16/10] object-cover rounded-md mb-3" />
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-100">{product.name}</h3>
                        <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-md text-xs shrink-0">
                          {product.category}
                        </span>
                      </div>
                      <p className="text-zinc-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                      <p className="text-zinc-500 text-xs mt-2">Supplier: {product.wholesaler_name}</p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-zinc-800">
                      <div className="flex justify-between items-center">
                        <span className="text-base font-semibold text-zinc-100 tabular-nums">
                          ${Number(product.price).toFixed(2)}
                        </span>
                        <span className="text-xs text-zinc-400 tabular-nums">Available: {product.stock}</span>
                      </div>
                      <Button
                        className="w-full h-9 bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors duration-150"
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
                        {product.stock === 0 ? 'Out of stock' : 'Purchase stock'}
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </TabsContent>

          <TabsContent value="inventory">
            <div className="surface-panel p-6 space-y-6">
              <h2 className="text-base font-semibold text-zinc-100">Storefront inventory ({user.city})</h2>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="inventory-grid">
                {myInventory.map((item) => {
                  const unitProfit = Number(item.customer_price) - Number(item.wholesale_price);
                  return (
                    <div
                      key={item.id}
                      className="product-tile p-4 flex flex-col justify-between gap-4"
                      data-testid={`inventory-item-${item.id}`}
                    >
                      <div>
                        <ProductImage src={item.product_image_url} alt={item.product_name} className="w-full aspect-[16/10] object-cover rounded-md mb-3" />
                        <h3 className="text-sm font-semibold text-zinc-100">{item.product_name}</h3>
                        <p className="text-zinc-400 text-xs mt-1 line-clamp-2 leading-relaxed">
                          {item.product_description}
                        </p>
                      </div>

                      <div className="space-y-3 pt-3 border-t border-zinc-800">
                        <div className="grid grid-cols-2 gap-y-2 gap-x-4 text-xs">
                          <div>
                            <span className="text-zinc-400 block">Cost</span>
                            <span className="text-zinc-200 font-mono tabular-nums font-medium">
                              ${Number(item.wholesale_price).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-400 block">Retail price</span>
                            <span className="text-emerald-400 font-mono tabular-nums font-medium">
                              ${Number(item.customer_price).toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-400 block">Margin per unit</span>
                            <span className="text-zinc-200 font-mono tabular-nums font-medium">
                              +${unitProfit.toFixed(2)}
                            </span>
                          </div>
                          <div>
                            <span className="text-zinc-400 block">Stock</span>
                            <span className="text-zinc-200 font-mono tabular-nums font-medium">
                              {item.stock}
                            </span>
                          </div>
                        </div>

                        <div className="flex gap-2 pt-1">
                          <Button
                            size="sm"
                            variant="outline"
                            className="flex-1 h-8 border-zinc-800 bg-zinc-900 hover:bg-zinc-800 font-medium transition-colors duration-150"
                            onClick={() => setEditInventory({ ...item })}
                            data-testid={`edit-inventory-${item.id}`}
                          >
                            <Edit className="w-3.5 h-3.5 mr-1.5" />
                            Edit pricing / stock
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            className="h-8 border-zinc-800 bg-zinc-900 hover:bg-rose-950/60 hover:text-rose-300 text-zinc-400 transition-colors duration-150"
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
                  <Store className="w-8 h-8 mx-auto text-zinc-600 mb-2" />
                  <p className="text-zinc-400 text-sm">
                    No inventory yet. Purchase stock from wholesalers to begin selling.
                  </p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="orders">
            <div className="space-y-6">
              <div className="surface-panel p-6 space-y-4">
                <h2 className="text-base font-semibold text-zinc-100">Customer sales orders</h2>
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
                  <p className="text-zinc-400 text-sm py-6 text-center">No customer sales yet.</p>
                )}
              </div>

              <div className="surface-panel p-6 space-y-4">
                <h2 className="text-base font-semibold text-zinc-100">Wholesale restock purchases</h2>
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
                  <p className="text-zinc-400 text-sm py-6 text-center">No restock orders yet.</p>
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
        <DialogContent className="bg-[#111113] border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-zinc-100 font-semibold">
              Purchase {selectedProduct?.name}
            </DialogTitle>
          </DialogHeader>
          {selectedProduct && (
            <form onSubmit={handlePurchaseFromWholesaler} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-300">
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
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-300">Customer retail price ($)</Label>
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
                  className="bg-zinc-900 border-zinc-800"
                />
                <p className="text-zinc-400 text-xs">
                  Wholesale unit cost: ${Number(selectedProduct.price).toFixed(2)}
                </p>
              </div>
              <div className="border-t border-b border-zinc-800 py-3 space-y-1.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-zinc-400">Total cost</span>
                  <span className="text-zinc-100 font-mono tabular-nums">
                    ${(selectedProduct.price * (Number(purchaseForm.quantity) || 0)).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-400">Projected retail value</span>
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
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors duration-150"
                disabled={purchasing}
                data-testid="confirm-purchase-button"
              >
                {purchasing ? 'Processing...' : 'Confirm purchase'}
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
        <DialogContent className="bg-[#111113] border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-zinc-100 font-semibold">
              Edit {editInventory?.product_name}
            </DialogTitle>
          </DialogHeader>
          {editInventory && (
            <form onSubmit={handleUpdateInventory} className="space-y-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-300">Customer price ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={editInventory.customer_price}
                  onChange={(e) =>
                    setEditInventory({ ...editInventory, customer_price: e.target.value })
                  }
                  required
                  className="bg-zinc-900 border-zinc-800"
                  data-testid="edit-price-input"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-300">Stock</Label>
                <Input
                  type="number"
                  min="0"
                  value={editInventory.stock}
                  onChange={(e) => setEditInventory({ ...editInventory, stock: e.target.value })}
                  required
                  className="bg-zinc-900 border-zinc-800"
                  data-testid="edit-stock-input"
                />
              </div>
              <Button
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors duration-150"
                disabled={updatingInv}
                data-testid="update-inventory-button"
              >
                {updatingInv ? 'Updating...' : 'Save changes'}
              </Button>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default RetailerDashboard;
