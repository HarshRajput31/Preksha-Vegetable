import { Prisma, Vegetable, VegetableCategory } from '@prisma/client';
import { prisma } from '../config/prisma';
import { NotFound } from '../utils/errors';
import { deleteFile } from './cloudinary.service';

function slugify(name: string): string {
  return name
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

async function uniqueSlug(name: string): Promise<string> {
  const base = slugify(name);
  let slug = base;
  let i = 1;
  // eslint-disable-next-line no-await-in-loop
  while (await prisma.vegetable.findUnique({ where: { slug } })) {
    slug = `${base}-${i++}`;
  }
  return slug;
}

export interface ListParams {
  category?: VegetableCategory;
  search?: string;
  active?: boolean;
  lowStock?: boolean;
  page: number;
  pageSize: number;
}

export async function listVegetables(params: ListParams): Promise<{
  items: Vegetable[];
  total: number;
  page: number;
  pageSize: number;
}> {
  const where: Prisma.VegetableWhereInput = {};
  if (params.category) where.category = params.category;
  if (params.active !== undefined) where.isActive = params.active;
  if (params.search) where.name = { contains: params.search, mode: 'insensitive' };

  const [itemsRaw, total] = await Promise.all([
    prisma.vegetable.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.vegetable.count({ where }),
  ]);

  // Low-stock filter applied in-memory (Decimal comparison against per-row threshold).
  const items = params.lowStock
    ? itemsRaw.filter((v) => Number(v.stockQty) <= Number(v.lowStockThreshold))
    : itemsRaw;

  return { items, total, page: params.page, pageSize: params.pageSize };
}

export async function getVegetable(id: string): Promise<Vegetable> {
  const veg = await prisma.vegetable.findUnique({ where: { id } });
  if (!veg) throw NotFound('Vegetable not found');
  return veg;
}

export async function createVegetable(
  data: Omit<Prisma.VegetableCreateInput, 'slug'>,
): Promise<Vegetable> {
  return prisma.vegetable.create({
    data: { ...data, slug: await uniqueSlug(String(data.name)) },
  });
}

export async function updateVegetable(
  id: string,
  data: Prisma.VegetableUpdateInput,
): Promise<Vegetable> {
  await getVegetable(id);
  return prisma.vegetable.update({ where: { id }, data });
}

/** Attach an uploaded image, removing any previous Cloudinary asset. */
export async function setVegetableImage(
  id: string,
  imageUrl: string,
  imagePublicId: string,
): Promise<Vegetable> {
  const veg = await getVegetable(id);
  if (veg.imagePublicId) await deleteFile(veg.imagePublicId, 'image');
  return prisma.vegetable.update({ where: { id }, data: { imageUrl, imagePublicId } });
}

export async function deleteVegetable(id: string): Promise<void> {
  const veg = await getVegetable(id);
  if (veg.imagePublicId) await deleteFile(veg.imagePublicId, 'image');
  await prisma.vegetable.delete({ where: { id } });
}

/** Decrement stock atomically; used by orders and POS sales. */
export async function decrementStock(
  tx: Prisma.TransactionClient,
  vegetableId: string,
  quantity: number,
): Promise<void> {
  await tx.vegetable.update({
    where: { id: vegetableId },
    data: { stockQty: { decrement: quantity } },
  });
}
