import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  BLUEPRINT_LIMITS,
  buildBagItemKey,
  buildCatalogProductPayload,
  buildCustomerOrderPayload,
  buildUserProfilePayload,
  buildWishlistItemPayload,
  isValidFirestoreId,
} from './src/lib/firebaseValidation';
import type { Order, Product } from './src/types/store';

test('firestore.rules enforces default-deny, email verification, and PII isolation', () => {
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.match(rules, /rules_version\s*=\s*'2';/);
  assert.match(rules, /match \/\{document=\*\*\}\s*\{\s*allow read, write: if false;\s*\}/);
  assert.match(rules, /request\.auth\.token\.email_verified == true/);
  assert.match(rules, /zevrn74@gmail\.com/);
  assert.match(rules, /allow get: if docId == 'connection';/);
});

test('firebaseValidation enforces Dirty Dozen constraints matching firebase-blueprint.json', () => {
  assert.equal(isValidFirestoreId('user_123-abc'), true);
  assert.equal(isValidFirestoreId('a'.repeat(300)), false);
  assert.equal(isValidFirestoreId('../bad/path'), false);

  const profile = buildUserProfilePayload({
    uid: 'uid_abc123',
    displayName: 'A'.repeat(200),
    email: 'buyer@zevrn.in',
    photoURL: 'https://example.com/avatar.jpg',
  });
  assert.equal(profile.role, 'customer');
  assert.equal(profile.displayName.length, BLUEPRINT_LIMITS.displayNameMaxLength);

  assert.throws(() =>
    buildUserProfilePayload({
      uid: 'bad/uid',
      displayName: 'Test',
      email: 'test@zevrn.in',
    })
  );

  const sampleProduct: Product = {
    id: 7,
    sku: 'ZVR-TEE-01',
    name: 'Monolith Boxy Oversized Tee',
    slug: 'monolith-boxy-oversized-tee',
    categorySlug: 'oversized-t-shirts',
    categoryName: 'Oversized T-Shirts',
    description: '280 GSM tee',
    fabricInfo: '100% Cotton',
    washingInstructions: 'Cold wash',
    fitNote: 'Boxy',
    gsm: '280 GSM',
    modelInfo: '',
    countryOfOrigin: 'India',
    highlights: [],
    originalPrice: 2499,
    sellingPrice: 1899,
    discountPct: 24,
    isNewArrival: true,
    isBestSeller: false,
    status: 'active',
    images: ['/src/assets/images/product_oversized_tee_obsidian_1795937926001.jpg'],
    colors: [{ name: 'Obsidian Black', hex: '#0F0F12' }],
    variants: [],
    totalStock: 12,
    createdAt: '2026-12-01',
  };

  const wishlist = buildWishlistItemPayload('uid_abc123', sampleProduct);
  assert.equal(wishlist.userId, 'uid_abc123');
  assert.equal(wishlist.slug, 'monolith-boxy-oversized-tee');

  const catalog = buildCatalogProductPayload(sampleProduct);
  assert.equal(catalog.status, 'active');

  const sampleOrder: Order = {
    id: 1,
    orderNumber: 'ZEVRN-1042',
    userId: 1,
    customerName: 'Aarav',
    customerEmail: 'aarav@zevrn.in',
    customerPhone: '9876543210',
    shippingAddress: {
      fullName: 'Aarav',
      phone: '9876543210',
      email: 'aarav@zevrn.in',
      street: 'MG Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400001',
    },
    billingAddress: {
      fullName: 'Aarav',
      phone: '9876543210',
      email: 'aarav@zevrn.in',
      street: 'MG Road',
      city: 'Mumbai',
      state: 'Maharashtra',
      pinCode: '400001',
    },
    subtotal: 1899,
    discountAmount: 0,
    couponCode: null,
    shippingFee: 0,
    totalAmount: 1899,
    paymentMethod: 'RAZORPAY',
    paymentStatus: 'PAID',
    orderStatus: 'CONFIRMED',
    adminNotes: '',
    createdAt: '2026-12-01',
    items: [
      {
        id: 1,
        orderId: 1,
        productId: 7,
        productName: 'Monolith Boxy Oversized Tee',
        sku: 'ZVR-TEE-01',
        size: 'L',
        color: 'Obsidian Black',
        quantity: 1,
        unitPrice: 1899,
        lineTotal: 1899,
        image: '',
      },
    ],
    shipment: null,
    payment: null,
    returnRequests: [],
  };

  const fsOrder = buildCustomerOrderPayload('uid_abc123', sampleOrder);
  assert.equal(fsOrder.orderNumber, 'ZEVRN-1042');
  assert.equal(fsOrder.itemCount, 1);
  assert.equal(buildBagItemKey(7, 'L', 'Obsidian Black'), '7_L_Obsidian-Black');
});
