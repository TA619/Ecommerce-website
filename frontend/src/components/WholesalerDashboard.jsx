import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Package, ShoppingBag, Plus, Edit, Trash2, Search } from 'lucide-react';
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

const EMPTY_FORM = {
  name: '',
  description: '',
  category: '',
  price: '',
  stock: '',
  image_url: '',
};

const WholesalerDashboard = ({ user, onLogout }) => {
  const [products, setProducts] = useState([]);
  const [orders, setOrders] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [showAddProduct, setShowAddProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [productForm, setProductForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProducts();
    fetchOrders();
  }, []);

  const fetchProducts = async () => {
    try {
      const response = await api.get('/wholesaler/products');
      setProducts(response.data);
    } catch {
      toast.error('Failed to fetch products');
    }
  };

  const fetchOrders = async () => {
    try {
      const response = await api.get('/wholesaler/orders');
      setOrders(response.data);
    } catch {
      toast.error('Failed to fetch orders');
    }
  };

  const handleSaveProduct = async (e) => {
    e.preventDefault();
    setSaving(true);
    const payload = {
      name: productForm.name.trim(),
      description: productForm.description.trim(),
      category: productForm.category.trim(),
      price: Number(productForm.price),
      stock: Number(productForm.stock),
      image_url: productForm.image_url.trim(),
    };

    try {
      if (editingProduct) {
        await api.put(`/wholesaler/products/${editingProduct.id}`, payload);
        toast.success('Product updated');
      } else {
        await api.post('/wholesaler/products', payload);
        toast.success('Product added to catalog');
      }
      setShowAddProduct(false);
      setEditingProduct(null);
      setProductForm(EMPTY_FORM);
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to save product');
    } finally {
      setSaving(false);
    }
  };

  const openCreateModal = () => {
    setEditingProduct(null);
    setProductForm(EMPTY_FORM);
    setShowAddProduct(true);
  };

  const handleEditProduct = (product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      description: product.description,
      category: product.category,
      price: product.price.toString(),
      stock: product.stock.toString(),
      image_url: product.image_url,
    });
    setShowAddProduct(true);
  };

  const handleDeleteProduct = async (productId) => {
    if (!window.confirm('Delete this wholesale product?')) return;
    try {
      await api.delete(`/wholesaler/products/${productId}`);
      toast.success('Product deleted');
      fetchProducts();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to delete product');
    }
  };

  const handleUpdateOrderStatus = async (orderId, nextStatus) => {
    try {
      await api.put(`/orders/${orderId}/status`, { status: nextStatus });
      toast.success(`Order marked ${nextStatus}`);
      fetchOrders();
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Failed to update status');
    }
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );
  const totalRevenue = orders
    .filter((o) => o.status !== 'cancelled')
    .reduce((sum, order) => sum + order.total_amount, 0);
  const totalUnits = products.reduce((sum, p) => sum + p.stock, 0);

  return (
    <div className="min-h-screen">
      <Navbar user={user} onLogout={onLogout} />

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-6 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-xl font-semibold text-zinc-100" data-testid="wholesaler-dashboard-title">
              Wholesale operations
            </h1>
            <p className="text-xs text-zinc-400 mt-0.5">
              Catalog inventory and retailer fulfillment orders
            </p>
          </div>
          <Button
            onClick={openCreateModal}
            className="bg-blue-600 hover:bg-blue-500 text-white h-9 px-3.5 font-medium transition-colors duration-150"
            data-testid="add-product-button"
          >
            <Plus className="w-4 h-4 mr-1.5" />
            New product
          </Button>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Catalog SKUs</span>
            <p className="text-2xl font-semibold text-zinc-100 tabular-nums mt-1" data-testid="total-products-count">
              {products.length}
            </p>
          </div>
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Units in stock</span>
            <p className="text-2xl font-semibold text-zinc-100 tabular-nums mt-1">{totalUnits}</p>
          </div>
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Retailer orders</span>
            <p className="text-2xl font-semibold text-zinc-100 tabular-nums mt-1" data-testid="total-orders-count">
              {orders.length}
            </p>
          </div>
          <div className="surface-panel p-4">
            <span className="text-xs font-medium text-zinc-400 block">Gross revenue</span>
            <p className="text-2xl font-semibold text-emerald-400 tabular-nums mt-1" data-testid="total-revenue">
              ${totalRevenue.toFixed(2)}
            </p>
          </div>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="products" className="space-y-4">
          <TabsList className="surface-panel p-1 inline-flex">
            <TabsTrigger value="products" data-testid="products-tab">
              <Package className="w-4 h-4 mr-2" />
              Catalog ({products.length})
            </TabsTrigger>
            <TabsTrigger value="orders" data-testid="orders-tab">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Retailer orders ({orders.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <div className="surface-panel p-6 space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div className="relative flex-1 min-w-[240px] max-w-sm">
                  <Search className="w-4 h-4 text-zinc-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter catalog by name or category"
                    className="pl-9 bg-zinc-900 border-zinc-800 h-9"
                  />
                </div>
                <span className="text-xs text-zinc-400 tabular-nums">
                  {filteredProducts.length} of {products.length} products
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4" data-testid="products-grid">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="product-tile p-4 flex flex-col justify-between gap-4"
                    data-testid={`product-card-${product.id}`}
                  >
                    <div>
                      <ProductImage src={product.image_url} alt={product.name} className="w-full aspect-[16/10] object-cover rounded-md mb-3" />
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-semibold text-zinc-100 leading-snug">
                          {product.name}
                        </h3>
                        <span className="px-2 py-0.5 bg-zinc-900 border border-zinc-800 text-zinc-400 rounded-md text-xs shrink-0">
                          {product.category}
                        </span>
                      </div>
                      <p className="text-zinc-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-zinc-800">
                      <div className="flex justify-between items-center">
                        <span className="text-base font-semibold text-zinc-100 tabular-nums">
                          ${Number(product.price).toFixed(2)}
                        </span>
                        <span
                          className={`text-xs font-medium ${
                            product.stock > 10
                              ? 'text-zinc-400'
                              : product.stock > 0
                                ? 'text-amber-300'
                                : 'text-rose-400'
                          }`}
                        >
                          Stock: {product.stock}
                        </span>
                      </div>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          className="flex-1 h-8 border-zinc-800 bg-zinc-900 hover:bg-zinc-800 font-medium transition-colors duration-150"
                          onClick={() => handleEditProduct(product)}
                          data-testid={`edit-product-${product.id}`}
                        >
                          <Edit className="w-3.5 h-3.5 mr-1.5" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-8 border-zinc-800 bg-zinc-900 hover:bg-rose-950/60 hover:text-rose-300 text-zinc-400 transition-colors duration-150"
                          onClick={() => handleDeleteProduct(product.id)}
                          data-testid={`delete-product-${product.id}`}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {filteredProducts.length === 0 && (
                <div className="text-center py-12" data-testid="no-products-message">
                  <Package className="w-8 h-8 mx-auto text-zinc-600 mb-2" />
                  <p className="text-zinc-400 text-sm">No wholesale products found.</p>
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="orders">
            <div className="surface-panel p-6 space-y-4">
              <h2 className="text-base font-semibold text-zinc-100">Incoming retailer orders</h2>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4" data-testid="orders-list">
                {orders.map((order) => (
                  <OrderCard
                    key={order.id}
                    order={order}
                    partyLabel="Retailer"
                    partyName={order.buyer_name}
                    canUpdateStatus
                    onUpdateStatus={handleUpdateOrderStatus}
                  />
                ))}
              </div>
              {orders.length === 0 && (
                <div className="text-center py-12" data-testid="no-orders-message">
                  <ShoppingBag className="w-8 h-8 mx-auto text-zinc-600 mb-2" />
                  <p className="text-zinc-400 text-sm">No retailer orders yet.</p>
                </div>
              )}
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Controlled Add / Edit Product Dialog */}
      <Dialog
        open={showAddProduct}
        onOpenChange={(open) => {
          setShowAddProduct(open);
          if (!open) setEditingProduct(null);
        }}
      >
        <DialogContent className="bg-[#111113] border-zinc-800">
          <DialogHeader>
            <DialogTitle className="text-zinc-100 font-semibold">
              {editingProduct ? 'Edit wholesale product' : 'Add wholesale product'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveProduct} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-300">Product name</Label>
              <Input
                data-testid="product-name-input"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                required
                className="bg-zinc-900 border-zinc-800"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-300">Description</Label>
              <Input
                data-testid="product-description-input"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                required
                className="bg-zinc-900 border-zinc-800"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-300">Category</Label>
              <Input
                data-testid="product-category-input"
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                required
                className="bg-zinc-900 border-zinc-800"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-300">Wholesale price ($)</Label>
                <Input
                  data-testid="product-price-input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  required
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-zinc-300">Stock</Label>
                <Input
                  data-testid="product-stock-input"
                  type="number"
                  min="0"
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  required
                  className="bg-zinc-900 border-zinc-800"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs font-medium text-zinc-300">Image URL</Label>
              <Input
                data-testid="product-image-input"
                value={productForm.image_url}
                onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                required
                className="bg-zinc-900 border-zinc-800"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors duration-150"
              disabled={saving}
              data-testid="submit-product-button"
            >
              {saving ? 'Saving...' : editingProduct ? 'Update product' : 'Add product'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default WholesalerDashboard;
