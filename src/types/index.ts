export type ShopView = {
  verified?: boolean;
  isOpen?: boolean;
  hours?: string;
  deliveryRadiusKm?: number;
  id: string;
  name: string;
  area: string;
  emoji: string;
  status: "active" | "restricted";
  deliveryCharge: number;
  rating: number;
  reviewCount: number;
};

// Customer ke dekhano product (costPrice ekhane nai)
export type ProductView = {
  originalPrice: number;
  salePercent: number;
  saleEndsAt: string;
  variants: VariantView[];
  bulkTiers: TierView[];
  shopVerified: boolean;
  shopOpen: boolean;
  id: string;
  shopId: string;
  shopName: string;
  shopEmoji: string;
  shopStatus: "active" | "restricted";
  shopRating: number;
  shopReviewCount: number;
  imageUrl: string;
  deliveryCharge: number;
  name: string;
  category: string;
  price: number;
  yesterdayPrice: number;
  unit: string;
  emoji: string;
  stock: number;
};

export type OrderItemView = {
  productId: string;
  name: string;
  emoji: string;
  unit: string;
  price: number;
  qty: number;
};

export type OrderView = {
  id: string;
  code: string;
  userId: string;
  shopId: string;
  shopName: string;
  items: OrderItemView[];
  subtotal: number;
  deliveryCharge: number;
  total: number;
  deliveryType: "home" | "pickup";
  customerName: string;
  phone: string;
  address: string;
  statusIndex: number;
  history: string[];
  paymentStatus: "unpaid" | "paid" | "refunded";
  paymentMethod: string;
  cancelled: boolean;
  discount: number;
  couponCode: string;
  transactionId: string;
  createdAt: string;
};

export type ReviewView = {
  id: string;
  reviewerName: string;
  productName?: string;
  rating: number;
  comment: string;
  createdAt: string;
};

// Shudhu seller/admin dekhbe (costPrice shoho)
export type SellerProductView = {
  variants: SellerVariant[];
  bulkTiers: TierView[];
  salePercent: number;
  saleEndsAt: string;
  id: string;
  name: string;
  emoji: string;
  category: string;
  unit: string;
  price: number;
  costPrice: number;
  imageUrl: string;
  stock: number;
};

export type AdminShopView = {
  approval: "pending" | "approved" | "rejected" | "legacy";
  id: string;
  name: string;
  owner: string;
  rating: number;
  reviewCount: number;
  pendingReports: number;
  sales: number;
  status: "active" | "restricted";
};

export type ReportView = {
  id: string;
  shopId: string;
  shopName: string;
  reporterName: string;
  reason: string;
  description: string;
  status: "pending" | "resolved" | "dismissed";
  date: string;
};

export type AdminLogView = {
  id: string;
  message: string;
  time: string;
};

// Kache er shop khujar result
export type NearbyShop = {
  isOpen: boolean;
  id: string;
  name: string;
  emoji: string;
  area: string;
  rating: number;
  reviewCount: number;
  deliveryCharge: number;
  lat: number;
  lng: number;
  distanceKm: number;
};
// Checkout e delivery charge er hishab
export type DeliveryQuote =
  | {
      ok: true;
      needsLocation: boolean;
      charge: number | null;
      distanceKm?: number;
      open: boolean;
      hours: string;
    }
  | { ok: false; error: string; open: boolean; hours: string };
  export type VariantView = {
  label: string;
  price: number; // flash sale hole sale er dam
  originalPrice: number;
  stock: number;
};

export type TierView = { minQty: number; percentOff: number };

export type SellerVariant = {
  label: string;
  price: number;
  costPrice: number;
  stock: number;
};

export type CouponView = {
  id: string;
  code: string;
  type: "percent" | "flat";
  value: number;
  minOrder: number;
  maxDiscount: number;
  usageLimit: number;
  perUserLimit: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
};