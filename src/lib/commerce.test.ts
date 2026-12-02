import test from 'node:test';
import assert from 'node:assert/strict';
import {
  buildOrderInvoiceHtml,
  calculateDiscountPct,
  calculateOrderTotals,
  calculateShippingFee,
  canRequestCancellation,
  canRequestReturn,
  estimatePinServiceability,
  evaluateCoupon,
  getVariantStock,
  isSizeInStock,
  matchesOrderSearch,
  validateIndianPhone,
  validateIndianPinCode,
} from './commerce';

test('calculateDiscountPct computes accurate rounded discount', () => {
  assert.equal(calculateDiscountPct(2499, 1899), 24);
  assert.equal(calculateDiscountPct(2000, 2000), 0);
  assert.equal(calculateDiscountPct(0, 1000), 0);
});

test('evaluateCoupon respects minimum order, caps, and expiry', () => {
  const percentCoupon = {
    code: 'ZEVRN10',
    type: 'percent' as const,
    value: 10,
    minOrder: 1999,
    maxDiscount: 600,
    active: true,
    expiresAt: null,
  };

  const belowMin = evaluateCoupon(1500, percentCoupon);
  assert.equal(belowMin.valid, false);
  assert.equal(belowMin.discountAmount, 0);

  const valid = evaluateCoupon(4000, percentCoupon);
  assert.equal(valid.valid, true);
  assert.equal(valid.discountAmount, 400);

  const capped = evaluateCoupon(10000, percentCoupon);
  assert.equal(capped.valid, true);
  assert.equal(capped.discountAmount, 600);

  const expired = evaluateCoupon(4000, {
    ...percentCoupon,
    expiresAt: '2020-01-01T00:00:00.000Z',
  }, new Date('2026-01-01T00:00:00.000Z'));
  assert.equal(expired.valid, false);
});

test('calculateShippingFee applies free shipping threshold and COD fee', () => {
  assert.equal(calculateShippingFee(2500, 'DIRECT'), 0);
  assert.equal(calculateShippingFee(1899, 'DIRECT'), 99);
  assert.equal(calculateShippingFee(2500, 'RAZORPAY'), 0);
  assert.equal(calculateShippingFee(1899, 'RAZORPAY'), 99);
  assert.equal(calculateShippingFee(2500, 'COD'), 49);
  assert.equal(calculateShippingFee(1899, 'COD'), 148);
});

test('calculateOrderTotals computes authoritative server-grade totals', () => {
  const totals = calculateOrderTotals({
    items: [
      { unitPrice: 1899, quantity: 2 },
      { unitPrice: 4499, quantity: 1 },
    ],
    coupon: {
      code: 'FIRST500',
      type: 'flat',
      value: 500,
      minOrder: 3499,
      maxDiscount: null,
      active: true,
      expiresAt: null,
    },
    paymentMethod: 'RAZORPAY',
  });
  assert.equal(totals.subtotal, 8297);
  assert.equal(totals.discountAmount, 500);
  assert.equal(totals.shippingFee, 0);
  assert.equal(totals.totalAmount, 7797);
});

test('Indian PIN code & phone validation and serviceability', () => {
  assert.equal(validateIndianPinCode('400001'), true);
  assert.equal(validateIndianPinCode('012345'), false);
  assert.equal(validateIndianPinCode('40001'), false);

  assert.equal(validateIndianPhone('9876543210'), true);
  assert.equal(validateIndianPhone('+91 9876543210'), true);
  assert.equal(validateIndianPhone('1234567890'), false);

  const metro = estimatePinServiceability('400001');
  assert.equal(metro.serviceable, true);
  assert.equal(metro.zone, 'Metro Express');

  const invalid = estimatePinServiceability('000000');
  assert.equal(invalid.serviceable, false);
});

test('Variant stock and order cancellation/return rules', () => {
  const variants = [
    { size: 'S' as const, color: 'Obsidian', stock: 0 },
    { size: 'M' as const, color: 'Obsidian', stock: 5 },
  ];
  assert.equal(isSizeInStock(variants, 'S', 'Obsidian'), false);
  assert.equal(isSizeInStock(variants, 'M', 'Obsidian'), true);
  assert.equal(getVariantStock(variants, 'M', 'Obsidian'), 5);

  assert.equal(canRequestCancellation('PENDING'), true);
  assert.equal(canRequestCancellation('CONFIRMED'), true);
  assert.equal(canRequestCancellation('PROCESSING'), true);
  assert.equal(canRequestCancellation('SHIPPED'), false);
  assert.equal(canRequestReturn('DELIVERED'), true);
  assert.equal(canRequestReturn('PLACED'), false);
});

test('matchesOrderSearch and buildOrderInvoiceHtml work safely across order fields', () => {
  const order = {
    orderNumber: 'ZVR-2026-1001',
    createdAt: '2026-11-26 11:20',
    customerName: 'Aarav <script>alert(1)</script> Mehta',
    customerEmail: 'aarav@zevrn.in',
    customerPhone: '9876543210',
    paymentMethod: 'RAZORPAY',
    paymentStatus: 'PAID',
    orderStatus: 'SHIPPED',
    shippingAddress: {
      fullName: '',
      phone: '9876543210',
      street: '14 Linking Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400050',
    },
    billingAddress: {
      fullName: 'Aarav Mehta',
      phone: '9876543210',
      street: '14 Linking Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400050',
    },
    subtotal: 3798,
    discountAmount: 0,
    couponCode: null,
    shippingFee: 0,
    totalAmount: 3798,
    items: [
      {
        productName: 'Monolith Boxy Oversized Tee',
        sku: 'ZVR-OST-001',
        size: 'L',
        color: 'Obsidian Black',
        quantity: 2,
        unitPrice: 1899,
        lineTotal: 3798,
      },
    ],
    shipment: {
      courierName: 'BlueDart Air Express',
      trackingNumber: 'ZVRBD8849201',
      awbCode: 'AWB8849201',
    },
    payment: {
      gateway: 'RAZORPAY',
      gatewayPaymentId: 'pay_seed_1001',
    },
  };

  assert.equal(matchesOrderSearch(order, 'ZVRBD8849201'), true);
  assert.equal(matchesOrderSearch(order, 'ZVR-OST-001'), true);
  assert.equal(matchesOrderSearch(order, '400050'), true);
  assert.equal(matchesOrderSearch(order, 'nonexistent'), false);

  const html = buildOrderInvoiceHtml(order);
  assert.equal(html.includes('ZVR-2026-1001'), true);
  assert.equal(html.includes('Monolith Boxy Oversized Tee'), true);
  assert.equal(html.includes('<script>alert(1)</script>'), false);
  assert.equal(html.includes('&lt;script&gt;alert(1)&lt;/script&gt;'), true);
});
