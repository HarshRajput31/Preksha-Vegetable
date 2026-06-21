import { api } from './api';
import type {
  DashboardStats,
  Order,
  OrderStatus,
  Paginated,
  User,
  Vegetable,
} from './types';

// ─────────────── Vegetables / inventory ───────────────
export const vegetableService = {
  list: (params?: Record<string, string | number | boolean | undefined>) =>
    api.get<Paginated<Vegetable>>('/vegetables', { params }).then((r) => r.data),
  get: (id: string) =>
    api.get<{ vegetable: Vegetable }>(`/vegetables/${id}`).then((r) => r.data.vegetable),
  create: (body: Partial<Vegetable>) =>
    api.post<{ vegetable: Vegetable }>('/vegetables', body).then((r) => r.data.vegetable),
  update: (id: string, body: Partial<Vegetable>) =>
    api.patch<{ vegetable: Vegetable }>(`/vegetables/${id}`, body).then((r) => r.data.vegetable),
  remove: (id: string) => api.delete(`/vegetables/${id}`).then(() => undefined),
  uploadImage: (id: string, file: File) => {
    const form = new FormData();
    form.append('image', file);
    return api
      .post<{ vegetable: Vegetable }>(`/vegetables/${id}/image`, form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.vegetable);
  },
};

// ─────────────── Orders ───────────────
export const orderService = {
  list: (params?: Record<string, string | number | undefined>) =>
    api.get<Paginated<Order>>('/orders', { params }).then((r) => r.data),
  get: (id: string) => api.get<{ order: Order }>(`/orders/${id}`).then((r) => r.data.order),
  mySummary: () =>
    api
      .get<{ totalOrders: number; activeOrders: number; recentOrders: Order[] }>(
        '/orders/summary/me',
      )
      .then((r) => r.data),
  createText: (body: {
    items: { vegetableId: string; quantity: number }[];
    notes?: string;
    deliveryAddress?: string;
  }) => api.post<{ order: Order }>('/orders/text', body).then((r) => r.data.order),
  createVoice: (audio: File, notes?: string, deliveryAddress?: string) => {
    const form = new FormData();
    form.append('audio', audio);
    if (notes) form.append('notes', notes);
    if (deliveryAddress) form.append('deliveryAddress', deliveryAddress);
    return api
      .post<{ order: Order }>('/orders/voice', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.order);
  },
  createPhoto: (images: File[], notes?: string, deliveryAddress?: string) => {
    const form = new FormData();
    images.forEach((f) => form.append('images', f));
    if (notes) form.append('notes', notes);
    if (deliveryAddress) form.append('deliveryAddress', deliveryAddress);
    return api
      .post<{ order: Order }>('/orders/photo', form, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      .then((r) => r.data.order);
  },
  updateStatus: (id: string, status: OrderStatus, note?: string) =>
    api.patch<{ order: Order }>(`/orders/${id}/status`, { status, note }).then((r) => r.data.order),
};

// ─────────────── Admin ───────────────
export const adminService = {
  dashboard: () => api.get<DashboardStats>('/admin/dashboard').then((r) => r.data),
  listUsers: (params?: Record<string, string | number | undefined>) =>
    api.get<{ items: User[]; total: number }>('/admin/users', { params }).then((r) => r.data),
  setRole: (id: string, role: User['role']) =>
    api.patch<{ user: User }>(`/admin/users/${id}/role`, { role }).then((r) => r.data.user),
  setActive: (id: string, isActive: boolean) =>
    api.patch<{ user: User }>(`/admin/users/${id}/active`, { isActive }).then((r) => r.data.user),
};

// ─────────────── POS ───────────────
export const posService = {
  createSale: (body: {
    customerId?: string;
    paymentMethod: 'CASH' | 'CARD' | 'UPI';
    taxRate: number;
    items: { vegetableId: string; quantity: number }[];
  }) => api.post('/pos', body).then((r) => r.data.sale),
  list: (params?: Record<string, string | number | undefined>) =>
    api.get('/pos', { params }).then((r) => r.data),
  todaySummary: () =>
    api.get<{ count: number; total: number }>('/pos/summary/today').then((r) => r.data),
};
