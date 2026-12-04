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
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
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

      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-7 space-y-7">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-white tracking-tight" data-testid="wholesaler-dashboard-title">
              Wholesale Operations
            </h1>
            <p className="text-sm text-slate-400 mt-0.5">
              Manage your bulk catalog, stock availability, and retailer orders.
            </p>
          </div>
          <Button onClick={openCreateModal} className="bg-blue-600 hover:bg-blue-500 text-white" data-testid="add-product-button">
            <Plus className="w-4 h-4 mr-2" />
            New Product
          </Button>
        </div>

        {/* KPIs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Catalog SKUs
              </CardTitle>
              <Package className="w-4 h-4 text-sky-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white tabular-nums" data-testid="total-products-count">
                {products.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Active wholesale listings</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Units in Stock
              </CardTitle>
              <Layers className="w-4 h-4 text-indigo-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white tabular-nums">{totalUnits}</p>
              <p className="text-xs text-slate-500 mt-1">Available across all SKUs</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Retailer Orders
              </CardTitle>
              <ShoppingBag className="w-4 h-4 text-blue-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-white tabular-nums" data-testid="total-orders-count">
                {orders.length}
              </p>
              <p className="text-xs text-slate-500 mt-1">Total B2B restock orders</p>
            </CardContent>
          </Card>

          <Card className="surface-panel border-white/10">
            <CardHeader className="pb-2 flex flex-row items-center justify-between">
              <CardTitle className="text-slate-400 text-xs font-medium uppercase tracking-wider">
                Gross Revenue
              </CardTitle>
              <DollarSign className="w-4 h-4 text-emerald-400" />
            </CardHeader>
            <CardContent>
              <p className="text-2xl font-bold text-emerald-400 tabular-nums" data-testid="total-revenue">
                ${totalRevenue.toFixed(2)}
              </p>
              <p className="text-xs text-slate-500 mt-1">Confirmed &amp; fulfilled sales</p>
            </CardContent>
          </Card>
        </div>

        {/* Tabs */}
        <Tabs defaultValue="products" className="space-y-5">
          <TabsList className="surface-panel p-1 inline-flex">
            <TabsTrigger value="products" data-testid="products-tab">
              <Package className="w-4 h-4 mr-2" />
              Catalog ({products.length})
            </TabsTrigger>
            <TabsTrigger value="orders" data-testid="orders-tab">
              <ShoppingBag className="w-4 h-4 mr-2" />
              Retailer Orders ({orders.length})
            </TabsTrigger>
          </TabsList>

          <TabsContent value="products">
            <div className="surface-panel p-6 space-y-6">
              <div className="flex flex-wrap justify-between items-center gap-4">
                <div className="relative flex-1 min-w-[240px] max-w-sm">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <Input
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Filter catalog by name or category..."
                    className="pl-9 bg-slate-900/90 border-white/10 h-10"
                  />
                </div>
                <span className="text-xs text-slate-400">
                  Showing {filteredProducts.length} of {products.length} products
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="products-grid">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="product-tile p-4 flex flex-col justify-between gap-4"
                    data-testid={`product-card-${product.id}`}
                  >
                    <div>
                      <ProductImage
                        src={product.image_url}
                        alt={product.name}
                        className="w-full aspect-[16/10] object-cover rounded-lg mb-3.5"
                      />
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-base font-semibold text-white leading-snug">
                          {product.name}
                        </h3>
                        <span className="px-2 py-0.5 bg-white/[0.06] border border-white/10 text-slate-300 rounded-md text-[11px] shrink-0">
                          {product.category}
                        </span>
                      </div>
                      <p className="text-slate-400 text-xs mt-1.5 line-clamp-2 leading-relaxed">
                        {product.description}
                      </p>
                    </div>

                    <div className="space-y-3 pt-3 border-t border-white/10">
                      <div className="flex justify-between items-center">
                        <span className="text-lg font-bold text-white tabular-nums">
                          ${Number(product.price).toFixed(2)}
                        </span>
                        <span
                          className={`text-xs font-medium px-2.5 py-0.5 rounded-full ${
                            product.stock > 10
                              ? 'bg-emerald-500/10 text-emerald-300'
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
          </TabsContent>

          <TabsContent value="orders">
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
                    accentClass="text-sky-400"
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
                className="bg-slate-900 border-white/10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Description</Label>
              <Input
                data-testid="product-description-input"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                required
                className="bg-slate-900 border-white/10"
              />
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs text-slate-300">Category</Label>
              <Input
                data-testid="product-category-input"
                value={productForm.category}
                onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                required
                className="bg-slate-900 border-white/10"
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
                  className="bg-slate-900 border-white/10"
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
                  className="bg-slate-900 border-white/10"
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
                className="bg-slate-900 border-white/10"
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
    </div>
  );
};

export default WholesalerDashboard;
