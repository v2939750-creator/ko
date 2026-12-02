import type { Coupon, GarmentSize, PinServiceability } from '../types/store';

export const FREE_SHIPPING_THRESHOLD_INR = 2499;
export const STANDARD_SHIPPING_FEE_INR = 99;
export const COD_HANDLING_FEE_INR = 49;

export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function calculateDiscountPct(originalPrice: number, sellingPrice: number): number {
  if (originalPrice <= 0 || sellingPrice >= originalPrice) return 0;
  return Math.round(((originalPrice - sellingPrice) / originalPrice) * 100);
}

export function evaluateCoupon(
  subtotal: number,
  coupon: Pick<Coupon, 'code' | 'type' | 'value' | 'minOrder' | 'maxDiscount' | 'active' | 'expiresAt'> | null,
  now: Date = new Date()
): { valid: boolean; discountAmount: number; reason?: string } {
  if (!coupon) {
    return { valid: false, discountAmount: 0, reason: 'Coupon code not found.' };
  }
  if (!coupon.active) {
    return { valid: false, discountAmount: 0, reason: 'This coupon is currently inactive.' };
  }
  if (coupon.expiresAt && new Date(coupon.expiresAt).getTime() < now.getTime()) {
    return { valid: false, discountAmount: 0, reason: 'This coupon has expired.' };
  }
  if (subtotal < coupon.minOrder) {
    return {
      valid: false,
      discountAmount: 0,
      reason: `Minimum order of ${formatINR(coupon.minOrder)} required for ${coupon.code}.`,
    };
  }

  let rawDiscount = 0;
  if (coupon.type === 'percent') {
    rawDiscount = Math.round((subtotal * coupon.value) / 100);
    if (coupon.maxDiscount && coupon.maxDiscount > 0) {
      rawDiscount = Math.min(rawDiscount, coupon.maxDiscount);
    }
  } else {
    rawDiscount = Math.round(coupon.value);
  }

  const discountAmount = Math.max(0, Math.min(rawDiscount, subtotal));
  return { valid: true, discountAmount };
}

export function calculateShippingFee(
  discountedSubtotal: number,
  paymentMethod: 'RAZORPAY' | 'COD' | 'DIRECT' = 'DIRECT',
  freeThreshold: number = FREE_SHIPPING_THRESHOLD_INR
): number {
  const baseShipping = discountedSubtotal >= freeThreshold || discountedSubtotal === 0 ? 0 : STANDARD_SHIPPING_FEE_INR;
  const codFee = paymentMethod === 'COD' && discountedSubtotal > 0 ? COD_HANDLING_FEE_INR : 0;
  return baseShipping + codFee;
}

export function calculateOrderTotals(params: {
  items: Array<{ unitPrice: number; quantity: number }>;
  coupon?: Pick<Coupon, 'code' | 'type' | 'value' | 'minOrder' | 'maxDiscount' | 'active' | 'expiresAt'> | null;
  paymentMethod?: 'RAZORPAY' | 'COD' | 'DIRECT';
  freeThreshold?: number;
}): {
  subtotal: number;
  discountAmount: number;
  shippingFee: number;
  totalAmount: number;
  couponError?: string;
} {
  const subtotal = params.items.reduce(
    (sum, item) => sum + Math.max(0, Math.round(item.unitPrice)) * Math.max(0, Math.floor(item.quantity)),
    0
  );

  let discountAmount = 0;
  let couponError: string | undefined;

  if (params.coupon) {
    const evalResult = evaluateCoupon(subtotal, params.coupon);
    if (evalResult.valid) {
      discountAmount = evalResult.discountAmount;
    } else {
      couponError = evalResult.reason;
    }
  }

  const netSubtotal = Math.max(0, subtotal - discountAmount);
  const shippingFee = calculateShippingFee(netSubtotal, params.paymentMethod, params.freeThreshold);
  const totalAmount = netSubtotal + shippingFee;

  return { subtotal, discountAmount, shippingFee, totalAmount, couponError };
}

