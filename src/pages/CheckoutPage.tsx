import React, { useEffect, useMemo, useRef, useState } from 'react';
import { CheckCircle2, Lock, ShieldCheck, Truck, UserCheck } from 'lucide-react';
import { SafeProductImage } from '../components/ZevrnLogo';
import { useStore } from '../context/StoreContext';
import { apiRequest, setCustomerToken } from '../lib/api';
import { calculateOrderTotals, formatINR } from '../lib/commerce';
import { syncOrderToFirestore } from '../lib/firebase';
import type { Address, Order, PinServiceability, User } from '../types/store';

export function CheckoutPage() {
  const { cart, appliedCoupon, settings, user, setUser, firebaseUser, signInWithGoogle, clearCart, navigate, notify } = useStore();

  const [fullName, setFullName] = useState(user?.name || '');
  const [phone, setPhone] = useState(user?.phone || '');
  const [email, setEmail] = useState(user?.email || '');
  const [street, setStreet] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');

  const [sameBilling, setSameBilling] = useState(true);
  const [billStreet, setBillStreet] = useState('');
  const [billCity, setBillCity] = useState('');
  const [billState, setBillState] = useState('');
  const [billPin, setBillPin] = useState('');

  const [pinCheck, setPinCheck] = useState<PinServiceability | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const pinCodeRef = useRef(pinCode);
  pinCodeRef.current = pinCode;

  const [idempotencyKey] = useState(() => `zvr_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`);

  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  // Pre-checkout Sign In / Register state
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authName, setAuthName] = useState('');
  const [authPhone, setAuthPhone] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);

  useEffect(() => {
    if (!user) return;
    let cancelled = false;
    setFullName((prev) => prev || user.name || '');
    setPhone((prev) => prev || user.phone || '');
    setEmail((prev) => prev || user.email || '');
    void apiRequest<{ addresses: Address[] }>('/api/account/addresses')
      .then((res) => {
        if (cancelled) return;
        const def = res.addresses.find((a) => a.isDefault) || res.addresses[0];
        if (!def) return;
        setStreet((prev) => prev || def.street);
        setCity((prev) => prev || def.city);
        setStateName((prev) => prev || def.state);
        if (!pinCodeRef.current && def.pinCode) {
          setPinCode(def.pinCode);
          if (def.pinCode.length === 6) {
            void checkServiceability(def.pinCode);
          }
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user]);

  const totals = useMemo(
    () =>
      calculateOrderTotals({
        items: cart.map((c) => ({ unitPrice: c.unitPrice, quantity: c.quantity })),
        coupon: appliedCoupon,
        paymentMethod: 'DIRECT',
        freeThreshold: settings.freeShippingThreshold,
      }),
    [cart, appliedCoupon, settings.freeShippingThreshold]
  );

  const checkServiceability = async (pin: string) => {
    if (pin.length !== 6) {
      setPinCheck(null);
      return;
    }
    try {
      const res = await apiRequest<PinServiceability>('/api/shipping/serviceability', {
        method: 'POST',
        body: JSON.stringify({ pinCode: pin }),
      });
      setPinCheck(res);
    } catch {
      setPinCheck(null);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="max-w-2xl mx-auto px-4 py-16">
        <div className="border border-zinc-200 bg-white p-8 sm:p-10 space-y-6">
          <div className="flex items-center gap-3 text-[#09090B]">
            <CheckCircle2 className="w-7 h-7" />
            <div>
              <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Order Confirmed</p>
              <h1 className="font-display text-3xl font-bold uppercase">
                Order #{confirmedOrder.orderNumber} Confirmed
              </h1>
            </div>
          </div>

          <p className="text-sm text-zinc-600">
            Thank you, <strong>{confirmedOrder.customerName}</strong>. Your ZEVRN shipment is queued for dispatch to{' '}
            {confirmedOrder.shippingAddress.city}, {confirmedOrder.shippingAddress.state} ({confirmedOrder.shippingAddress.pinCode}).
          </p>

          <div className="border-t border-b border-zinc-200 py-4 space-y-3">
            {confirmedOrder.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm">
                <span>
                  {item.productName} · Size {item.size} ({item.color}) × {item.quantity}
                </span>
                <span className="font-mono tabular-nums">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>

          <div className="space-y-1.5 text-sm">
            <div className="flex justify-between text-zinc-600">
              <span>Courier &amp; Tracking</span>
              <span className="font-mono text-xs">
                {confirmedOrder.shipment?.courierName} · {confirmedOrder.shipment?.trackingNumber}
              </span>
            </div>
            <div className="flex justify-between text-base font-bold text-[#09090B] pt-2 border-t border-zinc-200">
              <span>Total</span>
              <span className="font-mono tabular-nums">{formatINR(confirmedOrder.totalAmount)}</span>
            </div>
          </div>

          <div className="flex flex-wrap gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigate(`/track-order?order=${confirmedOrder.orderNumber}`)}
              className="px-6 py-3 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase"
            >
              Track Order
            </button>
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-6 py-3 border border-zinc-300 text-xs font-semibold tracking-[0.16em] uppercase hover:border-[#09090B]"
            >
              Continue Shopping
            </button>
          </div>
        </div>
      </div>
    );
  }

  const handleCheckoutAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthSubmitting(true);
    try {
      const endpoint = authMode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        authMode === 'login'
          ? { email: authEmail, password: authPassword }
          : { name: authName, email: authEmail, phone: authPhone, password: authPassword };
      const res = await apiRequest<{ token: string; user: User }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setCustomerToken(res.token);
      setUser(res.user);
      notify(
        authMode === 'login' ? `Signed in as ${res.user.name}. Continue to shipping.` : 'Account created. Continue to shipping.',
        'success'
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Authentication failed.', 'error');
    } finally {
      setAuthSubmitting(false);
    }
  };

  if (cart.length === 0) {
    return (
      <div className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold uppercase">Your bag is empty</h1>
        <p className="text-sm text-zinc-600">Add items to your bag before checking out.</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase"
        >
          Shop Now
        </button>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
        <div className="border-b border-zinc-200 pb-4 mb-8 flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Step 1 of 2 · Account Verification</p>
            <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B]">
              Sign In Before Checkout
            </h1>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600">
            <Lock className="w-3.5 h-3.5" /> Encrypted Checkout
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-7 border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
            <p className="text-sm text-zinc-600">
              Please sign in or create a ZEVRN account before placing your order so your shipment tracking, receipts, and returns stay linked to your profile.
            </p>

            <div className="flex border-b border-zinc-200 text-xs font-semibold uppercase tracking-wider">
              <button
                type="button"
                onClick={() => setAuthMode('login')}
                className={`flex-1 pb-3 border-b-2 transition-colors ${
                  authMode === 'login' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-500'
                }`}
              >
                Sign In
              </button>
              <button
                type="button"
                onClick={() => setAuthMode('register')}
                className={`flex-1 pb-3 border-b-2 transition-colors ${
                  authMode === 'register' ? 'border-[#09090B] text-[#09090B]' : 'border-transparent text-zinc-500'
                }`}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleCheckoutAuth} className="space-y-4">
              {authMode === 'register' && (
                <>
                  <div>
                    <label htmlFor="chk-auth-name" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                      Full Name
                    </label>
                    <input
                      id="chk-auth-name"
                      required
                      value={authName}
                      onChange={(e) => setAuthName(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                    />
                  </div>
                  <div>
                    <label htmlFor="chk-auth-phone" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                      Mobile Number (India)
                    </label>
                    <input
                      id="chk-auth-phone"
                      type="tel"
                      required
                      placeholder="9876543210"
                      value={authPhone}
                      onChange={(e) => setAuthPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                    />
                  </div>
                </>
              )}

              <div>
                <label htmlFor="chk-auth-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  Email Address
                </label>
                <input
                  id="chk-auth-email"
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label htmlFor="chk-auth-password" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  Password
                </label>
                <input
                  id="chk-auth-password"
                  type="password"
                  required
                  minLength={6}
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <button
                type="submit"
                disabled={authSubmitting}
                className="w-full py-4 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800 disabled:opacity-50"
              >
                {authSubmitting
                  ? 'Signing In...'
                  : authMode === 'login'
                  ? 'Sign In & Continue to Checkout'
                  : 'Create Account & Continue to Checkout'}
              </button>
              <div className="relative py-1 flex items-center">
                <div className="flex-1 border-t border-zinc-200" />
                <span className="px-3 text-[10px] uppercase tracking-[0.18em] text-zinc-400">or</span>
                <div className="flex-1 border-t border-zinc-200" />
              </div>
              <button
                type="button"
                disabled={authSubmitting}
                onClick={async () => {
                  setAuthSubmitting(true);
                  await signInWithGoogle();
                  setAuthSubmitting(false);
                }}
                className="w-full py-3.5 border border-[#09090B] bg-white text-[#09090B] text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-50 transition-colors"
              >
                Continue with Google
              </button>
            </form>
          </div>

          <div className="lg:col-span-5 border border-zinc-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold uppercase">Your Bag ({cart.reduce((s, i) => s + i.quantity, 0)})</h2>
            <div className="divide-y divide-zinc-200 max-h-72 overflow-y-auto">
              {cart.map((item) => (
                <div key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3">
                  <div className="w-14 h-18 bg-zinc-100 shrink-0 overflow-hidden">
                    <SafeProductImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-xs font-semibold text-[#09090B] truncate">{item.name}</p>
                    <p className="text-[11px] text-zinc-500">
                      Size {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <p className="text-xs font-mono tabular-nums font-semibold">
                    {formatINR(item.unitPrice * item.quantity)}
                  </p>
                </div>
              ))}
            </div>
            <div className="space-y-2 text-sm border-t border-zinc-200 pt-4">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(totals.subtotal)}</span>
              </div>
              {totals.discountAmount > 0 && (
                <div className="flex justify-between text-zinc-700">
                  <span>Discount ({appliedCoupon?.code})</span>
                  <span className="font-mono tabular-nums">−{formatINR(totals.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-bold text-[#09090B] pt-3 border-t border-zinc-200">
                <span>Estimated Total</span>
                <span className="font-mono tabular-nums">{formatINR(totals.totalAmount)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const shippingAddress = {
        fullName: fullName.trim(),
        phone: phone.trim(),
        email: email.trim(),
        street: street.trim(),
        city: city.trim(),
        state: stateName.trim(),
        pinCode: pinCode.trim(),
      };
      const billingAddress = sameBilling
        ? shippingAddress
        : {
            fullName: fullName.trim(),
            phone: phone.trim(),
            email: email.trim(),
            street: billStreet.trim(),
            city: billCity.trim(),
            state: billState.trim(),
            pinCode: billPin.trim(),
          };

      const res = await apiRequest<{
        order: Order;
      }>('/api/checkout/create-order', {
        method: 'POST',
        body: JSON.stringify({
          items: cart.map((i) => ({
            productId: i.productId,
            size: i.size,
            color: i.color,
            quantity: i.quantity,
          })),
          shippingAddress,
          billingAddress,
          couponCode: appliedCoupon?.code || undefined,
          paymentMethod: 'DIRECT',
          idempotencyKey,
        }),
      });

      if (firebaseUser && firebaseUser.emailVerified) {
        void syncOrderToFirestore(firebaseUser.uid, res.order).catch(() => {});
      }
      clearCart();
      setConfirmedOrder(res.order);
      notify('Order placed and confirmed.', 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to process checkout.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <div className="border-b border-zinc-200 pb-4 mb-8 flex items-center justify-between">
        <div>
          <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Secure Checkout</p>
          <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B]">
            Shipping Details
          </h1>
        </div>
        <span className="inline-flex items-center gap-1.5 text-xs text-zinc-600">
          <Lock className="w-3.5 h-3.5" /> Encrypted Checkout
        </span>
      </div>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Left Address Column */}
        <div className="lg:col-span-7 space-y-8">
          <div className="border border-zinc-200 bg-zinc-50 px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 text-xs text-zinc-700">
              <UserCheck className="w-4 h-4 text-[#09090B]" />
              <span>
                Signed in as <strong className="text-[#09090B]">{user.name}</strong> ({user.email})
              </span>
            </div>
          </div>

          {/* Contact & Shipping */}
          <div className="border border-zinc-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-2xl font-bold uppercase">Shipping Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="chk-name" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  Full Name
                </label>
                <input
                  id="chk-name"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  Mobile Number (India)
                </label>
                <input
                  id="chk-phone"
                  required
                  type="tel"
                  placeholder="9876543210"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label htmlFor="chk-email" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  Email Address
                </label>
                <input
                  id="chk-email"
                  required
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-street" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  House / Flat No. &amp; Street Address
                </label>
                <input
                  id="chk-street"
                  required
                  value={street}
                  onChange={(e) => setStreet(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label htmlFor="chk-city" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  City
                </label>
                <input
                  id="chk-city"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div>
                <label htmlFor="chk-state" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  State
                </label>
                <input
                  id="chk-state"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-pin" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  PIN Code (6 Digits)
                </label>
                <input
                  id="chk-pin"
                  required
                  maxLength={6}
                  placeholder="400001"
                  value={pinCode}
                  onChange={(e) => {
                    const val = e.target.value.replace(/\D/g, '');
                    setPinCode(val);
                    void checkServiceability(val);
                  }}
                  className="w-full px-3.5 py-2.5 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
                {pinCheck && (
                  <p className="text-xs text-zinc-700 mt-1.5 flex items-center gap-1.5">
                    <Truck className="w-3.5 h-3.5" /> {pinCheck.message}
                  </p>
                )}
              </div>
            </div>

            {/* Billing Address Toggle */}
            <label className="flex items-center gap-2.5 pt-2 text-xs text-zinc-700 cursor-pointer">
              <input
                type="checkbox"
                checked={sameBilling}
                onChange={(e) => setSameBilling(e.target.checked)}
                className="accent-[#09090B]"
              />
              Billing address is the same as shipping address
            </label>

            {!sameBilling && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-3 border-t border-zinc-200">
                <input
                  required
                  placeholder="Billing Street Address"
                  value={billStreet}
                  onChange={(e) => setBillStreet(e.target.value)}
                  className="sm:col-span-2 px-3.5 py-2.5 text-sm border border-zinc-300"
                />
                <input
                  required
                  placeholder="Billing City"
                  value={billCity}
                  onChange={(e) => setBillCity(e.target.value)}
                  className="px-3.5 py-2.5 text-sm border border-zinc-300"
                />
                <input
                  required
                  placeholder="Billing State"
                  value={billState}
                  onChange={(e) => setBillState(e.target.value)}
                  className="px-3.5 py-2.5 text-sm border border-zinc-300"
                />
                <input
                  required
                  maxLength={6}
                  placeholder="Billing PIN Code"
                  value={billPin}
                  onChange={(e) => setBillPin(e.target.value.replace(/\D/g, ''))}
                  className="px-3.5 py-2.5 text-sm font-mono border border-zinc-300"
                />
              </div>
            )}
          </div>
        </div>

        {/* Right Summary Column */}
        <div className="lg:col-span-5 border border-zinc-200 bg-white p-6 space-y-5 lg:sticky lg:top-28">
          <h2 className="font-display text-2xl font-bold uppercase">Order Summary</h2>

          <div className="divide-y divide-zinc-200 max-h-72 overflow-y-auto">
            {cart.map((item) => (
              <div key={`${item.productId}-${item.size}-${item.color}`} className="py-3 flex gap-3">
                <div className="w-14 h-18 bg-zinc-100 shrink-0 overflow-hidden">
                  <SafeProductImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-xs font-semibold text-[#09090B] truncate">{item.name}</p>
                  <p className="text-[11px] text-zinc-500">
                    Size {item.size} · {item.color} · Qty {item.quantity}
                  </p>
                </div>
                <p className="text-xs font-mono tabular-nums font-semibold">
                  {formatINR(item.unitPrice * item.quantity)}
                </p>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-sm border-t border-zinc-200 pt-4">
            <div className="flex justify-between text-zinc-600">
              <span>Subtotal</span>
              <span className="font-mono tabular-nums">{formatINR(totals.subtotal)}</span>
            </div>
            {totals.discountAmount > 0 && (
              <div className="flex justify-between text-zinc-700">
                <span>Discount ({appliedCoupon?.code})</span>
                <span className="font-mono tabular-nums">−{formatINR(totals.discountAmount)}</span>
              </div>
            )}
            <div className="flex justify-between text-zinc-600">
              <span>Shipping</span>
              <span className="font-mono tabular-nums">
                {totals.shippingFee === 0 ? 'Complimentary' : formatINR(totals.shippingFee)}
              </span>
            </div>
            <div className="flex justify-between text-lg font-bold text-[#09090B] pt-3 border-t border-zinc-200">
              <span>Final Total</span>
              <span className="font-mono tabular-nums">{formatINR(totals.totalAmount)}</span>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-4 bg-[#09090B] text-white text-xs font-semibold tracking-[0.18em] uppercase hover:bg-zinc-800 transition-colors disabled:opacity-50"
          >
            {submitting
              ? 'Placing Order...'
              : `Place Order · ${formatINR(totals.totalAmount)}`}
          </button>

          <p className="text-[11px] text-zinc-500 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-3.5 h-3.5" /> Stock validated &amp; totals computed on ZEVRN server
          </p>
        </div>
      </form>
    </div>
  );
}
