import React, { useEffect, useState } from 'react';
import { PackageCheck, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/commerce';
import type { Order } from '../types/store';

export function TrackOrderPage() {
  const { route } = useStore();
  const initialOrder = new URLSearchParams(route.includes('?') ? route.slice(route.indexOf('?')) : '').get('order') || '';

  const [orderInput, setOrderInput] = useState(initialOrder || 'ZVR-2026-1001');
  const [order, setOrder] = useState<Order | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const lookupOrder = async (num: string) => {
    if (!num.trim()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<{ order: Order }>(`/api/orders/track/${encodeURIComponent(num.trim())}`);
      setOrder(res.order);
    } catch (err) {
      setOrder(null);
      setError(err instanceof Error ? err.message : 'Order not found.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder) {
      setOrderInput(initialOrder);
      void lookupOrder(initialOrder);
    } else {
      void lookupOrder('ZVR-2026-1001');
    }
  }, [initialOrder]);

  return (
    <div className="max-w-3xl mx-auto px-4 py-12 sm:py-16 space-y-8">
      <div className="space-y-2 border-b border-zinc-200 pb-6">
        <p className="text-xs uppercase tracking-[0.2em] text-zinc-500">Pan-India Logistics</p>
        <h1 className="font-display text-4xl font-bold uppercase tracking-tight text-[#09090B]">
          Track Your Order
        </h1>
        <p className="text-sm text-zinc-600">
          Enter your ZEVRN Order ID (for example, <span className="font-mono">ZVR-2026-1001</span>) to view live dispatch status and courier tracking.
        </p>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          void lookupOrder(orderInput);
        }}
        className="flex flex-col sm:flex-row gap-3"
      >
        <input
          type="text"
          required
          value={orderInput}
          onChange={(e) => setOrderInput(e.target.value.toUpperCase())}
          placeholder="Order ID (e.g. ZVR-2026-1001)"
          aria-label="Order Number"
          className="flex-1 px-4 py-3 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
        />
        <button
          type="submit"
          disabled={loading}
          className="px-7 py-3 bg-[#09090B] text-white text-xs font-semibold tracking-[0.16em] uppercase hover:bg-zinc-800"
        >
          {loading ? 'Searching...' : 'Track Order'}
        </button>
      </form>

      {error && (
        <div className="border border-red-200 bg-red-50 text-red-800 text-sm p-4">{error}</div>
      )}

      {order && (
        <div className="border border-zinc-200 bg-white p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-start justify-between gap-4 border-b border-zinc-200 pb-5">
            <div>
              <p className="text-xs uppercase tracking-wider text-zinc-500">Order Reference</p>
              <p className="font-mono text-xl font-bold text-[#09090B]">{order.orderNumber}</p>
              <p className="text-xs text-zinc-500 mt-0.5">
                Destination: {order.shippingAddress.city}, {order.shippingAddress.state} ({order.shippingAddress.pinCode})
              </p>
            </div>
            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-[#09090B] text-white text-xs font-mono uppercase tracking-wider">
                {order.orderStatus.replace(/_/g, ' ')}
              </span>
              <p className="font-mono text-sm font-semibold mt-1.5">{formatINR(order.totalAmount)}</p>
            </div>
          </div>

          {order.shipment && (
            <div className="bg-zinc-50 border border-zinc-200 p-4 grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
              <div>
                <p className="text-zinc-500 uppercase tracking-wider">Courier Partner</p>
                <p className="font-semibold text-[#09090B] mt-0.5 flex items-center gap-1.5">
                  <Truck className="w-3.5 h-3.5" /> {order.shipment.courierName}
                </p>
              </div>
              <div>
                <p className="text-zinc-500 uppercase tracking-wider">Tracking / AWB</p>
                <p className="font-mono font-semibold text-[#09090B] mt-0.5">{order.shipment.trackingNumber}</p>
              </div>
              <div>
                <p className="text-zinc-500 uppercase tracking-wider">Estimated Transit</p>
                <p className="font-semibold text-[#09090B] mt-0.5">{order.shipment.estimatedDelivery || '3–5 business days'}</p>
              </div>
            </div>
          )}

          {order.shipment && order.shipment.events.length > 0 && (
            <div className="space-y-4">
              <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#09090B]">
                Tracking Timeline
              </h2>
              <div className="space-y-4 border-l border-zinc-300 ml-2 pl-5">
                {order.shipment.events.map((ev, idx) => (
                  <div key={idx} className="relative">
                    <span className="absolute -left-[25px] top-1 w-2.5 h-2.5 bg-[#09090B] rounded-full" />
                    <p className="text-sm font-semibold text-[#09090B] flex items-center gap-2">
                      <PackageCheck className="w-3.5 h-3.5 text-zinc-600" />
                      {ev.status}
                    </p>
                    <p className="text-xs text-zinc-600 mt-0.5">{ev.note}</p>
                    <p className="text-[11px] font-mono text-zinc-400 mt-0.5">
                      {ev.timestamp} · {ev.location}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border-t border-zinc-200 pt-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-[0.16em] text-[#09090B]">Items</h2>
            {order.items.map((item) => (
              <div key={item.id} className="flex justify-between text-sm text-zinc-700">
                <span>
                  {item.productName} · Size {item.size} ({item.color}) × {item.quantity}
                </span>
                <span className="font-mono tabular-nums">{formatINR(item.lineTotal)}</span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
