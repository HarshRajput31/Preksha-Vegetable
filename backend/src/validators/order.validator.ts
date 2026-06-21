import { z } from 'zod';

export const orderStatusEnum = z.enum([
  'SUBMITTED',
  'VIEWED',
  'APPROVED',
  'PREPARING',
  'OUT_FOR_DELIVERY',
  'DELIVERED',
  'CANCELLED',
]);

export const orderItemSchema = z.object({
  vegetableId: z.string().uuid(),
  quantity: z.coerce.number().positive(),
});

export const createTextOrderSchema = z.object({
  items: z.array(orderItemSchema).min(1, 'At least one item is required'),
  notes: z.string().max(1000).optional(),
  deliveryAddress: z.string().max(500).optional(),
});

// Voice / photo orders carry free-form notes; files come via multipart.
export const createMediaOrderSchema = z.object({
  notes: z.string().max(1000).optional(),
  deliveryAddress: z.string().max(500).optional(),
});

export const updateStatusSchema = z.object({
  status: orderStatusEnum,
  note: z.string().max(500).optional(),
});

export const listOrderQuery = z.object({
  status: orderStatusEnum.optional(),
  type: z.enum(['TEXT', 'VOICE', 'PHOTO']).optional(),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParam = z.object({ id: z.string().uuid() });
