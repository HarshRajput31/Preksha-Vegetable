import { z } from 'zod';

export const createSaleSchema = z.object({
  customerId: z.string().uuid().optional(),
  paymentMethod: z.enum(['CASH', 'CARD', 'UPI']).default('CASH'),
  taxRate: z.coerce.number().min(0).max(1).default(0),
  items: z
    .array(
      z.object({
        vegetableId: z.string().uuid(),
        quantity: z.coerce.number().positive(),
      }),
    )
    .min(1, 'A sale needs at least one item'),
});

export const listSaleQuery = z.object({
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});
