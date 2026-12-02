import React, { useState } from 'react';
import { Minus, Plus, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/commerce';
import type { Coupon } from '../types/store';
import { SafeProductImage } from './ZevrnLogo';

export function CartDrawer() {
  const {
    cart,
    user,
    cartOpen,
    setCartOpen,
    cartTotals,
    settings,
    appliedCoupon,
    setAppliedCoupon,
    removeFromCart,
    updateCartQty,
    navigate,
    notify,
  } = useStore();

  const [couponCode, setCouponCode] = useState('');
  const [couponLoading, setCouponLoading] = useState(false);

  if (!cartOpen) return null;

  const remainingForFreeShipping = Math.max(0, settings.freeShippingThreshold - (cartTotals.subtotal - cartTotals.discountAmount));
  const progressPct = Math.min(
    100,
    Math.round(((cartTotals.subtotal - cartTotals.discountAmount) / Math.max(1, settings.freeShippingThreshold)) * 100)
  );

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponCode.trim()) return;
    setCouponLoading(true);
    try {
      const res = await apiRequest<{ valid: boolean; coupon: Coupon; discountAmount: number }>(
        '/api/coupons/validate',
        {
          method: 'POST',
          body: JSON.stringify({ code: couponCode.trim(), subtotal: cartTotals.subtotal }),
        }
      );
      setAppliedCoupon(res.coupon);
      setCouponCode('');
      notify(`Coupon ${res.coupon.code} applied.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid coupon code.', 'error');
    } finally {
      setCouponLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end" role="dialog" aria-modal="true" aria-label="Shopping Bag">
      <div
        className="fixed inset-0 bg-black/50 backdrop-blur-[2px]"
        onClick={() => setCartOpen(false)}
      />

      <aside className="relative z-10 w-full max-w-md bg-white h-full flex flex-col shadow-2xl border-l border-zinc-200">
        {/* Header */}
        <div className="px-6 py-4 border-b border-zinc-200 flex items-center justify-between">
          <div>
            <h2 className="font-display text-xl font-bold tracking-wider uppercase text-[#09090B]">
              Shopping Bag
            </h2>
            <p className="text-xs text-zinc-500">
              {cart.reduce((s, i) => s + i.quantity, 0)} item(s) selected
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close shopping bag"
            className="p-2 text-zinc-600 hover:text-[#09090B] transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Free Shipping Bar */}
        {cart.length > 0 && (
          <div className="px-6 py-3 bg-[#F4F4F5] border-b border-zinc-200">
            <p className="text-xs text-zinc-700 mb-2">
              {remainingForFreeShipping === 0
                ? 'Complimentary express shipping across India unlocked.'
                : `Add ${formatINR(remainingForFreeShipping)} more for complimentary pan-India shipping.`}
            </p>
            <div className="w-full h-1 bg-zinc-200 overflow-hidden">
              <div
                className="h-full bg-[#09090B] transition-all duration-300"
                style={{ width: `${progressPct}%` }}
              />
            </div>
          </div>
        )}

        {/* Cart Items */}
        <div className="flex-1 overflow-y-auto px-6 py-4 divide-y divide-zinc-200">
          {cart.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center text-center py-12">
              <p className="font-display text-2xl font-bold uppercase tracking-wide text-zinc-900 mb-2">
                Your bag is empty
              </p>
              <p className="text-sm text-zinc-500 mb-6 max-w-xs">
                Explore heavyweight oversized tees, 480gsm hoodies, and tailored streetwear essentials.
              </p>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/shop');
                }}
                className="px-6 py-3 bg-[#09090B] text-white text-xs font-medium tracking-[0.16em] uppercase hover:bg-zinc-800 transition-colors"
              >
                Shop Collection
              </button>
            </div>
          ) : (
            cart.map((item, idx) => (
              <div key={`${item.productId}-${item.size}-${item.color}`} className="py-4 flex gap-4">
                <a
                  href={`/product/${item.slug}`}
                  onClick={(e) => {
                    e.preventDefault();
                    setCartOpen(false);
                    navigate(`/product/${item.slug}`);
                  }}
                  className="w-20 h-26 bg-zinc-100 shrink-0 overflow-hidden block"
                >
                  <SafeProductImage
                    src={item.image}
                    alt={item.name}
                    className="w-full h-full object-cover"
                  />
                </a>

                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <a
                        href={`/product/${item.slug}`}
                        onClick={(e) => {
                          e.preventDefault();
                          setCartOpen(false);
                          navigate(`/product/${item.slug}`);
                        }}
                        className="text-sm font-semibold text-[#09090B] hover:underline truncate"
                      >
                        {item.name}
                      </a>
                      <button
                        type="button"
                        onClick={() => removeFromCart(idx)}
                        aria-label={`Remove ${item.name} size ${item.size}`}
                        className="p-1 text-zinc-400 hover:text-red-700 transition-colors shrink-0"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-zinc-500 mt-0.5">
                      Size {item.size} · {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-3">
                    <div className="inline-flex items-center border border-zinc-300">
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, item.quantity - 1)}
                        aria-label={`Decrease quantity for ${item.name}`}
                        className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-xs font-mono tabular-nums font-medium">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => updateCartQty(idx, item.quantity + 1)}
                        disabled={item.quantity >= item.maxStock}
                        aria-label={`Increase quantity for ${item.name}`}
                        className="w-8 h-8 flex items-center justify-center text-zinc-700 hover:bg-zinc-100 disabled:opacity-40"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <p className="text-sm font-mono tabular-nums font-semibold text-[#09090B]">
                      {formatINR(item.unitPrice * item.quantity)}
                    </p>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer Totals & Checkout */}
        {cart.length > 0 && (
          <div className="border-t border-zinc-200 px-6 py-5 bg-white space-y-4">
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value)}
                placeholder="Discount code (e.g. ZEVRN10)"
                aria-label="Discount code"
                className="flex-1 px-3 py-2 text-xs border border-zinc-300 focus:outline-none focus:border-[#09090B] uppercase"
              />
              <button
                type="submit"
                disabled={couponLoading}
                className="px-4 py-2 border border-[#09090B] text-xs font-medium tracking-wider uppercase hover:bg-zinc-100 transition-colors"
              >
                {couponLoading ? '...' : 'Apply'}
              </button>
            </form>

            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs text-zinc-700 bg-zinc-100 px-3 py-2">
                <span>
                  Coupon <strong>{appliedCoupon.code}</strong> applied (−{formatINR(cartTotals.discountAmount)})
                </span>
                <button
                  type="button"
                  onClick={() => setAppliedCoupon(null)}
                  className="text-zinc-500 hover:text-zinc-900 underline"
                >
                  Remove
                </button>
              </div>
            )}

            <div className="space-y-1.5 text-sm">
              <div className="flex justify-between text-zinc-600">
                <span>Subtotal</span>
                <span className="font-mono tabular-nums">{formatINR(cartTotals.subtotal)}</span>
              </div>
              {cartTotals.discountAmount > 0 && (
                <div className="flex justify-between text-zinc-700">
                  <span>Discount</span>
                  <span className="font-mono tabular-nums">−{formatINR(cartTotals.discountAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-zinc-600">
                <span>Estimated Shipping</span>
                <span className="font-mono tabular-nums">
                  {cartTotals.shippingFee === 0 ? 'Complimentary' : formatINR(cartTotals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-semibold text-[#09090B] pt-2 border-t border-zinc-200">
                <span>Total</span>
                <span className="font-mono tabular-nums">{formatINR(cartTotals.totalAmount)}</span>
              </div>
            </div>

            {!user && (
              <p className="text-[11px] text-zinc-600 text-center">
                Sign in required before completing your order.
              </p>
            )}

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/cart');
                }}
                className="py-3 border border-zinc-300 text-xs font-medium tracking-[0.14em] uppercase text-[#09090B] hover:border-[#09090B] transition-colors"
              >
                View Bag
              </button>
              <button
                type="button"
                onClick={() => {
                  setCartOpen(false);
                  navigate('/checkout');
                }}
                className="py-3 bg-[#09090B] text-white text-xs font-medium tracking-[0.14em] uppercase hover:bg-zinc-800 transition-colors"
              >
                {user ? 'Checkout' : 'Sign In & Checkout'}
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}
