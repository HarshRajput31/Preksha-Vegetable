import { PaymentMethod, Prisma, Sale } from '@prisma/client';
import { prisma } from '../config/prisma';
import { BadRequest } from '../utils/errors';

const SALE_INCLUDE = {
  items: { include: { vegetable: { select: { name: true, unit: true } } } },
  cashier: { select: { id: true, name: true } },
  customer: { select: { id: true, name: true } },
} satisfies Prisma.SaleInclude;

async function nextSaleNumber(tx: Prisma.TransactionClient): Promise<string> {
  const count = await tx.sale.count();
  return `POS-${(count + 1).toString().padStart(5, '0')}`;
}

interface CreateSaleInput {
  cashierId: string;
  customerId?: string;
  paymentMethod: PaymentMethod;
  taxRate: number;
  items: { vegetableId: string; quantity: number }[];
}

/** Record an in-store POS sale and decrement stock atomically. */
export async function createSale(input: CreateSaleInput): Promise<Sale> {
  return prisma.$transaction(async (tx) => {
    const vegIds = input.items.map((i) => i.vegetableId);
    const vegs = await tx.vegetable.findMany({ where: { id: { in: vegIds } } });
    const vegMap = new Map(vegs.map((v) => [v.id, v]));

    let subtotal = 0;
    const itemData = input.items.map((item) => {
      const veg = vegMap.get(item.vegetableId);
      if (!veg) throw BadRequest(`Vegetable ${item.vegetableId} not found`);
      if (Number(veg.stockQty) < item.quantity) {
        throw BadRequest(`Insufficient stock for ${veg.name}`);
      }
      const unitPrice = Number(veg.price);
      const lineTotal = unitPrice * item.quantity;
      subtotal += lineTotal;
      return { vegetableId: veg.id, quantity: item.quantity, unitPrice, lineTotal };
    });

    for (const item of input.items) {
      await tx.vegetable.update({
        where: { id: item.vegetableId },
        data: { stockQty: { decrement: item.quantity } },
      });
    }

    const tax = +(subtotal * input.taxRate).toFixed(2);
    const total = +(subtotal + tax).toFixed(2);

    return tx.sale.create({
      data: {
        saleNumber: await nextSaleNumber(tx),
        cashierId: input.cashierId,
        customerId: input.customerId,
        paymentMethod: input.paymentMethod,
        subtotal,
        tax,
        total,
        items: { create: itemData },
      },
      include: SALE_INCLUDE,
    });
  });
}

export async function getSale(id: string): Promise<Sale | null> {
  return prisma.sale.findUnique({ where: { id }, include: SALE_INCLUDE });
}

export async function listSales(params: { page: number; pageSize: number }): Promise<{
  items: Sale[];
  total: number;
}> {
  const [items, total] = await Promise.all([
    prisma.sale.findMany({
      include: SALE_INCLUDE,
      orderBy: { createdAt: 'desc' },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.sale.count(),
  ]);
  return { items, total };
}

/** Daily POS totals for the cashier/admin terminal. */
export async function todaySummary(): Promise<{ count: number; total: number }> {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const agg = await prisma.sale.aggregate({
    where: { createdAt: { gte: start } },
    _count: { _all: true },
    _sum: { total: true },
  });
  return { count: agg._count._all, total: Number(agg._sum.total ?? 0) };
}