export function validateIndianPinCode(pinCode: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pinCode.trim());
}

export function validateIndianPhone(phone: string): boolean {
  const digits = phone.replace(/[\s\-+]/g, '');
  return /^(?:91)?[6-9][0-9]{9}$/.test(digits);
}

export function estimatePinServiceability(pinCode: string): PinServiceability {
  const clean = pinCode.trim();
  if (!validateIndianPinCode(clean)) {
    return {
      serviceable: false,
      pinCode: clean,
      zone: 'Invalid',
      estimatedDays: 'N/A',
      courierOptions: [],
      message: 'Enter a valid 6-digit Indian PIN code.',
    };
  }

  const firstDigit = Number(clean[0]);
  // Metro & major corridors (Delhi/NCR 1, Maharashtra/Gujarat 4/3, Karnataka/TN 5/6, WB/East 7)
  const isMetroPrefix = ['110', '400', '411', '560', '600', '500', '700', '380', '122', '201'].some((p) =>
    clean.startsWith(p)
  );
  const isRemote = firstDigit === 9 || clean.startsWith('79') || clean.startsWith('194');

  if (isMetroPrefix) {
    return {
      serviceable: true,
      pinCode: clean,
      zone: 'Metro Express',
      estimatedDays: '2–3 business days',
      courierOptions: [
        { name: 'BlueDart Air Express', rate: 99, codAvailable: true, etd: '2–3 days' },
        { name: 'Delhivery Surface', rate: 79, codAvailable: true, etd: '3–4 days' },
      ],
      message: `Express delivery available to ${clean} in 2–3 business days.`,
    };
  }

  if (isRemote) {
    return {
      serviceable: true,
      pinCode: clean,
      zone: 'Rest of India / Remote',
      estimatedDays: '5–7 business days',
      courierOptions: [
        { name: 'India Post Speed / Delhivery', rate: 99, codAvailable: false, etd: '5–7 days' },
      ],
      message: `Prepaid delivery available to ${clean} in 5–7 business days.`,
    };
  }

  return {
    serviceable: true,
    pinCode: clean,
    zone: 'Standard National',
    estimatedDays: '3–5 business days',
    courierOptions: [
      { name: 'Delhivery Air', rate: 99, codAvailable: true, etd: '3–5 days' },
      { name: 'Xpressbees Standard', rate: 89, codAvailable: true, etd: '4–6 days' },
    ],
    message: `Delivery available to ${clean} in 3–5 business days (COD & Prepaid).`,
  };
}

export function isSizeInStock(
  variants: Array<{ size: GarmentSize; color: string; stock: number }>,
  size: GarmentSize,
  color?: string
): boolean {
  return variants.some(
    (v) => v.size === size && (!color || v.color.toLowerCase() === color.toLowerCase()) && v.stock > 0
  );
}

export function getVariantStock(
  variants: Array<{ size: GarmentSize; color: string; stock: number }>,
  size: GarmentSize,
  color: string
): number {
  const match = variants.find(
    (v) => v.size === size && v.color.toLowerCase() === color.toLowerCase()
  );
  return match ? match.stock : 0;
}

export function canRequestCancellation(status: string): boolean {
  return (
    status === 'PENDING' ||
    status === 'PLACED' ||
    status === 'CONFIRMED' ||
    status === 'PROCESSING' ||
    status === 'PACKED'
  );
}

export function canRequestReturn(status: string): boolean {
  return status === 'DELIVERED';
}

