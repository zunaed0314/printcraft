export const ROLES = ["customer", "seller", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const SELLER_STATUSES = ["pending", "approved", "rejected"] as const;
export type SellerStatus = (typeof SELLER_STATUSES)[number];

export const AREAS = [
  "Barishal",
  "Chattagram",
  "Dhaka",
  "Khulna",
  "Mymensingh",
  "Rajshahi",
  "Rangpur",
  "Sylhet",
] as const;
export type Area = (typeof AREAS)[number];

export const SIZES = ["S", "M", "L", "XL", "XXL", "3XL"] as const;
export type Size = (typeof SIZES)[number];

export const ORDER_STATUSES = [
  "pending",
  "confirmed",
  "delivered",
  "cancelled",
] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const ORDER_KINDS = ["shop", "custom"] as const;
export type OrderKind = (typeof ORDER_KINDS)[number];

export const LAYER_KINDS = ["icon", "wordart", "upload"] as const;
export type LayerKind = (typeof LAYER_KINDS)[number];

export const REPORT_STATUSES = ["open", "resolved"] as const;
export type ReportStatus = (typeof REPORT_STATUSES)[number];

export const PAYMENT_METHODS = ["cod"] as const;

export const LIMITS = {
  maxCartItems: 50,
  maxItemQuantity: 20,
  maxCustomQuantity: 100,
  maxDesignLayers: 10,
  maxProductColors: 12,
  maxPrice: 1_000_000,
  maxSessionsPerUser: 10,
} as const;
