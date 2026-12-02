import React, { useState } from 'react';
import { Package, Truck, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { ALL_ORDER_STATUSES, formatINR } from '../lib/commerce';
import { SafeProductImage } from './ZevrnLogo';
import type { Order, OrderStatus, PaymentStatus } from '../types/store';

interface AdminOrderEditModalProps {
  order: Order;
  onClose: () => void;
  onSaved: () => Promise<void>;
  onNotify: (text: string, type?: 'info' | 'success' | 'error') => void;
}

const ORDER_STATUSES: readonly OrderStatus[] = ALL_ORDER_STATUSES;

const PAYMENT_STATUSES: PaymentStatus[] = ['PENDING', 'PAID', 'FAILED', 'REFUNDED'];

export function AdminOrderEditModal({ order, onClose, onSaved, onNotify }: AdminOrderEditModalProps) {
  const [customerName, setCustomerName] = useState(order.customerName);
  const [customerEmail, setCustomerEmail] = useState(order.customerEmail);
  const [customerPhone, setCustomerPhone] = useState(order.customerPhone);

  const [shipFullName, setShipFullName] = useState(order.shippingAddress.fullName || order.customerName);
  const [shipPhone, setShipPhone] = useState(order.shippingAddress.phone || order.customerPhone);
  const [street, setStreet] = useState(order.shippingAddress.street || '');
  const [city, setCity] = useState(order.shippingAddress.city || '');
  const [stateName, setStateName] = useState(order.shippingAddress.state || '');
  const [pinCode, setPinCode] = useState(order.shippingAddress.pinCode || '');

  const [orderStatus, setOrderStatus] = useState<OrderStatus>(order.orderStatus);
  const [paymentStatus, setPaymentStatus] = useState<PaymentStatus>(order.paymentStatus);
  const [adminNotes, setAdminNotes] = useState(order.adminNotes || '');

  const [courierName, setCourierName] = useState(order.shipment?.courierName || 'BlueDart Air Express');
  const [trackingNumber, setTrackingNumber] = useState(order.shipment?.trackingNumber || '');
  const [awbCode, setAwbCode] = useState(order.shipment?.awbCode || '');
  const [estimatedDelivery, setEstimatedDelivery] = useState(order.shipment?.estimatedDelivery || '2–4 business days');
  const [deliveryStatus, setDeliveryStatus] = useState(order.shipment?.deliveryStatus || order.orderStatus);

  const [eventStatus, setEventStatus] = useState('');
  const [eventLocation, setEventLocation] = useState('');
  const [eventNote, setEventNote] = useState('');

  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await apiRequest(`/api/admin/orders/${order.id}`, {
        method: 'PUT',
        isAdmin: true,
        body: JSON.stringify({
          customerName,
          customerEmail,
          customerPhone,
          shippingAddress: {
            fullName: shipFullName,
            phone: shipPhone,
            email: customerEmail,
            street,
            city,
            state: stateName,
            pinCode,
          },
          orderStatus,
          paymentStatus,
          adminNotes,
          shipment: {
            courierName,
            trackingNumber,
            awbCode: awbCode || trackingNumber,
            estimatedDelivery,
            deliveryStatus,
          },
          newTimelineEvent: eventStatus.trim()
            ? {
                status: eventStatus.trim(),
                location: eventLocation.trim(),
                note: eventNote.trim(),
              }
            : undefined,
        }),
      });
      onNotify(`Saved order updates for ${order.orderNumber}.`, 'success');
      await onSaved();
      onClose();
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Unable to save order updates.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Edit Order ${order.orderNumber}`}
    >
      <form
        onSubmit={handleSubmit}
        className="bg-white w-full max-w-4xl border border-zinc-200 p-6 sm:p-8 space-y-6 my-8 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-start justify-between gap-4 border-b border-zinc-200 pb-4">
          <div>
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-500">
              Order Details &amp; Fulfillment Editor · Placed {order.createdAt.slice(0, 16).replace('T', ' ')}
            </p>
            <h3 className="font-display text-2xl font-bold uppercase text-[#09090B]">
              {order.orderNumber}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close order editor"
            className="p-1.5 border border-zinc-300 text-zinc-600 hover:border-[#09090B]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Ordered Items & Price Breakdown */}
        <div className="border border-zinc-200 bg-zinc-50/70 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#09090B]">
              <Package className="w-4 h-4" /> Ordered Items ({order.items.reduce((s, i) => s + i.quantity, 0)})
            </span>
            <span className="text-xs font-mono text-zinc-600">
              Method: {order.paymentMethod}
            </span>
          </div>

          <div className="divide-y divide-zinc-200 bg-white border border-zinc-200">
            {order.items.map((item) => (
              <div key={item.id} className="p-3 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="w-11 h-14 bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0">
                    {item.image && (
                      <SafeProductImage src={item.image} alt={item.productName} className="w-full h-full object-cover" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-[#09090B] truncate">{item.productName}</p>
                    <p className="text-xs font-mono text-zinc-500">
                      {item.sku} · Size {item.size} · {item.color} · Qty {item.quantity} × {formatINR(item.unitPrice)}
                    </p>
                  </div>
                </div>
                <span className="font-mono text-sm font-semibold text-[#09090B] shrink-0">
                  {formatINR(item.lineTotal)}
                </span>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1 font-mono">
            <div className="bg-white border border-zinc-200 p-2.5">
              <span className="block text-[10px] uppercase text-zinc-500">Subtotal</span>
              <span className="font-semibold text-[#09090B]">{formatINR(order.subtotal)}</span>
            </div>
            <div className="bg-white border border-zinc-200 p-2.5">
              <span className="block text-[10px] uppercase text-zinc-500">
                Discount {order.couponCode ? `(${order.couponCode})` : ''}
              </span>
              <span className="font-semibold text-emerald-700">-{formatINR(order.discountAmount)}</span>
            </div>
            <div className="bg-white border border-zinc-200 p-2.5">
              <span className="block text-[10px] uppercase text-zinc-500">Shipping</span>
              <span className="font-semibold text-[#09090B]">
                {order.shippingFee === 0 ? 'FREE' : formatINR(order.shippingFee)}
              </span>
            </div>
            <div className="bg-white border border-[#09090B] p-2.5">
              <span className="block text-[10px] uppercase text-zinc-500">Order Total</span>
              <span className="font-bold text-[#09090B]">{formatINR(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {/* Status, Payment & Admin Notes */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="ord-edit-status" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Order Status
            </label>
            <select
              id="ord-edit-status"
              value={orderStatus}
              onChange={(e) => setOrderStatus(e.target.value as OrderStatus)}
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
            >
              {ORDER_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="ord-edit-pay-status" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
              Payment Status
            </label>
            <select
              id="ord-edit-pay-status"
              value={paymentStatus}
              onChange={(e) => setPaymentStatus(e.target.value as PaymentStatus)}
              className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
            >
              {PAYMENT_STATUSES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Customer Contact & Shipping Address */}
        <div className="border-t border-zinc-200 pt-4 space-y-4">
          <h4 className="text-xs font-semibold uppercase tracking-[0.14em] text-[#09090B]">
            Customer Contact &amp; Shipping Address
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label htmlFor="ord-edit-cname" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Customer Name
              </label>
              <input
                id="ord-edit-cname"
                required
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-cemail" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Customer Email
              </label>
              <input
                id="ord-edit-cemail"
                type="email"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-cphone" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Customer Phone
              </label>
              <input
                id="ord-edit-cphone"
                required
                value={customerPhone}
                onChange={(e) => setCustomerPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ord-edit-rname" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Recipient Full Name
              </label>
              <input
                id="ord-edit-rname"
                required
                value={shipFullName}
                onChange={(e) => setShipFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-rphone" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Delivery Phone
              </label>
              <input
                id="ord-edit-rphone"
                required
                value={shipPhone}
                onChange={(e) => setShipPhone(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div className="sm:col-span-2">
              <label htmlFor="ord-edit-street" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Street Address
              </label>
              <input
                id="ord-edit-street"
                required
                value={street}
                onChange={(e) => setStreet(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-city" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                City
              </label>
              <input
                id="ord-edit-city"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label htmlFor="ord-edit-state" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  State
                </label>
                <input
                  id="ord-edit-state"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
              <div>
                <label htmlFor="ord-edit-pin" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  PIN Code
                </label>
                <input
                  id="ord-edit-pin"
                  required
                  maxLength={6}
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value.replace(/\D/g, ''))}
                  className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
                />
              </div>
            </div>
          </div>
        </div>

        {/* Courier, Tracking & Timeline */}
        <div className="border-t border-zinc-200 pt-4 space-y-4">
          <h4 className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#09090B]">
            <Truck className="w-4 h-4" /> Courier, AWB &amp; Tracking Timeline
          </h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div>
              <label htmlFor="ord-edit-courier" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Courier Partner
              </label>
              <input
                id="ord-edit-courier"
                value={courierName}
                onChange={(e) => setCourierName(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-tracking" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Tracking Number
              </label>
              <input
                id="ord-edit-tracking"
                value={trackingNumber}
                onChange={(e) => setTrackingNumber(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-awb" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                AWB Code
              </label>
              <input
                id="ord-edit-awb"
                value={awbCode}
                onChange={(e) => setAwbCode(e.target.value)}
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-etd" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Est. Delivery
              </label>
              <input
                id="ord-edit-etd"
                value={estimatedDelivery}
                onChange={(e) => setEstimatedDelivery(e.target.value)}
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="ord-edit-deliv-status" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Shipment Status Tag
              </label>
              <input
                id="ord-edit-deliv-status"
                value={deliveryStatus}
                onChange={(e) => setDeliveryStatus(e.target.value)}
                placeholder="IN_TRANSIT / DELIVERED"
                className="w-full px-3 py-2 text-sm font-mono border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
            <div>
              <label htmlFor="ord-edit-notes" className="block text-xs font-medium uppercase tracking-wider text-zinc-700 mb-1">
                Internal Admin Notes
              </label>
              <input
                id="ord-edit-notes"
                value={adminNotes}
                onChange={(e) => setAdminNotes(e.target.value)}
                placeholder="Gift packaging request, VIP customer, call before delivery..."
                className="w-full px-3 py-2 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
          </div>

          {order.shipment && order.shipment.events.length > 0 && (
            <div className="border border-zinc-200 bg-zinc-50 p-3 space-y-2">
              <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                Existing Tracking History ({order.shipment.events.length})
              </p>
              <div className="space-y-1.5 max-h-36 overflow-y-auto pr-1">
                {order.shipment.events.map((ev, idx) => (
                  <div key={`${ev.timestamp}-${idx}`} className="text-xs flex flex-wrap items-baseline justify-between gap-2 bg-white border border-zinc-200 px-3 py-1.5">
                    <div>
                      <span className="font-semibold text-[#09090B]">{ev.status}</span>
                      <span className="text-zinc-500"> · {ev.location}</span>
                      {ev.note && <p className="text-[11px] text-zinc-600">{ev.note}</p>}
                    </div>
                    <span className="font-mono text-[11px] text-zinc-400">{ev.timestamp}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="border border-dashed border-zinc-300 p-3 space-y-2">
            <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-600">
              Append New Tracking Timeline Event (Optional)
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                placeholder="Event Title (e.g. Out for Delivery)"
                value={eventStatus}
                onChange={(e) => setEventStatus(e.target.value)}
                className="px-3 py-2 text-xs border border-zinc-300"
              />
              <input
                placeholder="Hub Location (e.g. Delhi NCR Hub)"
                value={eventLocation}
                onChange={(e) => setEventLocation(e.target.value)}
                className="px-3 py-2 text-xs border border-zinc-300"
              />
              <input
                placeholder="Note for customer tracking"
                value={eventNote}
                onChange={(e) => setEventNote(e.target.value)}
                className="px-3 py-2 text-xs border border-zinc-300"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3 border-t border-zinc-200 pt-4">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 disabled:opacity-50"
          >
            {saving ? 'Saving Order...' : 'Save Order Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
