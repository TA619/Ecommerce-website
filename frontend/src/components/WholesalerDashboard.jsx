import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { Package, ShoppingBag, Plus, Edit, Trash2, Search } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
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

const WholesalerDashboard = ({ user, onLogout, theme, onToggleTheme }) => {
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
    { id: 'products', label: 'Catalog', icon: Package, count: products.length, testId: 'products-tab' },
    { id: 'orders', label: 'Orders', icon: ShoppingBag, count: orders.length, testId: 'orders-tab' },
  ];

  return (
    <AppShell
      user={user}
      onLogout={onLogout}
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={setActiveTab}
      title="Wholesale Operations"
      subtitle="Bulk catalog and retailer fulfillment"
      theme={theme}
      onToggleTheme={onToggleTheme}
      primaryAction={
        <Button
          onClick={openCreateModal}
          size="sm"
          className="h-8 px-3 text-xs"
          data-testid="add-product-button"
        >
          <Plus className="w-3.5 h-3.5 mr-1" />
          New Product
        </Button>
      }
    >
      <div
        className="grid grid-cols-1 sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-border border border-border rounded-xl bg-card mb-8"
        data-testid="wholesaler-dashboard-title"
      >
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Active SKUs</p>
          <p className="text-2xl font-semibold text-foreground tabular-nums mt-1" data-testid="total-products-count">
            {products.length}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5 tabular-nums">
            {totalUnits.toLocaleString()} units in stock
          </p>
        </div>
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Retailer Orders</p>
          <p className="text-2xl font-semibold text-foreground tabular-nums mt-1" data-testid="total-orders-count">
            {orders.length}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">Bulk restock shipments</p>
        </div>
        <div className="p-5">
          <p className="text-xs text-muted-foreground">Wholesale Revenue</p>
          <p
            className="text-2xl font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums mt-1"
            data-testid="total-revenue"
          >
            ${totalRevenue.toFixed(2)}
          </p>
          <p className="text-xs text-muted-foreground mt-0.5">Confirmed volume</p>
        </div>
      </div>

      {activeTab === 'products' ? (
        <div className="space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-semibold text-foreground">Wholesale Catalog</h2>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <Input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search catalog..."
                className="pl-8 h-9 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5" data-testid="products-grid">
            {filteredProducts.map((product) => (
              <div
                key={product.id}
                className="minimal-card overflow-hidden flex flex-col"
                data-testid={`product-card-${product.id}`}
              >
                <ProductImage
                  src={product.image_url}
                  alt={product.name}
                  className="w-full h-44 object-cover border-b border-border"
                />

                <div className="p-4 flex-1 flex flex-col justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="text-[11px] uppercase tracking-wider text-muted-foreground">
                      {product.category}
                    </p>
                    <h3 className="text-sm font-semibold text-foreground">{product.name}</h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {product.description}
                    </p>
                  </div>

                  <div className="space-y-3 pt-2 border-t border-border">
                    <div className="flex items-baseline justify-between">
                      <span className="text-lg font-semibold text-foreground tabular-nums">
                        ${product.price.toFixed(2)}
                      </span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {product.stock} in stock
                      </span>
                    </div>

                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => handleEditProduct(product)}
                        className="flex-1 h-8 text-xs"
                        data-testid={`edit-product-${product.id}`}
                      >
                        <Edit className="w-3.5 h-3.5 mr-1.5" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleDeleteProduct(product.id)}
                        className="h-8 text-xs text-destructive hover:text-destructive"
                        data-testid={`delete-product-${product.id}`}
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {filteredProducts.length === 0 && (
            <div className="minimal-card text-center py-12" data-testid="no-products-message">
              <p className="text-muted-foreground text-sm">
                No products found. Add a SKU to start selling.
              </p>
            </div>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          <h2 className="text-base font-semibold text-foreground">Incoming Retailer Orders</h2>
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
            <div className="minimal-card text-center py-12" data-testid="no-orders-message">
              <p className="text-muted-foreground text-sm">No retailer orders yet.</p>
            </div>
          )}
        </div>
      )}

      <Dialog
        open={showAddProduct}
        onOpenChange={(open) => {
          setShowAddProduct(open);
          if (!open) {
            setEditingProduct(null);
            setProductForm(EMPTY_FORM);
          }
        }}
      >
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>
              {editingProduct ? 'Edit Wholesale Product' : 'New Wholesale Product'}
            </DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSaveProduct} className="space-y-4 pt-2">
            <div className="space-y-1.5">
              <Label>Product Name</Label>
              <Input
                placeholder="Studio Wireless Headphones"
                value={productForm.name}
                onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                required
                data-testid="product-name-input"
              />
            </div>

            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input
                placeholder="Key specifications and packaging details"
                value={productForm.description}
                onChange={(e) => setProductForm({ ...productForm, description: e.target.value })}
                required
                data-testid="product-description-input"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Category</Label>
                <Input
                  placeholder="Audio"
                  value={productForm.category}
                  onChange={(e) => setProductForm({ ...productForm, category: e.target.value })}
                  required
                  data-testid="product-category-input"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Wholesale Price ($)</Label>
                <Input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="149.00"
                  value={productForm.price}
                  onChange={(e) => setProductForm({ ...productForm, price: e.target.value })}
                  required
                  data-testid="product-price-input"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label>Available Stock</Label>
                <Input
                  type="number"
                  min="0"
                  placeholder="100"
                  value={productForm.stock}
                  onChange={(e) => setProductForm({ ...productForm, stock: e.target.value })}
                  required
                  data-testid="product-stock-input"
                />
              </div>
              <div className="space-y-1.5">
                <Label>Image URL</Label>
                <Input
                  type="url"
                  placeholder="https://images.unsplash.com/..."
                  value={productForm.image_url}
                  onChange={(e) => setProductForm({ ...productForm, image_url: e.target.value })}
                  data-testid="product-image-input"
                />
              </div>
            </div>

            <Button
              type="submit"
              disabled={saving}
              className="w-full"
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
