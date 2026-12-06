import { useState } from 'react';
import { toast } from 'sonner';
import {
  Package,
  ShoppingCart,
  Store,
  LogIn,
  UserPlus,
  Layers,
  ArrowRight,
  CheckCircle2,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const DEMO_ACCOUNTS = [
  { label: 'Wholesaler', sub: 'Apex Global', email: 'wholesaler@supply.dev', icon: Package },
  { label: 'Retailer', sub: 'Metro Mart', email: 'retailer@supply.dev', icon: Store },
  { label: 'Customer', sub: 'Aarav · Mumbai', email: 'customer@supply.dev', icon: ShoppingCart },
];

const ROLES = [
  { id: 'customer', label: 'Customer', icon: ShoppingCart },
  { id: 'retailer', label: 'Retailer', icon: Store },
  { id: 'wholesaler', label: 'Wholesaler', icon: Package },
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
        toast.success('Account created successfully');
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
    <div className="min-h-screen grid lg:grid-cols-12 bg-[#F6F5F2]">
      {/* Left Dark Obsidian Editorial Showcase */}
      <div className="lg:col-span-6 bg-[#111215] text-white p-8 sm:p-12 lg:p-16 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-lg bg-white text-zinc-950 flex items-center justify-center">
            <Layers className="w-4 h-4" />
          </div>
          <span className="text-base font-semibold tracking-tight">NexusChain</span>
        </div>

        <div className="space-y-8 my-10">
          <div className="space-y-4">
            <span className="inline-block px-3 py-1 rounded-full bg-white/10 text-zinc-200 text-xs font-medium">
              Supply Chain Commerce
            </span>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.08] text-white">
              From factory floor to local doorstep.
            </h1>
            <p className="text-zinc-400 text-base max-w-md leading-relaxed">
              Manage wholesale catalogs, city-level retail pricing, and multi-merchant customer
              orders in one connected system.
            </p>
          </div>

          <div className="border-t border-white/10 pt-6 space-y-4">
            <div className="flex items-center justify-between text-sm py-2 border-b border-white/[0.07]">
              <span className="flex items-center gap-3 text-zinc-300">
                <Package className="w-4 h-4 text-amber-400" />
                Tier 1 · Wholesale Catalog
              </span>
              <span className="font-mono text-xs text-zinc-400">Bulk SKUs &amp; Stock</span>
            </div>
            <div className="flex items-center justify-between text-sm py-2 border-b border-white/[0.07]">
              <span className="flex items-center gap-3 text-zinc-300">
                <Store className="w-4 h-4 text-teal-400" />
                Tier 2 · Regional Retailers
              </span>
              <span className="font-mono text-xs text-emerald-400">Live Margins</span>
            </div>
            <div className="flex items-center justify-between text-sm py-2">
              <span className="flex items-center gap-3 text-zinc-300">
                <ShoppingCart className="w-4 h-4 text-emerald-400" />
                Tier 3 · Customer Storefront
              </span>
              <span className="font-mono text-xs text-zinc-400">Instant or Stripe</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs text-zinc-400">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          Atomic inventory updates · Multi-retailer order splitting
        </div>
      </div>

      {/* Right Crisp White Auth Form */}
      <div className="lg:col-span-6 bg-white flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md space-y-6">
          <div>
            <h2 className="text-2xl font-semibold text-zinc-950 tracking-tight">
              {isLogin ? 'Sign in to your account' : 'Create your account'}
            </h2>
            <p className="text-sm text-zinc-500 mt-1">
              {isLogin
                ? 'Enter your credentials or pick a demo role below.'
                : 'Register as a Customer, Retailer, or Wholesaler.'}
            </p>
          </div>

          <Tabs
            value={isLogin ? 'login' : 'register'}
            onValueChange={(v) => setIsLogin(v === 'login')}
          >
            <TabsList className="grid w-full grid-cols-2 mb-6 bg-[#F3F1EC] p-1 rounded-lg">
              <TabsTrigger
                value="login"
                data-testid="login-tab"
                className="data-[state=active]:bg-white data-[state=active]:text-zinc-950 data-[state=active]:shadow-sm"
              >
                <LogIn className="w-4 h-4 mr-2" />
                Sign In
              </TabsTrigger>
              <TabsTrigger
                value="register"
                data-testid="register-tab"
                className="data-[state=active]:bg-white data-[state=active]:text-zinc-950 data-[state=active]:shadow-sm"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Register
              </TabsTrigger>
            </TabsList>

            <form onSubmit={handleSubmit} className="space-y-4">
              <TabsContent value="login" className="space-y-4 mt-0">
                <div className="space-y-1.5">
                  <Label htmlFor="login-email" className="text-xs font-medium text-zinc-700">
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
                    className="bg-white border-zinc-300 text-zinc-950 h-10"
                  />
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="login-password" className="text-xs font-medium text-zinc-700">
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
                    className="bg-white border-zinc-300 text-zinc-950 h-10"
                  />
                </div>

                <div className="pt-4 border-t border-zinc-200 space-y-2.5">
                  <div className="flex items-center justify-between text-xs text-zinc-500">
                    <span className="font-medium">Quick-fill demo accounts</span>
                    <span className="font-mono text-[11px]">Demo@1234</span>
                  </div>
                  <div className="grid gap-2">
                    {DEMO_ACCOUNTS.map((demo) => {
                      const Icon = demo.icon;
                      return (
                        <button
                          key={demo.email}
                          type="button"
                          onClick={() => fillDemo(demo.email)}
                          className="flex items-center justify-between px-3.5 py-2.5 rounded-lg border border-zinc-200 bg-[#FAF9F6] hover:bg-[#F3F1EC] hover:border-zinc-300 transition text-left"
                          data-testid={`demo-fill-${demo.label.toLowerCase()}`}
                        >
                          <span className="flex items-center gap-3">
                            <Icon className="w-4 h-4 text-zinc-700" />
                            <span>
                              <span className="text-xs font-semibold text-zinc-900 block">
                                {demo.label}
                              </span>
                              <span className="text-[11px] text-zinc-500">{demo.sub}</span>
                            </span>
                          </span>
                          <ArrowRight className="w-3.5 h-3.5 text-zinc-400" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="register" className="space-y-4 mt-0">
                <div className="space-y-1.5">
                  <Label className="text-xs font-medium text-zinc-700">Account Role</Label>
                  <div className="grid grid-cols-3 gap-2" data-testid="register-role-select">
                    {ROLES.map((r) => {
                      const Icon = r.icon;
                      const active = formData.role === r.id;
                      return (
                        <button
                          key={r.id}
                          type="button"
                          onClick={() => setFormData({ ...formData, role: r.id })}
                          data-testid={`role-${r.id}`}
                          className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-lg border text-xs font-medium transition ${
                            active
                              ? 'bg-zinc-900 border-zinc-900 text-white'
                              : 'bg-[#FAF9F6] border-zinc-200 text-zinc-600 hover:border-zinc-300'
                          }`}
                        >
                          <Icon className="w-4 h-4" />
                          {r.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-name" className="text-xs font-medium text-zinc-700">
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
                    className="bg-white border-zinc-300 text-zinc-950 h-10"
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="register-email" className="text-xs font-medium text-zinc-700">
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
                    className="bg-white border-zinc-300 text-zinc-950 h-10"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="register-password" className="text-xs font-medium text-zinc-700">
                      Password
                    </Label>
                    <Input
                      id="register-password"
                      data-testid="register-password-input"
                      type="password"
                      minLength={6}
                      placeholder="Min 6 chars"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="bg-white border-zinc-300 text-zinc-950 h-10"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <Label htmlFor="register-city" className="text-xs font-medium text-zinc-700">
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
                      className="bg-white border-zinc-300 text-zinc-950 h-10"
                    />
                  </div>
                </div>
              </TabsContent>

              <Button
                type="submit"
                data-testid="auth-submit-button"
                className="w-full h-10 bg-zinc-900 hover:bg-zinc-800 text-white font-semibold"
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
  );
};

export default AuthPage;
