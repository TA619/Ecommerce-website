import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import {
  Package,
  ShoppingBag,
  Plus,
  Edit,
  Trash2,
  Search,
  Layers,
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

const EMPTY_FORM = {
  name: '',
  description: '',
  category: '',
  price: '',
  stock: '',
  image_url: '',
};

const WholesalerDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('products');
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

  const navItems = [
    { id: 'products', label: 'Wholesale Catalog', icon: Package, count: products.length, testId: 'products-tab' },
    { id: 'orders', label: 'Retailer Orders', icon: ShoppingBag, count: orders.length, testId: 'orders-tab' },
  ];

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      title="Wholesale Operations"
      subtitle="Manage bulk SKUs, inventory levels, and retailer restock orders"
      primaryAction={
        <Button
          onClick={openCreateModal}
          size="sm"
          className="bg-blue-600 hover:bg-blue-500 text-white h-9 px-3.5"
          data-testid="add-product-button"
        >
          <Plus className="w-4 h-4 mr-1.5" />
          New Product
        </Button>
      }
    >
      {/* KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" data-testid="wholesaler-dashboard-title">
        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Catalog SKUs</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-1" data-testid="total-products-count">
              {products.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-sky-500/15 border border-sky-500/25 flex items-center justify-center">
            <Package className="w-5 h-5 text-sky-400" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Units in Stock</p>
            <p className="text-2xl font-bold text-white tabular-nums mt-1">{totalUnits}</p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
            <Layers className="w-5 h-5 text-indigo-400" />
          </div>
        </div>

        <div className="surface-panel p-5 flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-400">Retailer Orders</p>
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
            <p className="text-xs text-slate-400">Gross Revenue</p>
            <p className="text-2xl font-bold text-emerald-400 tabular-nums mt-1" data-testid="total-revenue">
              ${totalRevenue.toFixed(2)}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
            <DollarSign className="w-5 h-5 text-emerald-400" />
          </div>
        </div>
      </div>

      {activeTab === 'products' ? (
        <div className="surface-panel p-6 space-y-6">
          <div className="flex flex-wrap justify-between items-center gap-4">
            <div className="relative flex-1 min-w-[240px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalog by name or category..."
                className="pl-9 bg-black/30 border-white/10 h-10"
              />
            </div>
            <span className="text-xs text-slate-400 tabular-nums">
              Showing {filteredProducts.length} of {products.length} products
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="products-grid">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="product-tile group overflow-hidden flex flex-col justify-between"
                data-testid={`product-card-${product.id}`}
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
                    <h3 className="text-base font-semibold text-white leading-snug">
                      {product.name}
                    </h3>
                    <p className="text-slate-400 text-xs line-clamp-2 leading-relaxed">
                      {product.description}
                    </p>
                  </div>
                </div>

                <div className="px-4 pb-4 pt-3 border-t border-white/[0.06] space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-xl font-bold text-white tabular-nums">
                      ${Number(product.price).toFixed(2)}
                    </span>
                    <span
                      className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                        product.stock > 10
                          ? 'bg-emerald-500/15 text-emerald-300'
                          : product.stock > 0
                            ? 'bg-amber-500/15 text-amber-300'
                            : 'bg-rose-500/15 text-rose-300'
                      }`}
                    >
                      Stock: {product.stock}
                    </span>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 border-white/10 bg-white/[0.03] hover:bg-white/[0.08]"
                      onClick={() => handleEditProduct(product)}
                      data-testid={`edit-product-${product.id}`}
                    >
                      <Edit className="w-3.5 h-3.5 mr-1.5" />
                      Edit
                    </Button>
                    <Button
                      size="sm"
                      variant="destructive"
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
              <Package className="w-10 h-10 mx-auto text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm">No wholesale products match your search.</p>
            </div>
          )}
        </div>
      ) : (
        <div className="surface-panel p-6 space-y-4">
          <h2 className="text-lg font-semibold text-white">Incoming Retailer Orders</h2>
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
              <ShoppingBag className="w-10 h-10 mx-auto text-slate-600 mb-3" />
              <p className="text-slate-400 text-sm">No retailer orders yet.</p>
            </div>
          )}
        </div>
      )}

      {/* Controlled Add / Edit Product Dialog */}
      <Dialog
        open={showAddProduct}
        onOpenChange={(open) => {
          setShowAddProduct(open);
          if (!open) setEditingProduct(null);
        }}
      >
        <DialogContent className="bg-[#0d121e] border-white/10">
          <DialogHeader>
            <DialogTitle className="text-white">
              {editingProduct ? 'Edit Wholesale Product' : 'Add Wholesale Product'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveProduct} className="space-y-4">
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Product Name</Label>
              <Input
                data-testid="product-name-input"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                required
                className="bg-black/30 border-white/10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Description</Label>
              <Input
                data-testid="product-description-input"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                required
                className="bg-black/30 border-white/10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Category</Label>
              <Input
                data-testid="product-category-input"
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                required
                className="bg-black/30 border-white/10"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Wholesale Price ($)</Label>
                <Input
                  data-testid="product-price-input"
                  type="number"
                  step="0.01"
                  min="0.01"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  required
                  className="bg-black/30 border-white/10"
                />
              </div>
              <div className="space-y-1.5">
                <Label className="text-xs text-slate-300">Stock</Label>
                <Input
                  data-testid="product-stock-input"
                  type="number"
                  min="0"
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  required
                  className="bg-black/30 border-white/10"
                />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Image URL</Label>
              <Input
                data-testid="product-image-input"
                value={productForm.image_url}
                onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                required
                className="bg-black/30 border-white/10"
              />
            </div>
            <Button
              type="submit"
              className="w-full bg-blue-600 hover:bg-blue-500 text-white"
              disabled={saving}
              data-testid="submit-product-button"
            >
              {saving ? 'Saving...' : editingProduct ? 'Update Product' : 'Add Product'}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </AppShell>
  );
};

export default WholesalerDashboard;
