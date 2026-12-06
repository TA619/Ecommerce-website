import { useState } from 'react';
import { toast } from 'sonner';
import { Package, ShoppingCart, Store, LogIn, UserPlus, Layers } from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const DEMO_ACCOUNTS = [
  { label: 'Wholesaler', email: 'wholesaler@supply.dev' },
  { label: 'Retailer', email: 'retailer@supply.dev' },
  { label: 'Customer', email: 'customer@supply.dev' },
];

const AuthPage = ({ onLogin }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    name: '',
    role: 'customer',
    city: '',
  });
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (isLogin) {
        const response = await api.post('/auth/login', {
          email: formData.email,
          password: formData.password,
        });
        toast.success(`Signed in as ${response.data.user.name}`);
        onLogin(response.data);
      } else {
        const response = await api.post('/auth/register', formData);
        toast.success('Account created');
        onLogin(response.data);
      }
    } catch (error) {
      toast.error(error.response?.data?.detail || 'Authentication failed');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (email) => {
    setIsLogin(true);
    setFormData((prev) => ({ ...prev, email, password: 'Demo@1234' }));
    toast.info(`Loaded ${email}`);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center p-4 sm:p-8">
      <div className="w-full max-w-5xl mx-auto grid lg:grid-cols-12 gap-8 items-start lg:items-center">
        {/* Left Product Overview */}
        <div className="lg:col-span-6 space-y-6">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-md bg-blue-600 flex items-center justify-center">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <span className="text-base font-semibold text-zinc-100">NexusChain</span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-4xl font-semibold text-zinc-100 leading-tight">
              Supply chain inventory and order workspace
            </h1>
            <p className="text-zinc-400 text-sm sm:text-base max-w-lg leading-relaxed">
              Manage wholesale catalogs, regional retail margins, and customer order fulfillment
              from a single system.
            </p>
          </div>

          <div className="border-t border-zinc-800 pt-6 space-y-4">
            <div className="flex items-start gap-3">
              <Package className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-zinc-200 font-medium text-sm">Wholesalers</h3>
                <p className="text-zinc-400 text-xs mt-0.5">
                  Maintain bulk SKUs, track unit inventory, and ship retailer restock orders.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <Store className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-zinc-200 font-medium text-sm">Retailers</h3>
                <p className="text-zinc-400 text-xs mt-0.5">
                  Procure wholesale stock, set local retail pricing, and fulfill buyer orders.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShoppingCart className="w-4 h-4 text-zinc-400 mt-0.5 shrink-0" />
              <div>
                <h3 className="text-zinc-200 font-medium text-sm">Customers</h3>
                <p className="text-zinc-400 text-xs mt-0.5">
                  Browse city storefronts, check out across retailers, and verify order receipts.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Panel */}
        <div className="lg:col-span-6">
          <div className="surface-panel p-6 space-y-6">
            <div>
              <h2 className="text-lg font-semibold text-zinc-100">
                {isLogin ? 'Sign in' : 'Create account'}
              </h2>
              <p className="text-xs text-zinc-400 mt-1">
                {isLogin
                  ? 'Enter your credentials to open your workspace.'
                  : 'Set up a wholesaler, retailer, or customer account.'}
              </p>
            </div>

            <Tabs
              value={isLogin ? 'login' : 'register'}
              onValueChange={(v) => setIsLogin(v === 'login')}
            >
              <TabsList className="grid w-full grid-cols-2 mb-5 bg-zinc-900 border border-zinc-800">
                <TabsTrigger value="login" data-testid="login-tab">
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign in
                </TabsTrigger>
                <TabsTrigger value="register" data-testid="register-tab">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Register
                </TabsTrigger>
              </TabsList>

              <form onSubmit={handleSubmit} className="space-y-4">
                <TabsContent value="login" className="space-y-4 mt-0">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email" className="text-xs font-medium text-zinc-300">
                      Email address
                    </Label>
                    <Input
                      id="login-email"
                      data-testid="login-email-input"
                      type="email"
                      placeholder="you@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="bg-zinc-900 border-zinc-800 h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password" className="text-xs font-medium text-zinc-300">
                      Password
                    </Label>
                    <Input
                      id="login-password"
                      data-testid="login-password-input"
                      type="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="bg-zinc-900 border-zinc-800 h-10"
                    />
                  </div>

                  <div className="pt-3 border-t border-zinc-800 space-y-2">
                    <p className="text-xs font-medium text-zinc-400">
                      Demo accounts (password: Demo@1234)
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {DEMO_ACCOUNTS.map((demo) => (
                        <button
                          key={demo.email}
                          type="button"
                          onClick={() => fillDemo(demo.email)}
                          className="px-2.5 py-1.5 rounded-md border border-zinc-800 text-xs font-medium text-zinc-300 bg-zinc-900 hover:bg-zinc-800 transition-colors duration-150"
                          data-testid={`demo-fill-${demo.label.toLowerCase()}`}
                        >
                          {demo.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="register" className="space-y-4 mt-0">
                  <div className="space-y-1.5">
                    <Label htmlFor="register-name" className="text-xs font-medium text-zinc-300">
                      Full or business name
                    </Label>
                    <Input
                      id="register-name"
                      data-testid="register-name-input"
                      type="text"
                      placeholder="Apex Supply Co."
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required={!isLogin}
                      className="bg-zinc-900 border-zinc-800 h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="register-email" className="text-xs font-medium text-zinc-300">
                      Email address
                    </Label>
                    <Input
                      id="register-email"
                      data-testid="register-email-input"
                      type="email"
                      placeholder="you@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="bg-zinc-900 border-zinc-800 h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="register-password" className="text-xs font-medium text-zinc-300">
                      Password (min 6 characters)
                    </Label>
                    <Input
                      id="register-password"
                      data-testid="register-password-input"
                      type="password"
                      minLength={6}
                      placeholder="Create a password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="bg-zinc-900 border-zinc-800 h-10"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="register-city" className="text-xs font-medium text-zinc-300">
                        City
                      </Label>
                      <Input
                        id="register-city"
                        data-testid="register-city-input"
                        type="text"
                        placeholder="Mumbai"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        required={!isLogin}
                        className="bg-zinc-900 border-zinc-800 h-10"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="register-role" className="text-xs font-medium text-zinc-300">
                        Account type
                      </Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value) => setFormData({ ...formData, role: value })}
                      >
                        <SelectTrigger
                          data-testid="register-role-select"
                          className="bg-zinc-900 border-zinc-800 h-10"
                        >
                          <SelectValue placeholder="Select role" />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="customer" data-testid="role-customer">
                            Customer
                          </SelectItem>
                          <SelectItem value="retailer" data-testid="role-retailer">
                            Retailer
                          </SelectItem>
                          <SelectItem value="wholesaler" data-testid="role-wholesaler">
                            Wholesaler
                          </SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </TabsContent>

                <Button
                  type="submit"
                  data-testid="auth-submit-button"
                  className="w-full h-10 bg-blue-600 hover:bg-blue-500 text-white font-medium transition-colors duration-150"
                  disabled={loading}
                >
                  {loading
                    ? 'Signing in...'
                    : isLogin
                      ? 'Sign in'
                      : 'Create account'}
                </Button>
              </form>
            </Tabs>
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthPage;
