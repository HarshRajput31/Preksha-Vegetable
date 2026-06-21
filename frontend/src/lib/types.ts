export type Role = 'CUSTOMER' | 'STAFF' | 'ADMIN';

export type OrderStatus =
  | 'SUBMITTED'
  | 'VIEWED'
  | 'APPROVED'
  | 'PREPARING'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED'
  | 'CANCELLED';

export type OrderType = 'TEXT' | 'VOICE' | 'PHOTO';
export type VegetableCategory = 'LEAFY' | 'ROOT' | 'FRUIT' | 'HERB' | 'OTHER';
export type PaymentMethod = 'CASH' | 'CARD' | 'UPI';

export interface User {
  id: string;
  email: string;
  name: string;
  phone?: string | null;
  role: Role;
  address?: string | null;
  avatarUrl?: string | null;
  isActive: boolean;
  createdAt: string;
}

export interface Vegetable {
  id: string;
  name: string;
  slug: string;
  category: VegetableCategory;
  price: string;
  unit: string;
  stockQty: string;
  lowStockThreshold: string;
  imageUrl?: string | null;
  imagePublicId?: string | null;
  isActive: boolean;
}

export interface Attachment {
  id: string;
  kind: 'IMAGE' | 'AUDIO';
  url: string;
  publicId: string;
  duration?: number | null;
}

export interface OrderItem {
  id: string;
  vegetableId?: string | null;
  nameSnapshot: string;
  quantity: string;
  unitPrice: string;
  lineTotal: string;
}

export interface OrderTracking {
  id: string;
  status: OrderStatus;
  note?: string | null;
  createdAt: string;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId: string;
  type: OrderType;
  status: OrderStatus;
  channel: 'ONLINE' | 'POS';
  notes?: string | null;
  subtotal: string;
  total: string;
  deliveryAddress?: string | null;
  createdAt: string;
  items: OrderItem[];
  attachments: Attachment[];
  tracking: OrderTracking[];
  customer?: { id: string; name: string; email: string; phone?: string | null };
}

export interface AppNotification {
  id: string;
  type: string;
  title: string;
  body?: string | null;
  data?: Record<string, unknown> | null;
  isRead: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalOrders: number;
  revenue: number;
  activeVegetables: number;
  newCustomers: number;
  ordersByStatus: Record<string, number>;
  dailyOrders: { date: string; count: number }[];
  lowStock: { id: string; name: string; stockQty: number; lowStockThreshold: number }[];
}

export interface Paginated<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
}
