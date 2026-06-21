import { OrderStatus, Prisma, Role } from '@prisma/client';
import { prisma } from '../config/prisma';
import { NotFound } from '../utils/errors';
import { toPublicUser, PublicUser } from './auth.service';

export interface DashboardStats {
  totalOrders: number;
  revenue: number;
  activeVegetables: number;
  newCustomers: number;
  ordersByStatus: Record<string, number>;
  dailyOrders: { date: string; count: number }[];
  lowStock: { id: string; name: string; stockQty: number; lowStockThreshold: number }[];
}

export async function getDashboardStats(): Promise<DashboardStats> {
  const since = new Date();
  since.setDate(since.getDate() - 30);

  const [totalOrders, revenueAgg, activeVegetables, newCustomers, grouped, vegetables, recent] =
    await Promise.all([
      prisma.order.count(),
      prisma.order.aggregate({
        _sum: { total: true },
        where: { status: OrderStatus.DELIVERED },
      }),
      prisma.vegetable.count({ where: { isActive: true } }),
      prisma.user.count({ where: { role: Role.CUSTOMER, createdAt: { gte: since } } }),
      prisma.order.groupBy({ by: ['status'], _count: { _all: true } }),
      prisma.vegetable.findMany({ where: { isActive: true } }),
      prisma.order.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true },
      }),
    ]);

  const ordersByStatus: Record<string, number> = {};
  for (const row of grouped) ordersByStatus[row.status] = row._count._all;

  const dailyMap = new Map<string, number>();
  for (const o of recent) {
    const key = o.createdAt.toISOString().slice(0, 10);
    dailyMap.set(key, (dailyMap.get(key) ?? 0) + 1);
  }
  const dailyOrders = Array.from(dailyMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([date, count]) => ({ date, count }));

  const lowStock = vegetables
    .filter((v) => Number(v.stockQty) <= Number(v.lowStockThreshold))
    .map((v) => ({
      id: v.id,
      name: v.name,
      stockQty: Number(v.stockQty),
      lowStockThreshold: Number(v.lowStockThreshold),
    }));

  return {
    totalOrders,
    revenue: Number(revenueAgg._sum.total ?? 0),
    activeVegetables,
    newCustomers,
    ordersByStatus,
    dailyOrders,
    lowStock,
  };
}

export async function listUsers(params: {
  role?: Role;
  page: number;
  pageSize: number;
}): Promise<{ items: PublicUser[]; total: number }> {
  const where: Prisma.UserWhereInput = params.role ? { role: params.role } : {};
  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      skip: (params.page - 1) * params.pageSize,
      take: params.pageSize,
    }),
    prisma.user.count({ where }),
  ]);
  return { items: users.map(toPublicUser), total };
}

export async function setUserRole(userId: string, role: Role): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw NotFound('User not found');
  const updated = await prisma.user.update({ where: { id: userId }, data: { role } });
  return toPublicUser(updated);
}

export async function setUserActive(userId: string, isActive: boolean): Promise<PublicUser> {
  const user = await prisma.user.findUnique({ where: { id: userId } });
  if (!user) throw NotFound('User not found');
  const updated = await prisma.user.update({ where: { id: userId }, data: { isActive } });
  return toPublicUser(updated);
}
