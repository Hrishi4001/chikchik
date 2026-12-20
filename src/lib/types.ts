export type Currency = 'INR';

export type SizeOption = 'XS' | 'S' | 'M' | 'L' | 'XL' | '2XL' | '3XL' | '4XL' | 'Custom Fit' | string;

export interface StitchingOption {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface Review {
  id: string;
  author: string;
  rating: number;
  date: string;
  title: string;
  comment: string;
  verifiedBuyer: boolean;
  location?: string;
}

export interface Product {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  /** Collectible drop number, e.g. "01/07". */
  editionNumber?: string;
  /** Short one-line collector hook unique to this piece. */
  tagline?: string;
  /** Total pieces produced for this limited edition (e.g. 500). */
  editionSize?: number;
  /** When true, piece is sold on pre-order (pay now to lock a spot). */
  isPreorder?: boolean;
  /** Estimated dispatch window shown to pre-order buyers. */
  preorderShipWindow?: string;
  price: number; // in INR
  compareAtPrice?: number;
  category: string;
  categoryLabel: string;
  fabric: string;
  craft: string;
  origin: string;
  color: string;
  colorHex: string;
  images: string[];
  description: string;
  craftsmanshipDetails: string[];
  washCare: string[];
  sizes: SizeOption[];
  inStock: boolean;
  stockCount: number;
  isBestseller?: boolean;
  isNewArrival?: boolean;
  /** Images are cut-outs on a transparent background; the card shows no backdrop behind them. */
  transparentImages?: boolean;
  isHandwoven?: boolean;
  artisanHours?: number;
  stitchingOptions?: StitchingOption[];
  reviews: Review[];
  rating: number;
  reviewCount: number;
}

export interface CartItem {
  id: string;
  product: Product;
  selectedSize: SizeOption;
  selectedStitching?: StitchingOption;
  customMeasurements?: {
    bust?: string;
    waist?: string;
    hip?: string;
    blouseLength?: string;
  };
  quantity: number;
  unitPrice: number;
}

export interface UserAddress {
  id: string;
  fullName: string;
  phone: string;
  street: string;
  apartment?: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
  isDefault?: boolean;
}

export interface OrderItem {
  productId: string;
  productTitle: string;
  productImage: string;
  size: SizeOption;
  quantity: number;
  price: number;
  category?: string;
  stitching?: string;
}

export type PaymentMethod = 'UPI' | 'Card' | 'NetBanking' | 'Wallet' | 'COD';
export type PaymentStatus = 'Pending' | 'Paid' | 'Failed' | 'Refunded';
export type FulfillmentStatus = 'Processing' | 'Packing' | 'Quality Check' | 'Dispatched' | 'Delivered' | 'Cancelled';

export interface PaymentAttempt {
  id: string;
  at: string; // ISO
  status: 'Created' | 'Captured' | 'Failed';
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  method?: PaymentMethod;
  reason?: string;
}

export interface PaymentInfo {
  /** 'cashfree' only on legacy orders placed before the switch to Razorpay. */
  provider: 'cashfree' | 'razorpay' | 'mock' | 'cod';
  gatewayOrderId?: string;
  gatewayPaymentId?: string;
  attempts: PaymentAttempt[];
  paidAt?: string;
  refundedAt?: string;
  refundAmount?: number;
}

export interface OrderEvent {
  at: string; // ISO
  label: string;
  note?: string;
}

export interface DelhiveryScan {
  status: string;
  location: string;
  time: string;
  instructions?: string;
}

export interface DelhiveryShipmentInfo {
  waybill: string;
  pickupLocation: string;
  shippingMode: 'Surface' | 'Express';
  status?: string;
  statusLocation?: string;
  statusDateTime?: string;
  expectedDeliveryDate?: string;
  labelUrl?: string;
  pickupId?: string;
  pickupDate?: string;
  createdAt: string;
  lastTrackedAt?: string;
  cancelledAt?: string;
  scans?: DelhiveryScan[];
}

export interface Order {
  id: string;
  orderNumber: string;
  date: string; // display date
  createdAt: string; // ISO, used for analytics
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  shippingAddress: UserAddress;
  items: OrderItem[];
  subtotal: number;
  discount: number;
  promoCode?: string;
  shippingFee: number;
  shippingMethod?: 'standard' | 'express';
  total: number; // always INR
  currency: Currency;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  payment?: PaymentInfo;
  fulfillmentStatus: FulfillmentStatus;
  trackingNumber?: string;
  courier?: string;
  delhivery?: DelhiveryShipmentInfo;
  estimatedDelivery: string;
  history?: OrderEvent[];
  isSample?: boolean;
  /** When each customer/admin email went out, so webhook + browser verify never send twice. */
  notifications?: { confirmationAt?: string; adminAlertAt?: string; shippedAt?: string; deliveredAt?: string };
  /** Placed through Razorpay Magic Checkout: contact and address arrive from Razorpay after payment. */
  oneClick?: boolean;
  /** Linked abandoned cart record id, when this order was abandoned or failed checkout. */
  abandonedCartId?: string;
}

/** Checkout request; the server looks up prices itself and never trusts amounts from the browser. */
export interface OneClickOrderInput {
  phone?: string;
  items: { productId: string; size: string; quantity: number }[];
  promoCode?: string;
}

export interface PlaceOrderInput {
  customer: { name: string; email?: string; phone: string };
  address: { street: string; apartment?: string; city: string; state: string; pincode: string };
  items: { productId: string; size: string; quantity: number }[];
  promoCode?: string;
  shippingMethod: 'standard' | 'express';
  paymentMethod: 'online';
}
