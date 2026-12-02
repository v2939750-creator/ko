import type { GarmentSize, Order, Product } from '../types/store';

export const FIREBASE_ID_PATTERN = /^[a-zA-Z0-9_-]+$/;

export const BLUEPRINT_LIMITS = {
  idMaxLength: 128,
  displayNameMaxLength: 120,
  emailMaxLength: 160,
  photoUrlMaxLength: 500,
  slugMaxLength: 120,
  categorySlugMaxLength: 80,
  productNameMaxLength: 160,
  skuMaxLength: 64,
  colorMaxLength: 64,
  imageMaxLength: 500,
  orderNumberMaxLength: 40,
  maxBagQty: 25,
} as const;

export function isValidFirestoreId(value: string, maxLength: number = BLUEPRINT_LIMITS.idMaxLength): boolean {
  return value.length >= 1 && value.length <= maxLength && FIREBASE_ID_PATTERN.test(value);
}

export function sanitizeSlugId(value: string, maxLength: number = BLUEPRINT_LIMITS.slugMaxLength): string {
  const cleaned = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '-')
    .replace(/-+/g, '-')
    .slice(0, maxLength);
  return cleaned || 'item';
}

export function buildUserProfilePayload(input: {
  uid: string;
  displayName: string;
  email: string;
  photoURL?: string | null;
}) {
  if (!isValidFirestoreId(input.uid)) {
    throw new Error('Invalid Firebase UID');
  }
  const displayName = (input.displayName || 'ZEVRN Member').trim().slice(0, BLUEPRINT_LIMITS.displayNameMaxLength);
  const email = input.email.trim().slice(0, BLUEPRINT_LIMITS.emailMaxLength);
  if (displayName.length < 1 || email.length < 3) {
    throw new Error('User profile requires valid name and email');
  }
  const payload: {
    uid: string;
    displayName: string;
    email: string;
    role: 'customer';
    photoURL?: string;
  } = {
    uid: input.uid,
    displayName,
    email,
    role: 'customer',
  };
  const photo = input.photoURL?.trim().slice(0, BLUEPRINT_LIMITS.photoUrlMaxLength);
  if (photo) {
    payload.photoURL = photo;
  }
  return payload;
}

export function buildWishlistItemPayload(userId: string, product: Product) {
  if (!isValidFirestoreId(userId)) {
    throw new Error('Invalid user ID');
  }
  return {
    userId,
    productId: Number(product.id),
    slug: sanitizeSlugId(product.slug, BLUEPRINT_LIMITS.slugMaxLength),
    name: product.name.trim().slice(0, BLUEPRINT_LIMITS.productNameMaxLength),
    sellingPrice: Math.max(0, Number(product.sellingPrice) || 0),
    image: (product.images[0] || '').trim().slice(0, BLUEPRINT_LIMITS.imageMaxLength),
  };
}

export function buildCatalogProductPayload(product: Product) {
  return {
    sku: product.sku.trim().slice(0, BLUEPRINT_LIMITS.skuMaxLength) || `ZVR-${product.id}`,
    name: product.name.trim().slice(0, BLUEPRINT_LIMITS.productNameMaxLength),
    slug: sanitizeSlugId(product.slug, BLUEPRINT_LIMITS.slugMaxLength),
    categorySlug: sanitizeSlugId(product.categorySlug, BLUEPRINT_LIMITS.categorySlugMaxLength),
    sellingPrice: Math.max(0, Number(product.sellingPrice) || 0),
    originalPrice: Math.max(0, Number(product.originalPrice) || 0),
    status: product.status,
    isNewArrival: Boolean(product.isNewArrival),
    isBestSeller: Boolean(product.isBestSeller),
    totalStock: Math.max(0, Number(product.totalStock) || 0),
    primaryImage: (product.images[0] || '').trim().slice(0, BLUEPRINT_LIMITS.imageMaxLength),
  };
}

export function buildCustomerOrderPayload(userUid: string, order: Order) {
  if (!isValidFirestoreId(userUid)) {
    throw new Error('Invalid user UID');
  }
  const orderNumber = sanitizeSlugId(order.orderNumber, BLUEPRINT_LIMITS.orderNumberMaxLength);
  if (orderNumber.length < 4) {
    throw new Error('Invalid order number');
  }
  return {
    orderNumber,
    userUid,
    customerName: order.customerName.trim().slice(0, BLUEPRINT_LIMITS.displayNameMaxLength) || 'Customer',
    customerEmail: order.customerEmail.trim().slice(0, BLUEPRINT_LIMITS.emailMaxLength),
    totalAmount: Math.max(0, Number(order.totalAmount) || 0),
    orderStatus: order.orderStatus,
    paymentStatus: order.paymentStatus,
    itemCount: Math.max(1, order.items.reduce((sum, i) => sum + i.quantity, 0)),
  };
}

export function buildBagItemKey(productId: number, size: GarmentSize, color: string): string {
  return sanitizeSlugId(`${productId}_${size}_${color}`, BLUEPRINT_LIMITS.idMaxLength);
}
