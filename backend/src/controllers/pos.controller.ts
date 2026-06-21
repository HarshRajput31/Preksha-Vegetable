import { Request, Response } from 'express';
import * as posService from '../services/pos.service';
import { recordAudit } from '../services/audit.service';
import { asyncHandler } from '../utils/asyncHandler';
import { NotFound } from '../utils/errors';

export const createSale = asyncHandler(async (req: Request, res: Response) => {
  const sale = await posService.createSale({
    cashierId: req.user!.id,
    customerId: req.body.customerId,
    paymentMethod: req.body.paymentMethod,
    taxRate: req.body.taxRate,
    items: req.body.items,
  });
  await recordAudit({
    actorId: req.user!.id,
    action: 'pos.sale.create',
    entity: 'Sale',
    entityId: sale.id,
    ip: req.ip,
  });
  res.status(201).json({ sale });
});

export const getSale = asyncHandler(async (req: Request, res: Response) => {
  const sale = await posService.getSale(req.params.id);
  if (!sale) throw NotFound('Sale not found');
  res.json({ sale });
});

export const listSales = asyncHandler(async (req: Request, res: Response) => {
  const result = await posService.listSales({
    page: Number(req.query.page ?? 1),
    pageSize: Number(req.query.pageSize ?? 20),
  });
  res.json(result);
});

export const todaySummary = asyncHandler(async (_req: Request, res: Response) => {
  const summary = await posService.todaySummary();
  res.json(summary);
});
