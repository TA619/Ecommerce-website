import { useState } from 'react';
import { toast } from 'sonner';
import {
  Package,
  ShoppingCart,
  Store,
  LogIn,
  UserPlus,
  ShieldCheck,
  Sparkles,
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
import PqcBadge from '@/components/PqcBadge';

const DEMO_ACCOUNTS = [
  { label: 'Wholesaler', email: 'wholesaler@supply.dev', color: 'border-sky-500/30 text-sky-300' },
  { label: 'Retailer (Mumbai)', email: 'retailer@supply.dev', color: 'border-violet-500/30 text-violet-300' },
  { label: 'Customer (Mumbai)', email: 'customer@supply.dev', color: 'border-emerald-500/30 text-emerald-300' },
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
        toast.success(`Signed in with ${response.data.algorithm} JWT`);
        onLogin(response.data);
      } else {
        const response = await api.post('/auth/register', formData);
        toast.success('Account created! Signed in with post-quantum JWT.');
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
    toast.info(`Loaded demo credentials for ${email}`);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 sm:p-8">
      <div className="w-full max-w-6xl grid lg:grid-cols-12 gap-8 items-center">
        {/* Left Hero */}
        <div className="lg:col-span-7 space-y-7">
          <div className="flex items-center gap-3">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-500/10 border border-blue-500/25 text-blue-300 text-xs font-semibold">
              <Sparkles className="w-3.5 h-3.5" />
              NexusChain v2.0
            </span>
            <PqcBadge />
          </div>

          <div className="space-y-3">
            <h1 className="text-4xl sm:text-5xl font-extrabold text-white tracking-tight leading-tight">
              Three-Tier Supply Chain{' '}
              <span className="block text-gradient">Quantum-Secured Commerce</span>
            </h1>
            <p className="text-slate-400 text-base sm:text-lg max-w-2xl">
              Connect wholesalers, city retailers, and end customers with atomic inventory
              controls, dual-mode checkout, and NIST FIPS 203/204 post-quantum security.
            </p>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="surface-panel p-4 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-sky-500/15 flex items-center justify-center">
                <Package className="w-5 h-5 text-sky-400" />
              </div>
              <h3 className="text-white font-semibold">Wholesalers</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Manage bulk SKUs, track retailer orders, and progress fulfillment states.
              </p>
            </div>

            <div className="surface-panel p-4 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-violet-500/15 flex items-center justify-center">
                <Store className="w-5 h-5 text-violet-400" />
              </div>
              <h3 className="text-white font-semibold">Retailers</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Source wholesale stock atomically, set city retail pricing, and monitor margins.
              </p>
            </div>

            <div className="surface-panel p-4 space-y-2">
              <div className="w-10 h-10 rounded-xl bg-emerald-500/15 flex items-center justify-center">
                <ShoppingCart className="w-5 h-5 text-emerald-400" />
              </div>
              <h3 className="text-white font-semibold">Customers</h3>
              <p className="text-slate-400 text-xs leading-relaxed">
                Shop across local cities, split multi-vendor carts, and verify PQC receipts.
              </p>
            </div>
          </div>

          <div className="surface-panel p-4 flex items-center gap-3 text-xs text-slate-300">
            <ShieldCheck className="w-5 h-5 text-emerald-400 shrink-0" />
            <span>
              Sessions are signed with <strong className="text-white font-mono">ML-DSA-65</strong>{' '}
              and order envelopes are sealed using{' '}
              <strong className="text-white font-mono">ML-KEM-768 + AES-256-GCM</strong>.
            </span>
          </div>
        </div>

        {/* Right Auth Card */}
        <div className="lg:col-span-5">
          <div className="surface-panel p-6 sm:p-8 space-y-6">
            <Tabs
              value={isLogin ? 'login' : 'register'}
              onValueChange={(v) => setIsLogin(v === 'login')}
            >
              <TabsList className="grid w-full grid-cols-2 mb-6 bg-slate-900/90">
                <TabsTrigger value="login" data-testid="login-tab">
                  <LogIn className="w-4 h-4 mr-2" />
                  Sign In
                </TabsTrigger>
                <TabsTrigger value="register" data-testid="register-tab">
                  <UserPlus className="w-4 h-4 mr-2" />
                  Create Account
                </TabsTrigger>
              </TabsList>

              <form onSubmit={handleSubmit} className="space-y-4">
                <TabsContent value="login" className="space-y-4 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="login-email">Email</Label>
                    <Input
                      id="login-email"
                      data-testid="login-email-input"
                      type="email"
                      placeholder="you@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="bg-slate-900/80 border-slate-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="login-password">Password</Label>
                    <Input
                      id="login-password"
                      data-testid="login-password-input"
                      type="password"
                      placeholder="Enter your password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="bg-slate-900/80 border-slate-700"
                    />
                  </div>

                  <div className="pt-2 space-y-2">
                    <p className="text-[11px] uppercase tracking-wider text-slate-400 font-semibold">
                      Quick Fill Demo Accounts (Password: Demo@1234)
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {DEMO_ACCOUNTS.map((demo) => (
                        <button
                          key={demo.email}
                          type="button"
                          onClick={() => fillDemo(demo.email)}
                          className={`px-2.5 py-1 rounded-lg border text-xs bg-slate-900/70 hover:bg-slate-800 transition ${demo.color}`}
                          data-testid={`demo-fill-${demo.label.split(' ')[0].toLowerCase()}`}
                        >
                          {demo.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="register" className="space-y-4 mt-0">
                  <div className="space-y-2">
                    <Label htmlFor="register-name">Full / Business Name</Label>
                    <Input
                      id="register-name"
                      data-testid="register-name-input"
                      type="text"
                      placeholder="Apex Supply Co."
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      required={!isLogin}
                      className="bg-slate-900/80 border-slate-700"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-email">Email</Label>
                    <Input
                      id="register-email"
                      data-testid="register-email-input"
                      type="email"
                      placeholder="you@company.com"
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      required
                      className="bg-slate-900/80 border-slate-700"
                    />
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="register-password">Password (min 6 chars)</Label>
                    <Input
                      id="register-password"
                      data-testid="register-password-input"
                      type="password"
                      minLength={6}
                      placeholder="Create a strong password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      className="bg-slate-900/80 border-slate-700"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div className="space-y-2">
                      <Label htmlFor="register-city">City</Label>
                      <Input
                        id="register-city"
                        data-testid="register-city-input"
                        type="text"
                        placeholder="Mumbai"
                        value={formData.city}
                        onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                        required={!isLogin}
                        className="bg-slate-900/80 border-slate-700"
                      />
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="register-role">Role</Label>
                      <Select
                        value={formData.role}
                        onValueChange={(value) => setFormData({ ...formData, role: value })}
                      >
                        <SelectTrigger
                          data-testid="register-role-select"
                          className="bg-slate-900/80 border-slate-700"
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
                  className="w-full h-11 font-semibold"
                  disabled={loading}
                >
                  {loading
                    ? 'Authenticating...'
                    : isLogin
                      ? 'Sign In'
                      : 'Create Account & Sign In'}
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
