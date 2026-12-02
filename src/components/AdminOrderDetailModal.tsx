import React, { useState } from 'react';
import {
  CreditCard,
  Download,
  FileText,
  MapPin,
  Package,
  Pencil,
  Printer,
  RotateCcw,
  Truck,
  User,
  X,
} from 'lucide-react';
import { buildOrderInvoiceHtml, formatINR } from '../lib/commerce';
import type { Order } from '../types/store';
import { SafeProductImage } from './ZevrnLogo';

interface AdminOrderDetailModalProps {
  order: Order;
  onClose: () => void;
  onEdit: (order: Order) => void;
  onUpdateShipment: (order: Order) => void;
  onCancelOrder?: (order: Order) => Promise<void>;
  onRefundOrder?: (orderId: number) => Promise<void>;
}

function addressesMatch(a: Order['shippingAddress'], b: Order['billingAddress']): boolean {
  return (
    (a.fullName || '') === (b.fullName || '') &&
    (a.street || '') === (b.street || '') &&
    (a.city || '') === (b.city || '') &&
    (a.state || '') === (b.state || '') &&
    (a.pinCode || '') === (b.pinCode || '') &&
    (a.phone || '') === (b.phone || '')
  );
}

export function AdminOrderDetailModal({
  order,
  onClose,
  onEdit,
  onUpdateShipment,
  onCancelOrder,
  onRefundOrder,
}: AdminOrderDetailModalProps) {
  const [busyAction, setBusyAction] = useState<'cancel' | 'refund' | null>(null);

  const totalUnits = order.items.reduce((sum, item) => sum + item.quantity, 0);
  const sameBilling = addressesMatch(order.shippingAddress, order.billingAddress);

  const handleDownloadInvoice = () => {
    const html = buildOrderInvoiceHtml(order);
    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ZEVRN-Invoice-${order.orderNumber}.html`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  };

  const handlePrintInvoice = () => {
    const html = buildOrderInvoiceHtml(order);
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.srcdoc = html;
    iframe.onload = () => {
      try {
        iframe.contentWindow?.focus();
        iframe.contentWindow?.print();
      } finally {
        setTimeout(() => iframe.remove(), 1500);
      }
    };
    document.body.appendChild(iframe);
  };

  const canCancel =
    order.orderStatus !== 'CANCELLED' &&
    order.orderStatus !== 'RETURNED' &&
    order.orderStatus !== 'DELIVERED';

  return (
    <div
      className="fixed inset-0 z-50 bg-black/65 flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Order Details ${order.orderNumber}`}
    >
      <div className="bg-white w-full max-w-5xl border border-zinc-200 my-6 max-h-[92vh] flex flex-col">
        {/* Top Modal Header */}
        <div className="px-6 py-5 border-b border-zinc-200 flex flex-wrap items-start justify-between gap-4 shrink-0">
          <div className="space-y-1">
            <p className="text-[11px] font-mono uppercase tracking-[0.16em] text-zinc-500">
              Complete Order Record · Placed {order.createdAt.slice(0, 16).replace('T', ' ')}
            </p>
            <div className="flex flex-wrap items-center gap-3">
              <h3 className="font-display text-2xl sm:text-3xl font-bold uppercase text-[#09090B]">
                {order.orderNumber}
              </h3>
              <span className="px-2.5 py-1 text-[11px] font-mono font-semibold uppercase bg-[#09090B] text-white">
                {order.orderStatus}
              </span>
              <span
                className={`px-2.5 py-1 text-[11px] font-mono font-semibold uppercase border ${
                  order.paymentStatus === 'PAID'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : order.paymentStatus === 'REFUNDED'
                    ? 'border-amber-300 bg-amber-50 text-amber-900'
                    : order.paymentStatus === 'FAILED'
                    ? 'border-red-300 bg-red-50 text-red-800'
                    : 'border-zinc-300 bg-zinc-50 text-zinc-700'
                }`}
              >
                {order.paymentMethod} · {order.paymentStatus}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handlePrintInvoice}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B] whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" /> Print Invoice
            </button>
            <button
              type="button"
              onClick={handleDownloadInvoice}
              className="inline-flex items-center gap-1.5 px-3 py-2 border border-zinc-300 text-xs font-medium uppercase tracking-wider hover:border-[#09090B] whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" /> Download Invoice
            </button>
            <button
              type="button"
              onClick={() => {
                onClose();
                onEdit(order);
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#09090B] text-white text-xs font-semibold uppercase tracking-wider hover:bg-zinc-800 whitespace-nowrap"
            >
              <Pencil className="w-3.5 h-3.5" /> Edit Order
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close order details"
              className="p-2 border border-zinc-300 text-zinc-600 hover:border-[#09090B]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Scrollable Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* 3-Column Customer / Shipping / Payment Grid */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="border border-zinc-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <User className="w-3.5 h-3.5 text-[#09090B]" /> Customer Profile
              </div>
              <p className="text-sm font-bold text-[#09090B]">{order.customerName}</p>
              <p className="text-xs text-zinc-700 break-all">{order.customerEmail || 'No email recorded'}</p>
              <p className="text-xs font-mono text-zinc-700">{order.customerPhone || 'No phone recorded'}</p>
              <p className="text-[11px] font-mono text-zinc-500 pt-1 border-t border-zinc-100">
                {order.userId ? `Registered Customer #${order.userId}` : 'Guest / Unlinked Order'}
              </p>
            </div>

            <div className="border border-zinc-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <MapPin className="w-3.5 h-3.5 text-[#09090B]" /> Shipping Address
              </div>
              <p className="text-sm font-bold text-[#09090B]">
                {order.shippingAddress.fullName || order.customerName}
              </p>
              <p className="text-xs text-zinc-700 leading-relaxed">
                {order.shippingAddress.street || 'Street missing'}
              </p>
              <p className="text-xs text-zinc-700">
                {order.shippingAddress.city}, {order.shippingAddress.state} —{' '}
                <span className="font-mono font-semibold">{order.shippingAddress.pinCode}</span>
              </p>
              <p className="text-xs font-mono text-zinc-600">
                Delivery Phone: {order.shippingAddress.phone || order.customerPhone}
              </p>
            </div>

            <div className="border border-zinc-200 p-4 space-y-2">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-zinc-500">
                <CreditCard className="w-3.5 h-3.5 text-[#09090B]" /> Payment &amp; Billing
              </div>
              <div className="text-xs space-y-1">
                <div className="flex justify-between">
                  <span className="text-zinc-500">Method / Gateway</span>
                  <span className="font-mono font-semibold text-[#09090B]">
                    {order.payment?.gateway || order.paymentMethod}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-zinc-500">Payment Status</span>
                  <span className="font-mono font-semibold text-[#09090B]">{order.paymentStatus}</span>
                </div>
                {order.payment?.gatewayPaymentId && (
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-500 shrink-0">Payment ID</span>
                    <span className="font-mono text-[11px] text-zinc-800 truncate">
                      {order.payment.gatewayPaymentId}
                    </span>
                  </div>
                )}
                {order.payment?.gatewayOrderId && (
                  <div className="flex justify-between gap-2">
                    <span className="text-zinc-500 shrink-0">Gateway Order</span>
                    <span className="font-mono text-[11px] text-zinc-800 truncate">
                      {order.payment.gatewayOrderId}
                    </span>
                  </div>
                )}
              </div>
              <div className="pt-2 border-t border-zinc-100 text-[11px] text-zinc-600">
                <span className="font-semibold uppercase text-zinc-500 block">Billing Address</span>
                {sameBilling ? (
                  <span>Same as shipping address</span>
                ) : (
                  <span>
                    {order.billingAddress.fullName}, {order.billingAddress.street}, {order.billingAddress.city},{' '}
                    {order.billingAddress.state} — {order.billingAddress.pinCode}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Itemized Products Table */}
          <div className="border border-zinc-200">
            <div className="px-4 py-3 bg-zinc-50 border-b border-zinc-200 flex items-center justify-between">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#09090B]">
                <Package className="w-4 h-4" /> Ordered Items ({order.items.length} line{order.items.length === 1 ? '' : 's'} · {totalUnits} unit{totalUnits === 1 ? '' : 's'})
              </span>
              <span className="font-mono text-xs text-zinc-600">Currency: INR (₹)</span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-zinc-200 text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                  <tr>
                    <th className="py-2.5 px-4">Garment</th>
                    <th className="py-2.5 px-4">SKU</th>
                    <th className="py-2.5 px-4">Variant</th>
                    <th className="py-2.5 px-4 text-right">Unit Price</th>
                    <th className="py-2.5 px-4 text-right">Qty</th>
                    <th className="py-2.5 px-4 text-right">Line Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-zinc-100">
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-12 bg-zinc-100 border border-zinc-200 overflow-hidden shrink-0">
                            {item.image && (
                              <SafeProductImage
                                src={item.image}
                                alt={item.productName}
                                className="w-full h-full object-cover"
                              />
                            )}
                          </div>
                          <span className="font-semibold text-[#09090B]">{item.productName}</span>
                        </div>
                      </td>
                      <td className="py-3 px-4 font-mono text-xs text-zinc-600">{item.sku}</td>
                      <td className="py-3 px-4 text-xs">
                        Size <span className="font-mono font-semibold">{item.size}</span> · {item.color}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-right">
                        {formatINR(item.unitPrice)}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-xs text-right font-semibold">
                        {item.quantity}
                      </td>
                      <td className="py-3 px-4 font-mono tabular-nums text-sm font-bold text-right text-[#09090B]">
                        {formatINR(item.lineTotal)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Pricing Totals Footer */}
            <div className="bg-zinc-50 border-t border-zinc-200 px-4 py-4 flex justify-end">
              <div className="w-full sm:w-80 space-y-1.5 text-xs font-mono">
                <div className="flex justify-between text-zinc-600">
                  <span>Subtotal</span>
                  <span className="tabular-nums">{formatINR(order.subtotal)}</span>
                </div>
                {order.discountAmount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>Discount {order.couponCode ? `(${order.couponCode})` : ''}</span>
                    <span className="tabular-nums">−{formatINR(order.discountAmount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-zinc-600">
                  <span>Shipping Fee</span>
                  <span className="tabular-nums">
                    {order.shippingFee === 0 ? 'COMPLIMENTARY' : formatINR(order.shippingFee)}
                  </span>
                </div>
                <div className="flex justify-between text-sm font-bold text-[#09090B] pt-2 border-t border-zinc-300">
                  <span>Grand Total</span>
                  <span className="tabular-nums">{formatINR(order.totalAmount)}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Shipment & Tracking Timeline */}
          <div className="border border-zinc-200 p-4 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[#09090B]">
                <Truck className="w-4 h-4" /> Shipment &amp; Tracking Timeline
              </span>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onUpdateShipment(order);
                }}
                className="px-3 py-1.5 border border-zinc-300 text-[11px] font-medium uppercase tracking-wider hover:border-[#09090B]"
              >
                Update Courier / AWB
              </button>
            </div>

            {order.shipment ? (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs font-mono bg-zinc-50 p-3 border border-zinc-200">
                  <div>
                    <span className="block text-[10px] uppercase text-zinc-500">Courier Partner</span>
                    <span className="font-semibold text-[#09090B]">{order.shipment.courierName}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-zinc-500">Tracking / AWB</span>
                    <span className="font-semibold text-[#09090B]">
                      {order.shipment.trackingNumber || order.shipment.awbCode || 'Not assigned'}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-zinc-500">Delivery Status</span>
                    <span className="font-semibold text-[#09090B]">{order.shipment.deliveryStatus}</span>
                  </div>
                  <div>
                    <span className="block text-[10px] uppercase text-zinc-500">Est. Delivery</span>
                    <span className="font-semibold text-[#09090B]">
                      {order.shipment.estimatedDelivery || 'Pending'}
                    </span>
                  </div>
                </div>

                {order.shipment.events.length > 0 && (
                  <div className="space-y-2">
                    <p className="text-[11px] font-mono uppercase tracking-wider text-zinc-500">
                      Tracking Events ({order.shipment.events.length})
                    </p>
                    <div className="space-y-1.5">
                      {order.shipment.events.map((ev, idx) => (
                        <div
                          key={`${ev.timestamp}-${idx}`}
                          className="flex flex-wrap items-baseline justify-between gap-2 border border-zinc-200 px-3 py-2 text-xs"
                        >
                          <div>
                            <span className="font-semibold text-[#09090B]">{ev.status}</span>
                            <span className="text-zinc-500"> · {ev.location}</span>
                            {ev.note && <p className="text-[11px] text-zinc-600 mt-0.5">{ev.note}</p>}
                          </div>
                          <span className="font-mono text-[11px] text-zinc-500">{ev.timestamp}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <p className="text-xs text-zinc-500">No shipment record created yet for this order.</p>
            )}
          </div>

          {/* Admin Notes & Return/Cancel Requests */}
          {(order.adminNotes || (order.returnRequests && order.returnRequests.length > 0)) && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {order.adminNotes && (
                <div className="border border-amber-200 bg-amber-50 p-4 space-y-1">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase text-amber-900">
                    <FileText className="w-3.5 h-3.5" /> Internal Admin Notes
                  </div>
                  <p className="text-xs text-amber-950 leading-relaxed">{order.adminNotes}</p>
                </div>
              )}

              {order.returnRequests && order.returnRequests.length > 0 && (
                <div className="border border-zinc-200 bg-zinc-50 p-4 space-y-2">
                  <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase text-[#09090B]">
                    <RotateCcw className="w-3.5 h-3.5" /> Cancellation / Return History
                  </div>
                  {order.returnRequests.map((rr) => (
                    <div key={rr.id} className="bg-white border border-zinc-200 p-2.5 text-xs space-y-0.5">
                      <div className="flex justify-between font-mono">
                        <span className="font-bold">{rr.type} · {rr.status}</span>
                        <span>{formatINR(rr.refundAmount)}</span>
                      </div>
                      <p className="text-zinc-600">{rr.reason}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Action Bar */}
        <div className="px-6 py-4 border-t border-zinc-200 bg-zinc-50 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex flex-wrap items-center gap-2">
            {canCancel && onCancelOrder && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={async () => {
                  setBusyAction('cancel');
                  try {
                    await onCancelOrder(order);
                    onClose();
                  } finally {
                    setBusyAction(null);
                  }
                }}
                className="px-4 py-2 border border-red-300 bg-white text-red-700 text-xs font-medium uppercase tracking-wider hover:bg-red-50 disabled:opacity-50"
              >
                {busyAction === 'cancel' ? 'Cancelling...' : 'Cancel & Restore Stock'}
              </button>
            )}
            {order.paymentStatus === 'PAID' && onRefundOrder && (
              <button
                type="button"
                disabled={busyAction !== null}
                onClick={async () => {
                  setBusyAction('refund');
                  try {
                    await onRefundOrder(order.id);
                    onClose();
                  } finally {
                    setBusyAction(null);
                  }
                }}
                className="px-4 py-2 border border-red-300 bg-white text-red-700 text-xs font-medium uppercase tracking-wider hover:bg-red-50 disabled:opacity-50"
              >
                {busyAction === 'refund' ? 'Refunding...' : 'Process Refund'}
              </button>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2 border border-zinc-300 bg-white text-xs font-medium uppercase tracking-wider hover:border-[#09090B]"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