export const ALL_ORDER_STATUSES = [
  'PENDING',
  'PLACED',
  'CONFIRMED',
  'PROCESSING',
  'PACKED',
  'SHIPPED',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
  'RETURN_REQUESTED',
  'RETURNED',
] as const;

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function matchesOrderSearch(
  order: {
    orderNumber: string;
    customerName: string;
    customerPhone: string;
    customerEmail: string;
    shippingAddress?: { city?: string; state?: string; pinCode?: string; fullName?: string };
    shipment?: { trackingNumber?: string; awbCode?: string; courierName?: string } | null;
    items?: Array<{ productName: string; sku: string }>;
  },
  query: string
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    order.orderNumber.toLowerCase().includes(q) ||
    order.customerName.toLowerCase().includes(q) ||
    order.customerPhone.toLowerCase().includes(q) ||
    order.customerEmail.toLowerCase().includes(q) ||
    (order.shippingAddress?.fullName || '').toLowerCase().includes(q) ||
    (order.shippingAddress?.city || '').toLowerCase().includes(q) ||
    (order.shippingAddress?.pinCode || '').toLowerCase().includes(q) ||
    (order.shipment?.trackingNumber || '').toLowerCase().includes(q) ||
    (order.shipment?.awbCode || '').toLowerCase().includes(q) ||
    Boolean(order.items?.some((i) => i.productName.toLowerCase().includes(q) || i.sku.toLowerCase().includes(q)))
  );
}

