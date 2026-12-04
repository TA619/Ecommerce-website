import { useState, useEffect } from 'react';
import '@/App.css';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster, toast } from 'sonner';
import api from '@/lib/api';
import AuthPage from '@/components/AuthPage';
import WholesalerDashboard from '@/components/WholesalerDashboard';
import RetailerDashboard from '@/components/RetailerDashboard';
import CustomerDashboard from '@/components/CustomerDashboard';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const restoreSession = async () => {
      const token = localStorage.getItem('pqc_token');
      const savedUser = localStorage.getItem('user');
      if (token && savedUser) {
        try {
          const res = await api.get('/auth/me');
          setUser(res.data);
          localStorage.setItem('user', JSON.stringify(res.data));
        } catch {
          localStorage.removeItem('pqc_token');
          localStorage.removeItem('user');
          setUser(null);
        }
      }
      setLoading(false);
    };

    restoreSession();

    const handleExpired = () => {
      setUser(null);
      toast.error('Session expired. Please login again.');
    };
    window.addEventListener('auth:expired', handleExpired);
    return () => window.removeEventListener('auth:expired', handleExpired);
  }, []);

  const handleLogin = (authResponse) => {
    localStorage.setItem('pqc_token', authResponse.access_token);
    localStorage.setItem('user', JSON.stringify(authResponse.user));
    setUser(authResponse.user);
  };

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('pqc_token');
    localStorage.removeItem('user');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="surface-panel px-8 py-5 text-slate-200 font-medium">
          Verifying post-quantum session...
        </div>
      </div>
    );
  }

  const homePath = user
    ? user.role === 'wholesaler'
      ? '/wholesaler'
      : user.role === 'retailer'
        ? '/retailer'
        : '/customer'
    : '/';

  return (
    <div className="min-h-screen">
      <Toaster position="top-right" richColors theme="dark" />
      <BrowserRouter>
        <Routes>
          <Route
            path="/"
            element={user ? <Navigate to={homePath} replace /> : <AuthPage onLogin={handleLogin} />}
          />
          <Route
            path="/wholesaler"
            element={
              user && user.role === 'wholesaler' ? (
                <WholesalerDashboard user={user} onLogout={handleLogout} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/retailer"
            element={
              user && user.role === 'retailer' ? (
                <RetailerDashboard user={user} onLogout={handleLogout} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
          <Route
            path="/customer"
            element={
              user && user.role === 'customer' ? (
                <CustomerDashboard user={user} onLogout={handleLogout} />
              ) : (
                <Navigate to="/" replace />
              )
            }
          />
        </Routes>
      </BrowserRouter>
    </div>
  );
}

export default App;
