import { Request, Response } from 'express';
import { OrderType } from '@prisma/client';
import * as orderService from '../services/order.service';
import { uploadAudio, uploadImage, UploadResult } from '../services/cloudinary.service';
import { CLOUDINARY_FOLDERS } from '../config/cloudinary';
import { recordAudit } from '../services/audit.service';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequest } from '../utils/errors';

export const createTextOrder = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.createTextOrder({
    customerId: req.user!.id,
    items: req.body.items,
    notes: req.body.notes,
    deliveryAddress: req.body.deliveryAddress,
  });
  await recordAudit({
    actorId: req.user!.id,
    action: 'order.create.text',
    entity: 'Order',
    entityId: order.id,
    ip: req.ip,
  });
  res.status(201).json({ order });
});

export const createVoiceOrder = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw BadRequest('A voice recording is required');
  const upload = await uploadAudio(req.file.buffer, CLOUDINARY_FOLDERS.orderAudio, {
    filename: req.file.originalname,
  });
  const order = await orderService.createMediaOrder({
    customerId: req.user!.id,
    type: OrderType.VOICE,
    notes: req.body.notes,
    deliveryAddress: req.body.deliveryAddress,
    uploads: [upload],
  });
  await recordAudit({
    actorId: req.user!.id,
    action: 'order.create.voice',
    entity: 'Order',
    entityId: order.id,
    ip: req.ip,
  });
  res.status(201).json({ order });
});

export const createPhotoOrder = asyncHandler(async (req: Request, res: Response) => {
  const files = (req.files as Express.Multer.File[] | undefined) ?? [];
  if (files.length === 0) throw BadRequest('At least one photo is required');

  const uploads: UploadResult[] = await Promise.all(
    files.map((f) =>
      uploadImage(f.buffer, CLOUDINARY_FOLDERS.orderImages, { filename: f.originalname }),
    ),
  );

  const order = await orderService.createMediaOrder({
    customerId: req.user!.id,
    type: OrderType.PHOTO,
    notes: req.body.notes,
    deliveryAddress: req.body.deliveryAddress,
    uploads,
  });
  await recordAudit({
    actorId: req.user!.id,
    action: 'order.create.photo',
    entity: 'Order',
    entityId: order.id,
    ip: req.ip,
  });
  res.status(201).json({ order });
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.getOrder(req.params.id, req.user!);
  res.json({ order });
});

export const list = asyncHandler(async (req: Request, res: Response) => {
  const q = req.query as { status?: never; type?: never; page?: never; pageSize?: never };
  const result = await orderService.listOrders({
    requester: req.user!,
    status: q.status,
    type: q.type,
    page: Number(req.query.page ?? 1),
    pageSize: Number(req.query.pageSize ?? 20),
  });
  res.json(result);
});

export const updateStatus = asyncHandler(async (req: Request, res: Response) => {
  const order = await orderService.updateOrderStatus(
    req.params.id,
    req.body.status,
    req.user!,
    req.body.note,
  );
  await recordAudit({
    actorId: req.user!.id,
    action: 'order.updateStatus',
    entity: 'Order',
    entityId: order.id,
    metadata: { status: req.body.status },
    ip: req.ip,
  });
  res.json({ order });
});

export const mySummary = asyncHandler(async (req: Request, res: Response) => {
  const summary = await orderService.customerSummary(req.user!.id);
  res.json(summary);
});
