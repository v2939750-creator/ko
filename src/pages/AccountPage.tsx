import React, { useCallback, useEffect, useState } from 'react';
import { Heart, Lock, LogOut, MapPin, Package, Plus, Trash2 } from 'lucide-react';
import { SafeProductImage } from '../components/ZevrnLogo';
import { useStore } from '../context/StoreContext';
import { apiRequest, setAdminToken, setCustomerToken } from '../lib/api';
import { canRequestCancellation, canRequestReturn, formatINR } from '../lib/commerce';
import { removeWishlistItem } from '../lib/firebase';
import type { Address, Order, User } from '../types/store';

export function AccountPage({ defaultTab = 'orders' }: { defaultTab?: 'orders' | 'addresses' | 'wishlist' }) {
  const { user, setUser, firebaseUser, signInWithGoogle, wishlistItems, logout, navigate, notify } = useStore();
  const [authTab, setAuthTab] = useState<'login' | 'register' | 'reset' | 'admin'>('login');
  const [activeTab, setActiveTab] = useState<'orders' | 'addresses' | 'wishlist'>(defaultTab);

  useEffect(() => {
    setActiveTab(defaultTab);
  }, [defaultTab]);

  // Auth form states
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [resetRequested, setResetRequested] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);

  // Admin Sign In states
  const [adminStatusLoading, setAdminStatusLoading] = useState(false);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [adminAuthenticated, setAdminAuthenticated] = useState(false);
  const [adminPasscode, setAdminPasscode] = useState('');

  // Customer data
  const [orders, setOrders] = useState<Order[]>([]);
  const [addresses, setAddresses] = useState<Address[]>([]);
  const [showAddAddress, setShowAddAddress] = useState(false);
  const [newAddr, setNewAddr] = useState<Address>({
    fullName: '',
    phone: '',
    email: '',
    street: '',
    city: '',
    state: '',
    pinCode: '',
    isDefault: true,
  });

  const [returnTarget, setReturnTarget] = useState<string | null>(null);
  const [returnReason, setReturnReason] = useState('');

  const loadAccountData = useCallback(async () => {
    if (!user) return;
    try {
      const [oRes, aRes] = await Promise.all([
        apiRequest<{ orders: Order[] }>('/api/orders/mine'),
        apiRequest<{ addresses: Address[] }>('/api/account/addresses'),
      ]);
      setOrders(oRes.orders);
      setAddresses(aRes.addresses);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load account records.', 'error');
    }
  }, [notify, user]);

  useEffect(() => {
    void loadAccountData();
  }, [loadAccountData]);

  useEffect(() => {
    if (user || authTab !== 'admin') return;
    let cancelled = false;
    setAdminStatusLoading(true);
    void apiRequest<{ configured: boolean; authenticated: boolean }>('/api/admin/status', { isAdmin: true })
      .then((res) => {
        if (cancelled) return;
        setAdminConfigured(res.configured);
        setAdminAuthenticated(res.authenticated);
      })
      .catch(() => {
        if (!cancelled) setAdminAuthenticated(false);
      })
      .finally(() => {
        if (!cancelled) setAdminStatusLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [authTab, user]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setCustomerToken(res.token);
      setUser(res.user);
      notify(`Welcome back, ${res.user.name}.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Login failed.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ token: string; user: User }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({ name, email, phone, password }),
      });
      setCustomerToken(res.token);
      setUser(res.user);
      notify('ZEVRN account created.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Registration failed.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleForgot = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ message: string; previewResetCode?: string }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email }),
      });
      setResetRequested(true);
      if (res.previewResetCode) {
        setResetCode(res.previewResetCode);
      }
      notify(res.message, 'info');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to send reset code.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const res = await apiRequest<{ message: string }>('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({ email, code: resetCode, newPassword: password }),
      });
      notify(res.message, 'success');
      setAuthTab('login');
      setResetRequested(false);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Reset failed.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAdminSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthLoading(true);
    try {
      const endpoint = adminConfigured ? '/api/admin/login' : '/api/admin/claim';
      const res = await apiRequest<{ ok: boolean; token: string }>(endpoint, {
        method: 'POST',
        body: JSON.stringify({ password: adminPasscode }),
        isAdmin: true,
      });
      setAdminToken(res.token);
      setAdminConfigured(true);
      setAdminAuthenticated(true);
      setAdminPasscode('');
      notify(adminConfigured ? 'Admin session authenticated.' : 'Admin passcode claimed & locked.', 'success');
      navigate('/admin');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Admin authentication failed.', 'error');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleAddAddress = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiRequest('/api/account/addresses', {
        method: 'POST',
        body: JSON.stringify(newAddr),
      });
      setShowAddAddress(false);
      setNewAddr({ fullName: '', phone: '', email: '', street: '', city: '', state: '', pinCode: '', isDefault: false });
      notify('Address saved.', 'success');
      void loadAccountData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to save address.', 'error');
    }
  };

  const handleDeleteAddress = async (id: number) => {
    try {
      await apiRequest(`/api/account/addresses/${id}`, { method: 'DELETE' });
      notify('Address removed.', 'info');
      void loadAccountData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to delete address.', 'error');
    }
  };

  const handleCancelOrder = async (orderNumber: string) => {
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(orderNumber)}/cancel`, {
        method: 'POST',
        body: JSON.stringify({ reason: 'Requested by customer from account portal' }),
      });
      notify(`Order ${orderNumber} cancelled.`, 'info');
      void loadAccountData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to cancel order.', 'error');
    }
  };

  const handleRequestReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returnTarget) return;
    try {
      await apiRequest(`/api/orders/${encodeURIComponent(returnTarget)}/return`, {
        method: 'POST',
        body: JSON.stringify({ reason: returnReason }),
      });
      setReturnTarget(null);
      setReturnReason('');
      notify('Return request submitted.', 'success');
      void loadAccountData();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to submit return request.', 'error');
    }
  };

  if (!user) {
    return (
      <div className="max-w-md mx-auto px-4 py-16">
        <div className="border border-zinc-200 bg-white p-8 space-y-6">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">
              {authTab === 'admin' ? 'Operations Portal' : 'Customer Portal'}
            </p>
            <h1 className="font-display text-3xl font-bold uppercase tracking-tight text-[#09090B] mt-1">
              {authTab === 'login'
                ? 'Sign In'
                : authTab === 'register'
                ? 'Create Account'
                : authTab === 'reset'
                ? 'Reset Password'
                : adminConfigured
                ? 'Admin Sign In'
                : 'Claim Admin Access'}
            </h1>
          </div>

          <div className="grid grid-cols-4 border-b border-zinc-200 text-xs font-medium uppercase tracking-wider">
            <button
              type="button"
              onClick={() => setAuthTab('login')}
              className={`pb-2.5 border-b-2 ${authTab === 'login' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-400 hover:text-zinc-700'}`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('register')}
              className={`pb-2.5 border-b-2 ${authTab === 'register' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-400 hover:text-zinc-700'}`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('reset')}
              className={`pb-2.5 border-b-2 ${authTab === 'reset' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-400 hover:text-zinc-700'}`}
            >
              Reset
            </button>
            <button
              type="button"
              onClick={() => setAuthTab('admin')}
              className={`pb-2.5 border-b-2 inline-flex items-center justify-center gap-1 ${authTab === 'admin' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-400 hover:text-zinc-700'}`}
            >
              <Lock className="w-3 h-3" /> Admin
            </button>
          </div>

          {authTab === 'login' && (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <label htmlFor="acc-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Email</label>
                <input
                  id="acc-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div>
                <label htmlFor="acc-pass" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Password</label>
                <input
                  id="acc-pass"
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800"
              >
                {authLoading ? 'Signing in...' : 'Sign In'}
              </button>
              <div className="relative py-1 flex items-center">
                <div className="flex-1 border-t border-zinc-200" />
                <span className="px-3 text-[10px] uppercase tracking-[0.18em] text-zinc-400">or</span>
                <div className="flex-1 border-t border-zinc-200" />
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={async () => {
                  setAuthLoading(true);
                  await signInWithGoogle();
                  setAuthLoading(false);
                }}
                className="w-full py-3.5 border border-[#09090B] bg-white text-[#09090B] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-50 transition-colors"
              >
                Continue with Google
              </button>
            </form>
          )}

          {authTab === 'register' && (
            <form onSubmit={handleRegister} className="space-y-4">
              <div>
                <label htmlFor="reg-name" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Full Name</label>
                <input
                  id="reg-name"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div>
                <label htmlFor="reg-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Email</label>
                <input
                  id="reg-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div>
                <label htmlFor="reg-phone" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Mobile Number</label>
                <input
                  id="reg-phone"
                  type="tel"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div>
                <label htmlFor="reg-pass" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Password (min 6 chars)</label>
                <input
                  id="reg-pass"
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800"
              >
                {authLoading ? 'Creating Account...' : 'Create Account'}
              </button>
              <div className="relative py-1 flex items-center">
                <div className="flex-1 border-t border-zinc-200" />
                <span className="px-3 text-[10px] uppercase tracking-[0.18em] text-zinc-400">or</span>
                <div className="flex-1 border-t border-zinc-200" />
              </div>
              <button
                type="button"
                disabled={authLoading}
                onClick={async () => {
                  setAuthLoading(true);
                  await signInWithGoogle();
                  setAuthLoading(false);
                }}
                className="w-full py-3.5 border border-[#09090B] bg-white text-[#09090B] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-50 transition-colors"
              >
                Continue with Google
              </button>
            </form>
          )}

          {authTab === 'reset' && (
            <form onSubmit={resetRequested ? handleResetPassword : handleForgot} className="space-y-4">
              <div>
                <label htmlFor="rst-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Account Email</label>
                <input
                  id="rst-email"
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              {resetRequested && (
                <>
                  <div>
                    <label htmlFor="rst-code" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">Verification Code</label>
                    <input
                      id="rst-code"
                      required
                      value={resetCode}
                      onChange={(e) => setResetCode(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300"
                    />
                  </div>
                  <div>
                    <label htmlFor="rst-pass" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">New Password</label>
                    <input
                      id="rst-pass"
                      type="password"
                      required
                      minLength={6}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300"
                    />
                  </div>
                </>
              )}
              <button
                type="submit"
                disabled={authLoading}
                className="w-full py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase"
              >
                {resetRequested ? 'Update Password' : 'Send Reset Code'}
              </button>
            </form>
          )}

          {authTab === 'admin' && (
            adminStatusLoading ? (
              <p className="text-xs text-zinc-500 py-4 text-center">Checking administrator access...</p>
            ) : adminAuthenticated ? (
              <div className="space-y-4">
                <p className="text-xs text-zinc-600 leading-relaxed">
                  Your administrator session is currently active. Continue to the ZEVRN operations console to manage products, inventory, orders, and banners.
                </p>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="w-full py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800"
                >
                  Open Admin Dashboard
                </button>
              </div>
            ) : (
              <form onSubmit={handleAdminSignIn} className="space-y-4">
                <p className="text-xs text-zinc-600 leading-relaxed">
                  {adminConfigured
                    ? 'Enter your administrator passcode to manage products, inventory, orders, refunds, and banners.'
                    : 'First-run setup: choose a strong administrator passcode (minimum 8 characters) to initialize and lock the ZEVRN Admin console.'}
                </p>
                <div>
                  <label htmlFor="acc-admin-pass" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                    {adminConfigured ? 'Admin Passcode' : 'Set Initial Admin Passcode'}
                  </label>
                  <input
                    id="acc-admin-pass"
                    type="password"
                    required
                    minLength={adminConfigured ? 1 : 8}
                    value={adminPasscode}
                    onChange={(e) => setAdminPasscode(e.target.value)}
                    className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full py-3.5 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800"
                >
                  {authLoading ? 'Verifying...' : adminConfigured ? 'Unlock Admin Dashboard' : 'Claim & Enter Dashboard'}
                </button>
              </form>
            )
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14 space-y-8">
      <div className="border-b border-zinc-200 pb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">ZEVRN Member</p>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B]">
            {user.name}
          </h1>
          <p className="text-xs text-zinc-500 mt-1">{user.email} {user.phone ? `· ${user.phone}` : ''}</p>
        </div>

        <button
          type="button"
          onClick={() => void logout()}
          className="inline-flex items-center gap-2 px-4 py-2.5 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B] self-start"
        >
          <LogOut className="w-3.5 h-3.5" /> Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap items-center gap-6 border-b border-zinc-200 text-xs font-semibold uppercase tracking-[0.14em]">
        <button
          type="button"
          onClick={() => setActiveTab('orders')}
          className={`pb-3 border-b-2 inline-flex items-center gap-2 ${
            activeTab === 'orders' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-500'
          }`}
        >
          <Package className="w-4 h-4" /> My Orders ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('addresses')}
          className={`pb-3 border-b-2 inline-flex items-center gap-2 ${
            activeTab === 'addresses' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-500'
          }`}
        >
          <MapPin className="w-4 h-4" /> Saved Addresses ({addresses.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('wishlist')}
          className={`pb-3 border-b-2 inline-flex items-center gap-2 ${
            activeTab === 'wishlist' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-500'
          }`}
        >
          <Heart className="w-4 h-4" /> Wishlist ({wishlistItems.length})
        </button>
      </div>

      {activeTab === 'orders' && (
        <div className="space-y-4">
          {orders.length === 0 ? (
            <div className="border border-zinc-200 bg-white p-10 text-center space-y-3">
              <p className="text-sm text-zinc-600">You have not placed any orders yet.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-3 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div key={order.id} className="border border-zinc-200 bg-white p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4 border-b border-zinc-100 pb-4">
                  <div>
                    <p className="font-mono text-sm font-bold text-[#09090B]">{order.orderNumber}</p>
                    <p className="text-xs text-zinc-500">
                      Placed {new Date(order.createdAt).toLocaleDateString('en-IN')} · {order.paymentMethod} ({order.paymentStatus})
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-xs font-mono uppercase tracking-wider px-2.5 py-1 bg-zinc-100 text-[#09090B]">
                      {order.orderStatus.replace(/_/g, ' ')}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-base">
                      {formatINR(order.totalAmount)}
                    </span>
                  </div>
                </div>

                <div className="divide-y divide-zinc-100">
                  {order.items.map((item) => (
                    <div key={item.id} className="py-2 flex justify-between text-sm">
                      <span>
                        {item.productName} · Size {item.size} ({item.color}) × {item.quantity}
                      </span>
                      <span className="font-mono tabular-nums">{formatINR(item.lineTotal)}</span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(`/track-order?order=${order.orderNumber}`)}
                    className="px-4 py-2 bg-[#09090B] text-white text-xs font-medium uppercase tracking-wider"
                  >
                    Track Shipment
                  </button>
                  {canRequestCancellation(order.orderStatus) && (
                    <button
                      type="button"
                      onClick={() => void handleCancelOrder(order.orderNumber)}
                      className="px-4 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-red-600 hover:text-red-700"
                    >
                      Cancel Order
                    </button>
                  )}
                  {canRequestReturn(order.orderStatus) && (
                    <button
                      type="button"
                      onClick={() => setReturnTarget(order.orderNumber)}
                      className="px-4 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
                    >
                      Request Return
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'wishlist' && (
        <div className="space-y-4">
          {!firebaseUser ? (
            <div className="border border-zinc-200 bg-white p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <p className="font-display text-xl font-bold uppercase text-[#09090B]">
                  Sync Your Wishlist with Firebase
                </p>
                <p className="text-xs text-zinc-600 mt-1">
                  Connect Google Sign-In to save garments to your cloud wishlist across sessions and devices.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signInWithGoogle()}
                className="px-6 py-3 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-[0.14em] whitespace-nowrap"
              >
                Continue with Google
              </button>
            </div>
          ) : wishlistItems.length === 0 ? (
            <div className="border border-zinc-200 bg-white p-10 text-center space-y-3">
              <p className="text-sm text-zinc-600">Your Firebase wishlist is empty.</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-3 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider"
              >
                Explore Collection
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
              {wishlistItems.map((item) => (
                <div key={item.productId} className="border border-zinc-200 bg-white overflow-hidden flex flex-col">
                  <a
                    href={`/product/${item.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigate(`/product/${item.slug}`);
                    }}
                    className="aspect-[3/4] bg-zinc-100 overflow-hidden block"
                  >
                    <SafeProductImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </a>
                  <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                    <div>
                      <p className="text-sm font-medium text-[#09090B]">{item.name}</p>
                      <p className="text-xs font-mono tabular-nums text-zinc-600 mt-1">{formatINR(item.sellingPrice)}</p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => navigate(`/product/${item.slug}`)}
                        className="flex-1 py-2 bg-[#09090B] text-white text-[11px] font-semibold uppercase tracking-wider"
                      >
                        View Item
                      </button>
                      <button
                        type="button"
                        aria-label={`Remove ${item.name} from wishlist`}
                        onClick={() => {
                          if (firebaseUser) void removeWishlistItem(firebaseUser.uid, item.productId);
                        }}
                        className="p-2 border border-zinc-300 text-zinc-500 hover:text-red-700 hover:border-red-300"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === 'addresses' && (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setShowAddAddress((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider"
          >
            <Plus className="w-4 h-4" /> Add New Address
          </button>

          {showAddAddress && (
            <form onSubmit={handleAddAddress} className="border border-zinc-200 bg-white p-6 grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
              <input
                required
                placeholder="Full Name"
                value={newAddr.fullName}
                onChange={(e) => setNewAddr({ ...newAddr, fullName: e.target.value })}
                className="px-3.5 py-2.5 text-sm border border-zinc-300"
              />
              <input
                required
                placeholder="Mobile Number"
                value={newAddr.phone}
                onChange={(e) => setNewAddr({ ...newAddr, phone: e.target.value })}
                className="px-3.5 py-2.5 text-sm border border-zinc-300"
              />
              <input
                required
                placeholder="House & Street Address"
                value={newAddr.street}
                onChange={(e) => setNewAddr({ ...newAddr, street: e.target.value })}
                className="sm:col-span-2 px-3.5 py-2.5 text-sm border border-zinc-300"
              />
              <input
                required
                placeholder="City"
                value={newAddr.city}
                onChange={(e) => setNewAddr({ ...newAddr, city: e.target.value })}
                className="px-3.5 py-2.5 text-sm border border-zinc-300"
              />
              <input
                required
                placeholder="State"
                value={newAddr.state}
                onChange={(e) => setNewAddr({ ...newAddr, state: e.target.value })}
                className="px-3.5 py-2.5 text-sm border border-zinc-300"
              />
              <input
                required
                maxLength={6}
                placeholder="6-Digit PIN Code"
                value={newAddr.pinCode}
                onChange={(e) => setNewAddr({ ...newAddr, pinCode: e.target.value.replace(/\D/g, '') })}
                className="px-3.5 py-2.5 text-sm font-mono border border-zinc-300"
              />
              <div className="sm:col-span-2">
                <button type="submit" className="px-6 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider">
                  Save Address
                </button>
              </div>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {addresses.map((addr) => (
              <div key={addr.id} className="border border-zinc-200 bg-white p-5 flex flex-col justify-between gap-3">
                <div className="space-y-1 text-sm">
                  <p className="font-semibold text-[#09090B]">{addr.fullName}</p>
                  <p className="text-zinc-600">{addr.street}</p>
                  <p className="text-zinc-600">
                    {addr.city}, {addr.state} — <span className="font-mono">{addr.pinCode}</span>
                  </p>
                  <p className="text-xs font-mono text-zinc-500">{addr.phone}</p>
                </div>
                <button
                  type="button"
                  onClick={() => addr.id && void handleDeleteAddress(addr.id)}
                  className="self-start inline-flex items-center gap-1 text-xs text-zinc-500 hover:text-red-700"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Return Request Modal */}
      {returnTarget && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4" role="dialog" aria-modal="true">
          <form onSubmit={handleRequestReturn} className="bg-white w-full max-w-md border border-zinc-200 p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold uppercase">Request Return · {returnTarget}</h2>
            <textarea
              required
              rows={3}
              placeholder="Reason for return or size exchange..."
              value={returnReason}
              onChange={(e) => setReturnReason(e.target.value)}
              className="w-full p-3 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setReturnTarget(null)}
                className="px-4 py-2 border border-zinc-300 text-xs uppercase"
              >
                Cancel
              </button>
              <button type="submit" className="px-5 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase">
                Submit Return
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
