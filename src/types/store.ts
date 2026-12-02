export type GarmentSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export const ALL_SIZES: GarmentSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductVariant {
  id: number;
  productId: number;
  size: GarmentSize;
  color: string;
  stock: number;
  skuVariant: string;
}

export interface Product {
  id: number;
  sku: string;
  name: string;
  slug: string;
  categorySlug: string;
  categoryName: string;
  description: string;
  fabricInfo: string;
  washingInstructions: string;
  fitNote?: string;
  gsm?: string;
  modelInfo?: string;
  countryOfOrigin?: string;
  highlights?: string[];
  originalPrice: number;
  sellingPrice: number;
  discountPct: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  status: 'active' | 'draft' | 'archived';
  images: string[];
  colors: ProductColor[];
  variants: ProductVariant[];
  totalStock: number;
  createdAt: string;
}

export interface Category {
  id: number;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface CartItem {
  productId: number;
  slug: string;
  name: string;
  sku: string;
  image: string;
  size: GarmentSize;
  color: string;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
  maxStock: number;
}

export interface Coupon {
  id: number;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrder: number;
  maxDiscount: number | null;
  active: boolean;
  expiresAt: string | null;
}

export interface Address {
  id?: number;
  fullName: string;
  phone: string;
  email: string;
  street: string;
  city: string;
  state: string;
  pinCode: string;
  isDefault?: boolean;
}

export interface User {
  id: number;
  name: string;
  email: string;
  phone: string;
  role: 'customer' | 'admin';
  createdAt: string;
}

export type PaymentMethod = 'RAZORPAY' | 'COD' | 'DIRECT';
export type PaymentStatus = 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED';
export type OrderStatus =
  | 'PENDING'
  | 'PLACED'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'PACKED'
  | 'SHIPPED'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED'
  | 'RETURN_REQUESTED'
  | 'RETURNED';

export interface OrderItem {
  id: number;
  orderId: number;
  productId: number;
  productName: string;
  sku: string;
  size: GarmentSize;
  color: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  image: string;
}

export interface OrderPaymentDetail {
  gateway: string;
  gatewayOrderId: string | null;
  gatewayPaymentId: string | null;
  amount: number;
  currency: string;
  status: PaymentStatus;
  createdAt: string;
}

export interface OrderReturnRequest {
  id: number;
  type: 'CANCEL' | 'RETURN';
  reason: string;
  status: string;
  refundAmount: number;
  createdAt: string;
}

export interface ShipmentEvent {
  timestamp: string;
  status: string;
  location: string;
  note: string;
}

export interface Shipment {
  id: number;
  orderId: number;
  courierName: string;
  trackingNumber: string;
  awbCode: string;
  shippingLabelUrl: string | null;
  deliveryStatus: string;
  estimatedDelivery: string;
  events: ShipmentEvent[];
  updatedAt: string;
}

export interface Order {
  id: number;
  orderNumber: string;
  userId: number | null;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: Address;
  billingAddress: Address;
  subtotal: number;
  discountAmount: number;
  couponCode: string | null;
  shippingFee: number;
  totalAmount: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  orderStatus: OrderStatus;
  adminNotes?: string;
  items: OrderItem[];
  shipment: Shipment | null;
  payment?: OrderPaymentDetail | null;
  returnRequests?: OrderReturnRequest[];
  createdAt: string;
}

export interface Banner {
  id: number;
  slot: string;
  headline: string;
  subheading: string;
  ctaText: string;
  ctaLink: string;
  imageUrl: string;
  active: boolean;
}

export interface AdminStats {
  totalOrders: number;
  totalSales: number;
  pendingOrders: number;
  deliveredOrders: number;
  totalCustomers: number;
  lowStockVariants: number;
  outOfStockVariants: number;
  razorpayMode: 'test' | 'live';
  codEnabled: boolean;
  shiprocketConnected: boolean;
  supabaseConfigured?: boolean;
  salesByCategory?: Array<{ category: string; units: number; revenue: number }>;
}

export interface PinServiceability {
  serviceable: boolean;
  pinCode: string;
  zone: string;
  estimatedDays: string;
  courierOptions: Array<{
    name: string;
    rate: number;
    codAvailable: boolean;
    etd: string;
  }>;
  message: string;
}