export function buildOrderInvoiceHtml(order: {
  orderNumber: string;
  createdAt: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  paymentMethod: string;
  paymentStatus: string;
  orderStatus: string;
  shippingAddress: {
    fullName?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    pinCode?: string;
  };
  billingAddress: {
    fullName?: string;
    phone?: string;
    street?: string;
    city?: string;
    state?: string;
    pinCode?: string;
  };
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingFee: number;
  totalAmount: number;
  items: Array<{
    productName: string;
    sku: string;
    size: string;
    color: string;
    quantity: number;
    unitPrice: number;
    lineTotal: number;
  }>;
  shipment?: { courierName?: string; trackingNumber?: string; awbCode?: string } | null;
  payment?: { gatewayPaymentId?: string | null; gateway?: string } | null;
}): string {
  const itemRows = order.items
    .map(
      (item, idx) => `
        <tr>
          <td>${idx + 1}</td>
          <td>
            <strong>${escapeHtml(item.productName)}</strong><br/>
            <span style="color:#52525b;font-size:11px;">SKU: ${escapeHtml(item.sku)} · Size ${escapeHtml(item.size)} · ${escapeHtml(item.color)}</span>
          </td>
          <td style="text-align:right;">${item.quantity}</td>
          <td style="text-align:right;">${escapeHtml(formatINR(item.unitPrice))}</td>
          <td style="text-align:right;font-weight:600;">${escapeHtml(formatINR(item.lineTotal))}</td>
        </tr>`
    )
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>ZEVRN Invoice · ${escapeHtml(order.orderNumber)}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; color: #09090b; margin: 32px; line-height: 1.45; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 2px solid #09090b; padding-bottom: 16px; margin-bottom: 24px; }
    .brand { font-size: 26px; font-weight: 800; letter-spacing: 0.12em; text-transform: uppercase; margin: 0; }
    .meta { text-align: right; font-size: 12px; color: #52525b; }
    .grid { display: grid; grid-template-columns: 1fr 1fr; gap: 20px; margin-bottom: 24px; }
    .box { border: 1px solid #e4e4e7; padding: 14px; font-size: 12px; }
    .box h3 { margin: 0 0 8px 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.14em; color: #71717a; }
    table { width: 100%; border-collapse: collapse; margin-bottom: 24px; font-size: 13px; }
    th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #71717a; border-bottom: 1px solid #d4d4d8; padding: 10px 8px; }
    td { padding: 10px 8px; border-bottom: 1px solid #f4f4f5; vertical-align: top; }
    .totals { max-width: 320px; margin-left: auto; font-size: 13px; }
    .totals-row { display: flex; justify-content: space-between; padding: 5px 0; }
    .totals-grand { border-top: 2px solid #09090b; margin-top: 8px; padding-top: 8px; font-weight: 700; font-size: 15px; }
    .footer { margin-top: 32px; padding-top: 12px; border-top: 1px solid #e4e4e7; font-size: 11px; color: #71717a; display: flex; justify-content: space-between; }
    @media print { body { margin: 16px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <p class="brand">ZEVRN</p>
      <p style="font-size:11px;letter-spacing:0.16em;text-transform:uppercase;color:#52525b;margin:4px 0 0 0;">Wear Your Identity · zevrn.in</p>
    </div>
    <div class="meta">
      <div style="font-size:15px;font-weight:700;color:#09090b;">ORDER INVOICE</div>
      <div>Order #: <strong>${escapeHtml(order.orderNumber)}</strong></div>
      <div>Date: ${escapeHtml(order.createdAt.slice(0, 16).replace('T', ' '))}</div>
      <div>Status: ${escapeHtml(order.orderStatus)} · Payment: ${escapeHtml(order.paymentStatus)} (${escapeHtml(order.paymentMethod)})</div>
    </div>
  </div>

  <div class="grid">
    <div class="box">
      <h3>Shipping Address</h3>
      <div><strong>${escapeHtml(order.shippingAddress.fullName || order.customerName)}</strong></div>
      <div>${escapeHtml(order.shippingAddress.street || '')}</div>
      <div>${escapeHtml(order.shippingAddress.city || '')}, ${escapeHtml(order.shippingAddress.state || '')} — ${escapeHtml(order.shippingAddress.pinCode || '')}</div>
      <div>Phone: ${escapeHtml(order.shippingAddress.phone || order.customerPhone)}</div>
      ${order.customerEmail ? `<div>Email: ${escapeHtml(order.customerEmail)}</div>` : ''}
    </div>
    <div class="box">
      <h3>Billing &amp; Dispatch Details</h3>
      <div><strong>${escapeHtml(order.billingAddress.fullName || order.customerName)}</strong></div>
      <div>${escapeHtml(order.billingAddress.street || '')}</div>
      <div>${escapeHtml(order.billingAddress.city || '')}, ${escapeHtml(order.billingAddress.state || '')} — ${escapeHtml(order.billingAddress.pinCode || '')}</div>
      ${order.shipment?.courierName ? `<div style="margin-top:6px;">Courier: ${escapeHtml(order.shipment.courierName)}${order.shipment.trackingNumber ? ` · AWB ${escapeHtml(order.shipment.trackingNumber)}` : ''}</div>` : ''}
      ${order.payment?.gatewayPaymentId ? `<div>Transaction Ref: ${escapeHtml(order.payment.gatewayPaymentId)}</div>` : ''}
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>#</th>
        <th>Garment &amp; Variant</th>
        <th style="text-align:right;">Qty</th>
        <th style="text-align:right;">Unit Price</th>
        <th style="text-align:right;">Line Total</th>
      </tr>
    </thead>
    <tbody>
      ${itemRows}
    </tbody>
  </table>

  <div class="totals">
    <div class="totals-row"><span>Subtotal</span><span>${escapeHtml(formatINR(order.subtotal))}</span></div>
    ${
      order.discountAmount > 0
        ? `<div class="totals-row"><span>Discount${order.couponCode ? ` (${escapeHtml(order.couponCode)})` : ''}</span><span>−${escapeHtml(formatINR(order.discountAmount))}</span></div>`
        : ''
    }
    <div class="totals-row"><span>Shipping</span><span>${order.shippingFee === 0 ? 'Complimentary' : escapeHtml(formatINR(order.shippingFee))}</span></div>
    <div class="totals-row totals-grand"><span>Grand Total (INR)</span><span>${escapeHtml(formatINR(order.totalAmount))}</span></div>
  </div>

  <div class="footer">
    <span>ZEVRN Apparel Private Limited · Pan-India Streetwear</span>
    <span>Support: +91 7838990698 · @zevrn.in</span>
  </div>
</body>
</html>`;
}
