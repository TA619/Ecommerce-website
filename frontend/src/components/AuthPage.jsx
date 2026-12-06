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
  ShieldCheck,
  TrendingUp,
} from 'lucide-react';
import api from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';

const DEMO_ACCOUNTS = [
  {
    label: 'Wholesaler',
    sub: 'Apex Global · Mumbai',
    email: 'wholesaler@supply.dev',
    icon: Package,
    accent: 'text-sky-400 border-sky-500/25 hover:border-sky-500/50',
  },
  {
    label: 'Retailer',
    sub: 'Metro Mart · Mumbai',
    email: 'retailer@supply.dev',
    icon: Store,
    accent: 'text-indigo-400 border-indigo-500/25 hover:border-indigo-500/50',
  },
  {
    label: 'Customer',
    sub: 'Aarav · Mumbai',
    email: 'customer@supply.dev',
    icon: ShoppingCart,
    accent: 'text-emerald-400 border-emerald-500/25 hover:border-emerald-500/50',
  },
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
    <div className="min-h-screen bg-[#070a11] bg-dot-grid flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-6xl grid lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        {/* Left Showcase */}
        <div className="lg:col-span-7 space-y-7">
          <div className="inline-flex items-center gap-3 px-3 py-1.5 rounded-full bg-white/[0.04] border border-white/10">
            <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
              <Layers className="w-3.5 h-3.5 text-white" />
            </div>
            <span className="text-sm font-semibold text-white">NexusChain</span>
            <span className="text-xs text-slate-400">· Supply Chain Commerce</span>
          </div>

          <div className="space-y-4">
            <h1 className="text-4xl sm:text-5xl font-bold tracking-tight leading-[1.1] hero-accent-text">
              One connected pipeline from factory to doorstep.
            </h1>
            <p className="text-slate-400 text-base sm:text-lg max-w-2xl leading-relaxed">
              Coordinate bulk wholesale catalogs, city-level retail storefronts, and instant
              multi-merchant customer checkouts in real time.
            </p>
          </div>

          {/* Interactive-style 3-Tier Supply Flow Preview */}
          <div className="surface-panel p-5 space-y-4">
            <div className="flex items-center justify-between text-xs text-slate-400">
              <span className="font-medium text-slate-200 flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-blue-400" />
                Live Supply Chain Architecture
              </span>
              <span className="flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Verified Fulfillment
              </span>
            </div>

            <div className="grid sm:grid-cols-3 gap-3 items-stretch">
              <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-2 relative">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-sky-500/15 border border-sky-500/25 flex items-center justify-center">
                    <Package className="w-4 h-4 text-sky-400" />
                  </div>
                  <span className="text-[11px] font-mono text-sky-300">Tier 1</span>
                </div>
                <h3 className="text-sm font-semibold text-white">Wholesaler</h3>
                <p className="text-xs text-slate-400">
                  Sets bulk pricing &amp; dispatches B2B inventory.
                </p>
                <div className="pt-1 text-xs font-mono text-slate-300">e.g. $75.00 / unit</div>
              </div>

              <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500/15 border border-indigo-500/25 flex items-center justify-center">
                    <Store className="w-4 h-4 text-indigo-400" />
                  </div>
                  <span className="text-[11px] font-mono text-indigo-300">Tier 2</span>
                </div>
                <h3 className="text-sm font-semibold text-white">Retailer</h3>
                <p className="text-xs text-slate-400">
                  Procures stock atomically &amp; sets local margin.
                </p>
                <div className="pt-1 text-xs font-mono text-emerald-400">+35%–58% margin</div>
              </div>

              <div className="rounded-xl bg-white/[0.03] border border-white/[0.08] p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/15 border border-emerald-500/25 flex items-center justify-center">
                    <ShoppingCart className="w-4 h-4 text-emerald-400" />
                  </div>
                  <span className="text-[11px] font-mono text-emerald-300">Tier 3</span>
                </div>
                <h3 className="text-sm font-semibold text-white">Customer</h3>
                <p className="text-xs text-slate-400">
                  Shops by city, splits carts &amp; verifies receipts.
                </p>
                <div className="pt-1 text-xs font-mono text-slate-300">Instant or Stripe</div>
              </div>
            </div>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5">
          <div className="surface-panel p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-white">
                {isLogin ? 'Sign in to NexusChain' : 'Create your account'}
              </h2>
              <p className="text-xs text-slate-400 mt-1">
                {isLogin
                  ? 'Access your wholesale, retail, or marketplace portal.'
                  : 'Choose your role to get started immediately.'}
              </p>
            </div>

            <Tabs
              value={isLogin ? 'login' : 'register'}
              onValueChange={(v) => setIsLogin(v === 'login')}
            >
              <TabsList className="grid w-full grid-cols-2 mb-5 bg-black/30 border border-white/10 p-1">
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
                      className="bg-black/30 border-white/10 h-10"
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
                      className="bg-black/30 border-white/10 h-10"
                    />
                  </div>

                  <div className="pt-3 border-t border-white/10 space-y-2.5">
                    <div className="flex items-center justify-between text-xs text-slate-400">
                      <span>Quick-fill demo account</span>
                      <span className="font-mono text-[11px] text-slate-500">Demo@1234</span>
                    </div>
                    <div className="grid gap-2">
                      {DEMO_ACCOUNTS.map((demo) => {
                        const Icon = demo.icon;
                        return (
                          <button
                            key={demo.email}
                            type="button"
                            onClick={() => fillDemo(demo.email)}
                            className={`flex items-center justify-between px-3 py-2 rounded-xl border bg-white/[0.02] hover:bg-white/[0.06] transition text-left ${demo.accent}`}
                            data-testid={`demo-fill-${demo.label.toLowerCase()}`}
                          >
                            <span className="flex items-center gap-2.5">
                              <Icon className="w-4 h-4" />
                              <span>
                                <span className="text-xs font-semibold text-white block">
                                  {demo.label}
                                </span>
                                <span className="text-[11px] text-slate-400">{demo.sub}</span>
                              </span>
                            </span>
                            <ArrowRight className="w-3.5 h-3.5 text-slate-500" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="register" className="space-y-4 mt-0">
                  <div className="space-y-1.5">
                    <Label className="text-xs text-slate-300">Select Account Role</Label>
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
                            className={`flex flex-col items-center gap-1 py-2.5 px-2 rounded-xl border text-xs font-medium transition ${
                              active
                                ? 'bg-blue-600/20 border-blue-500 text-white'
                                : 'bg-black/25 border-white/10 text-slate-400 hover:text-white'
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
                      className="bg-black/30 border-white/10 h-10"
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
                      className="bg-black/30 border-white/10 h-10"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-1.5">
                      <Label htmlFor="register-password" className="text-xs text-slate-300">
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
                        className="bg-black/30 border-white/10 h-10"
                      />
                    </div>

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
                        className="bg-black/30 border-white/10 h-10"
                      />
                    </div>
                  </div>
                </TabsContent>

                <Button
                  type="submit"
                  data-testid="auth-submit-button"
                  className="w-full h-10 bg-blue-600 hover:bg-blue-500 text-white font-semibold shadow-md shadow-blue-600/20"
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
