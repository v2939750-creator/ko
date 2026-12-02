import React, { useEffect, useState } from 'react';
import { Minus, Plus, Trash2 } from 'lucide-react';
import { SafeProductImage } from '../components/ZevrnLogo';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/commerce';
import type { Coupon, GarmentSize, Product } from '../types/store';

export function CartPage() {
  const {
    cart,
    user,
    cartTotals,
    appliedCoupon,
    setAppliedCoupon,
    removeFromCart,
    updateCartQty,
    updateCartVariant,
    navigate,
    notify,
  } = useStore();

  const [catalogMap, setCatalogMap] = useState<Record<number, Product>>({});
  const [couponInput, setCouponInput] = useState('');

  useEffect(() => {
    void apiRequest<{ products: Product[] }>('/api/products')
      .then((res) => {
        const map: Record<number, Product> = {};
        for (const p of res.products) map[p.id] = p;
        setCatalogMap(map);
      })
      .catch(() => {});
  }, []);

  const handleCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim()) return;
    try {
      const res = await apiRequest<{ coupon: Coupon }>('/api/coupons/validate', {
        method: 'POST',
        body: JSON.stringify({ code: couponInput.trim(), subtotal: cartTotals.subtotal }),
      });
      setAppliedCoupon(res.coupon);
      setCouponInput('');
      notify(`Coupon ${res.coupon.code} applied.`, 'success');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Invalid coupon code.', 'error');
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-8 py-10 sm:py-14">
      <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B] border-b border-zinc-200 pb-4 mb-8">
        Shopping Bag
      </h1>

      {cart.length === 0 ? (
        <div className="border border-zinc-200 bg-white p-12 text-center space-y-4">
          <p className="font-display text-2xl font-bold uppercase">Your bag is empty</p>
          <p className="text-sm text-zinc-500">Explore our latest drop of heavyweight tees, hoodies, and cargos.</p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-7 py-3 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase"
          >
            Continue Shopping
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
          <div className="lg:col-span-8 divide-y divide-zinc-200 border-t border-b border-zinc-200">
            {cart.map((item, idx) => {
              const liveProduct = catalogMap[item.productId];
              const availableVariants = liveProduct
                ? liveProduct.variants.filter(
                    (v) => v.color === item.color && (v.stock > 0 || v.size === item.size)
                  )
                : [];

              return (
                <div key={`${item.productId}-${item.size}-${item.color}-${idx}`} className="py-6 flex gap-5">
                  <a
                    href={`/product/${item.slug}`}
                    onClick={(e) => { e.preventDefault(); navigate(`/product/${item.slug}`); }}
                    className="w-24 sm:w-28 aspect-[3/4] bg-zinc-100 shrink-0 overflow-hidden"
                  >
                    <SafeProductImage src={item.image} alt={item.name} className="w-full h-full object-cover" />
                  </a>

                  <div className="flex-1 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <p className="text-[11px] font-mono text-zinc-500">{item.sku}</p>
                        <a
                          href={`/product/${item.slug}`}
                          onClick={(e) => { e.preventDefault(); navigate(`/product/${item.slug}`); }}
                          className="text-base font-semibold text-[#09090B] hover:underline"
                        >
                          {item.name}
                        </a>
                        <p className="text-xs text-zinc-600 mt-1">Colour: {item.color}</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => removeFromCart(idx)}
                        aria-label={`Remove ${item.name}`}
                        className="text-zinc-400 hover:text-red-700 p-1"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div className="flex items-center gap-3">
                        {availableVariants.length > 0 ? (
                          <label className="text-xs text-zinc-600 flex items-center gap-2">
                            <span>Size:</span>
                            <select
                              value={item.size}
                              onChange={(e) => {
                                const newSize = e.target.value as GarmentSize;
                                const match = availableVariants.find((v) => v.size === newSize);
                                if (match && match.stock > 0) updateCartVariant(idx, newSize, item.color, match.stock);
                              }}
                              className="border border-zinc-300 px-2 py-1 text-xs font-mono bg-white"
                            >
                              {availableVariants.map((v) => (
                                <option key={v.id} value={v.size} disabled={v.stock <= 0}>
                                  {v.size}{v.stock <= 0 ? ' (Out of stock)' : ''}
                                </option>
                              ))}
                            </select>
                          </label>
                        ) : (
                          <span className="text-xs font-mono text-zinc-700">Size: {item.size}</span>
                        )}

                        <div className="inline-flex items-center border border-zinc-300">
                          <button
                            type="button"
                            onClick={() => updateCartQty(idx, item.quantity - 1)}
                            aria-label="Decrease quantity"
                            className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100"
                          >
                            <Minus className="w-3.5 h-3.5" />
                          </button>
                          <span className="w-8 text-center text-xs font-mono tabular-nums">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateCartQty(idx, item.quantity + 1)}
                            disabled={item.quantity >= item.maxStock}
                            aria-label="Increase quantity"
                            className="w-8 h-8 flex items-center justify-center hover:bg-zinc-100 disabled:opacity-40"
                          >
                            <Plus className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>

                      <p className="text-base font-mono tabular-nums font-semibold text-[#09090B]">
                        {formatINR(item.unitPrice * item.quantity)}
                      </p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Summary Box */}
          <div className="lg:col-span-4 border border-zinc-200 bg-white p-6 space-y-5">
            <h2 className="font-display text-2xl font-bold uppercase tracking-tight">Order Summary</h2>

            <form onSubmit={handleCoupon} className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Coupon code (ZEVRN10)"
                aria-label="Coupon code"
                className="flex-1 px-3 py-2 text-xs border border-zinc-300 uppercase focus:outline-none focus:border-[#09090B]"
              />
              <button type="submit" className="px-4 py-2 border border-[#09090B] text-xs font-semibold uppercase">
                Apply
              </button>
            </form>

            {appliedCoupon && (
              <div className="flex items-center justify-between text-xs bg-zinc-100 px-3 py-2">
                <span>Applied: <strong>{appliedCoupon.code}</strong></span>
                <button type="button" onClick={() => setAppliedCoupon(null)} className="underline">Remove</button>
              </div>
            )}

            <div className="space-y-2 text-sm border-t border-zinc-200 pt-4">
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
                <span>Shipping</span>
                <span className="font-mono tabular-nums">
                  {cartTotals.shippingFee === 0 ? 'Complimentary' : formatINR(cartTotals.shippingFee)}
                </span>
              </div>
              <div className="flex justify-between text-base font-bold text-[#09090B] pt-3 border-t border-zinc-200">
                <span>Estimated Total</span>
                <span className="font-mono tabular-nums">{formatINR(cartTotals.totalAmount)}</span>
              </div>
            </div>

            {!user && (
              <p className="text-[11px] text-zinc-600">
                You will be asked to sign in or create an account before completing checkout.
              </p>
            )}

            <button
              type="button"
              onClick={() => navigate('/checkout')}
              className="w-full py-4 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800 transition-colors"
            >
              {user ? 'Proceed to Checkout' : 'Sign In & Proceed to Checkout'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
