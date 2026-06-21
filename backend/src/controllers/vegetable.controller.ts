import { Request, Response } from 'express';
import * as vegService from '../services/vegetable.service';
import { uploadImage } from '../services/cloudinary.service';
import { CLOUDINARY_FOLDERS } from '../config/cloudinary';
import { recordAudit } from '../services/audit.service';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequest } from '../utils/errors';

export const list = asyncHandler(async (req: Request, res: Response) => {
  const result = await vegService.listVegetables(req.query as never);
  res.json(result);
});

export const getOne = asyncHandler(async (req: Request, res: Response) => {
  const veg = await vegService.getVegetable(req.params.id);
  res.json({ vegetable: veg });
});

export const create = asyncHandler(async (req: Request, res: Response) => {
  const veg = await vegService.createVegetable(req.body);
  await recordAudit({
    actorId: req.user!.id,
    action: 'vegetable.create',
    entity: 'Vegetable',
    entityId: veg.id,
    ip: req.ip,
  });
  res.status(201).json({ vegetable: veg });
});

export const update = asyncHandler(async (req: Request, res: Response) => {
  const veg = await vegService.updateVegetable(req.params.id, req.body);
  await recordAudit({
    actorId: req.user!.id,
    action: 'vegetable.update',
    entity: 'Vegetable',
    entityId: veg.id,
    ip: req.ip,
  });
  res.json({ vegetable: veg });
});

export const remove = asyncHandler(async (req: Request, res: Response) => {
  await vegService.deleteVegetable(req.params.id);
  await recordAudit({
    actorId: req.user!.id,
    action: 'vegetable.delete',
    entity: 'Vegetable',
    entityId: req.params.id,
    ip: req.ip,
  });
  res.status(204).send();
});

export const uploadVegetableImage = asyncHandler(async (req: Request, res: Response) => {
  if (!req.file) throw BadRequest('No image file provided');
  const result = await uploadImage(req.file.buffer, CLOUDINARY_FOLDERS.vegetables, {
    filename: req.file.originalname,
  });
  const veg = await vegService.setVegetableImage(req.params.id, result.url, result.publicId);
  res.status(201).json({ vegetable: veg, upload: result });
});
