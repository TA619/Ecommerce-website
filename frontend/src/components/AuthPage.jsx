import { useState } from 'react';
import { toast } from 'sonner';
import {
  Package,
  ShoppingCart,
  Store,
  LogIn,
  UserPlus,
  ShieldCheck,
  Layers,
  CheckCircle2,
} from 'lucide-react';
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
  { label: 'Wholesaler', email: 'wholesaler@supply.dev', color: 'border-sky-500/30 text-sky-300' },
  { label: 'Retailer', email: 'retailer@supply.dev', color: 'border-indigo-500/30 text-indigo-300' },
  { label: 'Customer', email: 'customer@supply.dev', color: 'border-emerald-500/30 text-emerald-300' },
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
        toast.success(`Welcome back, ${response.data.user.name}`);
        onLogin(response.data);
      } else {
        const response = await api.post('/auth/register', formData);
        toast.success('Account created successfully.');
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
    toast.info(`Loaded credentials for ${email}`);
  };

  return (
    <div className="min-h-screen flex flex-col justify-center p-4 sm:p-8">
      <div className="w-full max-w-6xl mx-auto grid lg:grid-cols-12 gap-10 items-center">
        {/* Left Value Prop */}
        <div className="lg:col-span-7 space-y-8">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-sm">
              <Layers className="w-4 h-4 text-white" />
            </div>
            <span className="text-lg font-bold text-white tracking-tight">NexusChain</span>
            <span className="px-2.5 py-0.5 rounded-full bg-white/[0.05] border border-white/10 text-slate-300 text-xs font-medium">
              Commerce Suite
            </span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-[1.12]">
              Unified Supply Chain{' '}
              <span className="block text-gradient">Commerce Platform</span>
            </h1>
            <p className="text-slate-400 text-base sm:text-lg max-w-xl leading-relaxed">
              Coordinate wholesale distribution, regional retail pricing, and customer fulfillment
              in one fast, role-aware workspace.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="surface-panel p-4 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-sky-500/10 border border-sky-500/20 flex items-center justify-center">
                <Package className="w-4 h-4 text-sky-400" />
              </div>
              <h3 className="text-white font-semibold text-sm">Wholesalers</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Publish bulk catalogs, manage SKU stock, and track incoming B2B orders.
              </p>
            </div>

            <div className="surface-panel p-4 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-indigo-500/10 border border-indigo-500/20 flex items-center justify-center">
                <Store className="w-4 h-4 text-indigo-400" />
              </div>
              <h3 className="text-white font-semibold text-sm">Retailers</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Source wholesale inventory atomically, set city pricing, and monitor margins.
              </p>
            </div>

            <div className="surface-panel p-4 space-y-2.5">
              <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center">
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
              </div>
              <h3 className="text-white font-semibold text-sm">Customers</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Discover local merchants, check out seamlessly, and track every shipment.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs text-slate-400 pt-1">
            <span className="inline-flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              End-to-end encrypted data &amp; verified receipts
            </span>
            <span className="inline-flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 text-blue-400" />
              Atomic inventory &amp; role-isolated workspaces
            </span>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5">
          <div className="surface-panel p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="text-xl font-bold text-white">
                {isLogin ? 'Sign in to your account' : 'Create your workspace account'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isLogin
                  ? 'Access your Wholesaler, Retailer, or Customer portal.'
                  : 'Register with your business or personal details.'}
              </p>
            </div>

            <Tabs
              value={isLogin ? 'login' : 'register'}
              onValueChange={(v) => setIsLogin(v === 'login')}
            >
              <TabsList className="grid w-full grid-cols-2 mb-5 bg-slate-900/90 border border-white/5">
                <TabsTrigger value="login" data-testid="login-tab">
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign In
                </TabsTrigger>
                <TabsTrigger value="register" data-testid="register-tab">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Register
                </TabsTrigger>
              </TabsList>

              <form onSubmit={handleSubmit} className="space-y-4">
                <TabsContent value="login" className="space-y-4 mt-0">
                  <div className="space-y-1.5">
                    <Label htmlFor="login-email" className="text-xs text-slate-300">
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
                      className="bg-slate-900/90 border-white/10 h-10"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="login-password" className="text-xs text-slate-300">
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
                      className="bg-slate-900/90 border-white/10 h-10"
                    />
                  </div>

                  <div className="pt-2 border-t border-white/5 space-y-2">
                    <p className="text-[11px] uppercase tracking-wider text-slate-500 font-semibold">
                      Demo Accounts (Password: Demo@1234)
                    </p>
                    <div className="grid grid-cols-3 gap-2">
                      {DEMO_ACCOUNTS.map((demo) => (
                        <button
                          key={demo.email}
                          type="button"
                          onClick={() => fillDemo(demo.email)}
                          className={`px-2.5 py-1.5 rounded-lg border text-xs font-medium bg-white/[0.02] hover:bg-white/[0.06] transition ${demo.color}`}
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
                    <Label htmlFor="register-name" className="text-xs text-slate-300">
                      Full or Business Name
                    </Label>
                    <Input
                      id="register-name"
                      data-testid="register-name-input"
                      type="text"
                      placeholder="Apex Supply Co."
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required={!isLogin}
                      className="bg-slate-900/90 border-white/10 h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="register-email" className="text-xs text-slate-300">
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
                      className="bg-slate-900/90 border-white/10 h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="register-password" className="text-xs text-slate-300">
                      Password (min 6 characters)
                    </Label>
                    <Input
                      id="register-password"
                      data-testid="register-password-input"
                      type="password"
                      minLength={6}
                      placeholder="Create a strong password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="bg-slate-900/90 border-white/10 h-10"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="register-city" className="text-xs text-slate-300">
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
                        className="bg-slate-900/90 border-white/10 h-10"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <Label htmlFor="register-role" className="text-xs text-slate-300">
                        Account Type
                      </Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value) => setFormData({ ...formData, role: value })}
                      >
                        <SelectTrigger
                          data-testid="register-role-select"
                          className="bg-slate-900/90 border-white/10 h-10"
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
                  className="w-full h-10 bg-blue-600 hover:bg-blue-500 text-white font-semibold"
                  disabled={loading}
                >
                  {loading
                    ? 'Please wait...'
                    : isLogin
                      ? 'Sign In'
                      : 'Create Account'}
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
