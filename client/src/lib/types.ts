export type Role = 'customer' | 'seller' | 'admin';
export type SellerStatus = 'pending' | 'approved' | 'rejected';
export type OrderStatus = 'pending' | 'confirmed' | 'delivered' | 'cancelled';
export type OrderKind = 'shop' | 'custom';
export type LayerKind = 'icon' | 'wordart' | 'upload';

export interface PageMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface Paged<T> {
  items: T[];
  meta: PageMeta;
}

export interface User {
  id: string;
  name: string;
  username: string;
  email: string;
  emailVerified?: boolean;
  image?: string | null;
  role: Role;
  phone?: string;
  address?: string;
  area?: string;
  seller?: { companyName: string; status: SellerStatus; rejectionReason?: string };
  hasPassword?: boolean;
  providers?: string[];
  createdAt?: string;
}

export interface AdminUserRow extends User {
  isActive: boolean;
  lastLoginAt?: string;
}

export interface SellerRequest extends User {
  seller: {
    companyName: string;
    status: SellerStatus;
    rejectionReason?: string;
    document?: { url: string; mimeType?: string };
    reviewedAt?: string;
  };
}

export interface Shop {
  id: string;
  username: string;
  area?: string;
  seller: { companyName: string };
  productCount: number;
}

export interface Product {
  id: string;
  name: string;
  description?: string;
  price: number;
  colors: string[];
  sizes: string[];
  image: { url: string };
  isActive: boolean;
  seller?: { id: string; username: string; area?: string; seller?: { companyName: string } };
  createdAt: string;
}

export interface CartLine {
  id: string;
  productId: string | null;
  name: string;
  image: string | null;
  shop: string | null;
  size: string;
  color?: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
  available: boolean;
}

export interface Cart {
  items: CartLine[];
  subtotal: number;
  count: number;
}

export interface DesignLayer {
  kind: LayerKind;
  src: string;
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
}

export interface Design {
  id: string;
  name?: string;
  color: string;
  size: string;
  layers: DesignLayer[];
  unitPrice: number;
  createdAt: string;
}

export interface OrderItem {
  name: string;
  image?: string;
  unitPrice: number;
  quantity: number;
  size: string;
  color?: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  kind: OrderKind;
  customer?: { id: string; username: string; phone?: string };
  seller?: { id: string; username: string; seller?: { companyName: string } };
  items: OrderItem[];
  designSnapshot?: { color: string; size: string; layers: DesignLayer[] };
  totalPrice: number;
  status: OrderStatus;
  paymentMethod: string;
  shipping: { phone: string; address: string; area: string };
  note?: string;
  cancelReason?: string;
  statusHistory: { status: OrderStatus; at: string; note?: string }[];
  createdAt: string;
  deliveredAt?: string;
}

export interface Report {
  id: string;
  title: string;
  description: string;
  status: 'open' | 'resolved';
  adminNote?: string;
  authorRole: 'customer' | 'seller';
  author?: { id: string; username: string; email: string; seller?: { companyName: string } };
  createdAt: string;
}

export interface RatingRow {
  id: string;
  score: number;
  comment?: string;
  user?: { username: string; role: Role };
  createdAt: string;
}

export interface RatingSummary {
  average: number;
  count: number;
  distribution: Record<string, number>;
}

export interface Meta {
  areas: string[];
  sizes: string[];
  orderStatuses: OrderStatus[];
  pricing: {
    currency: string;
    basePrice: { plain: number; dyed: number };
    plainColors: string[];
    perLayer: number;
    maxLayers: number;
    maxQuantity: number;
  };
  maxUploadMb: number;
  auth?: {
    googleOAuthEnabled: boolean;
  };
}

export interface AdminStats {
  users: Record<Role, number>;
  pendingSellerRequests: number;
  orders: Record<OrderStatus, number>;
  pendingCustomOrders: number;
  revenue: number;
  openReports: number;
  rating: { average: number; count: number };
}

export interface SellerStats {
  products: number;
  orders: Record<OrderStatus, number>;
  revenue: number;
}
