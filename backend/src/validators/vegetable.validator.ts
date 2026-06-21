import { z } from 'zod';

export const vegetableCategory = z.enum(['LEAFY', 'ROOT', 'FRUIT', 'HERB', 'OTHER']);

export const createVegetableSchema = z.object({
  name: z.string().min(2).max(120),
  category: vegetableCategory.default('OTHER'),
  price: z.coerce.number().positive(),
  unit: z.string().min(1).max(20).default('kg'),
  stockQty: z.coerce.number().min(0).default(0),
  lowStockThreshold: z.coerce.number().min(0).default(5),
  isActive: z.coerce.boolean().default(true),
});

export const updateVegetableSchema = createVegetableSchema.partial();

export const listVegetableQuery = z.object({
  category: vegetableCategory.optional(),
  search: z.string().max(120).optional(),
  active: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => (v === undefined ? undefined : v === 'true')),
  lowStock: z
    .enum(['true', 'false'])
    .optional()
    .transform((v) => v === 'true'),
  page: z.coerce.number().int().min(1).default(1),
  pageSize: z.coerce.number().int().min(1).max(100).default(20),
});

export const idParam = z.object({ id: z.string().uuid() });
