import { Request, Response } from 'express';
import { Role } from '@prisma/client';
import * as adminService from '../services/admin.service';
import { uploadImage } from '../services/cloudinary.service';
import { CLOUDINARY_FOLDERS } from '../config/cloudinary';
import { recordAudit } from '../services/audit.service';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequest } from '../utils/errors';

export const dashboard = asyncHandler(async (_req: Request, res: Response) => {
  const stats = await adminService.getDashboardStats();
  res.json(stats);
});

export const listUsers = asyncHandler(async (req: Request, res: Response) => {
  const result = await adminService.listUsers({
    role: req.query.role as Role | undefined,
    page: Number(req.query.page ?? 1),
    pageSize: Number(req.query.pageSize ?? 20),
  });
  res.json(result);
});

export const setRole = asyncHandler(async (req: Request, res: Response) => {
  const user = await adminService.setUserRole(req.params.id, req.body.role);
  await recordAudit({
    actorId: req.user!.id,
    action: 'admin.setRole',
    entity: 'User',
    entityId: user.id,
    metadata: { role: req.body.role },
    ip: req.ip,
  });
  res.json({ user });
});

export const setActive = asyncHandler(async (req: Request, res: Response) => {
  const user = await adminService.setUserActive(req.params.id, Boolean(req.body.isActive));
  await recordAudit({
    actorId: req.user!.id,
    action: 'admin.setActive',
    entity: 'User',
    entityId: user.id,
    metadata: { isActive: req.body.isActive },
    ip: req.ip,
  });
  res.json({ user });
});

export const adminUpload = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw BadRequest('No file provided');
  const upload = await uploadImage(req.file.buffer, CLOUDINARY_FOLDERS.admin, {
    filename: req.file.originalname,
  });
  res.status(201).json({ upload });
});
