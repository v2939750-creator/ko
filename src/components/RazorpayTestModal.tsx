import React, { useState } from 'react';
import { Lock, ShieldCheck, X } from 'lucide-react';
import { apiRequest } from '../lib/api';
import { formatINR } from '../lib/commerce';
import type { Order } from '../types/store';

interface RazorpayTestModalProps {
  open: boolean;
  orderNumber: string;
  razorpayOrderId: string;
  amountInr: number;
  customerEmail: string;
  customerPhone: string;
  onSuccess: (verifiedOrder: Order) => void;
  onFailure: (message: string) => void;
}

export function RazorpayTestModal({
  open,
  orderNumber,
  razorpayOrderId,
  amountInr,
  customerEmail,
  customerPhone,
  onSuccess,
  onFailure,
}: RazorpayTestModalProps) {
  const [methodTab, setMethodTab] = useState<'UPI' | 'CARD' | 'NETBANKING' | 'WALLET'>('UPI');
  const [upiId, setUpiId] = useState('success@razorpay');
  const [bank, setBank] = useState('HDFC Bank');
  const [processing, setProcessing] = useState(false);

  if (!open) return null;

  const handleAuthorizeSuccess = async () => {
    setProcessing(true);
    try {
      const auth = await apiRequest<{
        razorpay_order_id: string;
        razorpay_payment_id: string;
        razorpay_signature: string;
      }>('/api/payments/test-authorize', {
        method: 'POST',
        body: JSON.stringify({ razorpayOrderId }),
      });

      const methodDetail =
        methodTab === 'UPI'
          ? `UPI (${upiId || 'success@razorpay'})`
          : methodTab === 'NETBANKING'
          ? `Netbanking (${bank})`
          : methodTab;

      const verifyRes = await apiRequest<{ verified: boolean; order: Order }>('/api/payments/verify', {
        method: 'POST',
        body: JSON.stringify({
          orderNumber,
          ...auth,
          methodDetail,
        }),
      });
      onSuccess(verifyRes.order);
    } catch (err) {
      onFailure(err instanceof Error ? err.message : 'Payment verification failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleSimulateFailure = async () => {
    setProcessing(true);
    try {
      await apiRequest('/api/payments/fail', {
        method: 'POST',
        body: JSON.stringify({ orderNumber, reason: 'Payment declined or cancelled in Razorpay Test Mode' }),
      });
    } catch {
      // ignore
    } finally {
      setProcessing(false);
      onFailure('Payment cancelled or declined. Inventory has been restored.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Razorpay Checkout">
      <div className="bg-white w-full max-w-md border border-zinc-200 shadow-2xl overflow-hidden">
        {/* Top Gateway Header */}
        <div className="bg-[#09090B] text-white px-6 py-4 flex items-center justify-between">
          <div>
            <p className="text-[11px] uppercase tracking-[0.2em] text-zinc-400">Razorpay · Test Mode</p>
            <p className="font-display text-xl font-bold tracking-wider uppercase">ZEVRN Apparel</p>
          </div>
          <div className="text-right">
            <p className="text-lg font-mono tabular-nums font-semibold">{formatINR(amountInr)}</p>
            <p className="text-[11px] text-zinc-400 font-mono">{orderNumber}</p>
          </div>
        </div>

        {/* Method Tabs */}
        <div className="grid grid-cols-4 border-b border-zinc-200 bg-zinc-50 text-[11px] font-medium uppercase tracking-wider">
          {(['UPI', 'CARD', 'NETBANKING', 'WALLET'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setMethodTab(tab)}
              className={`py-3 border-b-2 transition-colors ${
                methodTab === tab
                  ? 'border-[#09090B] text-[#09090B] bg-white font-semibold'
                  : 'border-transparent text-zinc-500 hover:text-zinc-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="p-6 space-y-5">
          <div className="text-xs text-zinc-500 flex items-center justify-between">
            <span>{customerEmail}</span>
            <span className="font-mono">{customerPhone}</span>
          </div>

          {methodTab === 'UPI' && (
            <div className="space-y-2">
              <label htmlFor="rzp-upi" className="block text-xs font-medium uppercase tracking-wider text-zinc-700">
                UPI ID / VPA (GPay, PhonePe, Paytm)
              </label>
              <input
                id="rzp-upi"
                type="text"
                value={upiId}
                onChange={(e) => setUpiId(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 focus:outline-none focus:border-[#09090B]"
              />
            </div>
          )}

          {methodTab === 'CARD' && (
            <div className="space-y-3 text-xs">
              <div>
                <label className="block font-medium uppercase tracking-wider text-zinc-700 mb-1">
                  Test Card Number (Visa / Mastercard / RuPay)
                </label>
                <input
                  type="text"
                  readOnly
                  value="4111 1111 1111 1111"
                  className="w-full px-3.5 py-2.5 bg-zinc-50 border border-zinc-300 font-mono text-zinc-800"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  readOnly
                  value="12/29"
                  aria-label="Expiry"
                  className="px-3.5 py-2.5 bg-zinc-50 border border-zinc-300 font-mono text-zinc-800"
                />
                <input
                  type="text"
                  readOnly
                  value="123"
                  aria-label="CVV"
                  className="px-3.5 py-2.5 bg-zinc-50 border border-zinc-300 font-mono text-zinc-800"
                />
              </div>
            </div>
          )}

          {methodTab === 'NETBANKING' && (
            <div className="space-y-2">
              <label htmlFor="rzp-bank" className="block text-xs font-medium uppercase tracking-wider text-zinc-700">
                Select Indian Bank
              </label>
              <select
                id="rzp-bank"
                value={bank}
                onChange={(e) => setBank(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm border border-zinc-300 bg-white focus:outline-none focus:border-[#09090B]"
              >
                <option>HDFC Bank</option>
                <option>ICICI Bank</option>
                <option>State Bank of India</option>
                <option>Axis Bank</option>
                <option>Kotak Mahindra Bank</option>
              </select>
            </div>
          )}

          {methodTab === 'WALLET' && (
            <p className="text-xs text-zinc-600 bg-zinc-50 border border-zinc-200 p-3.5">
              Supported test wallets: Amazon Pay, PhonePe Wallet, Mobikwik, Freecharge.
            </p>
          )}

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={processing}
              onClick={handleAuthorizeSuccess}
              className="w-full py-3.5 bg-[#09090B] text-white text-xs font-medium tracking-[0.16em] uppercase hover:bg-zinc-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <Lock className="w-3.5 h-3.5" />
              {processing ? 'Verifying Signature...' : `Pay ${formatINR(amountInr)}`}
            </button>

            <button
              type="button"
              disabled={processing}
              onClick={handleSimulateFailure}
              className="w-full py-2.5 border border-zinc-300 text-xs font-medium text-zinc-600 hover:text-red-700 hover:border-red-300 transition-colors flex items-center justify-center gap-1.5"
            >
              <X className="w-3.5 h-3.5" />
              Cancel / Simulate Payment Failure
            </button>
          </div>

          <div className="flex items-center justify-center gap-1.5 text-[11px] text-zinc-500 pt-1">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>HMAC-SHA256 Server Signature Verified</span>
          </div>
        </div>
      </div>
    </div>
  );
}
