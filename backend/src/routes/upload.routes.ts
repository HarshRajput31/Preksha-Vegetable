import { Router } from 'express';
import { z } from 'zod';
import { getSignedUploadParams } from '../services/cloudinary.service';
import { CLOUDINARY_FOLDERS, CloudinaryFolder } from '../config/cloudinary';
import { authenticate } from '../middleware/auth.middleware';
import { validate } from '../middleware/validate.middleware';
import { uploadLimiter } from '../middleware/rateLimit.middleware';
import { asyncHandler } from '../utils/asyncHandler';
import { BadRequest } from '../utils/errors';

const router = Router();

const FOLDER_KEYS = Object.keys(CLOUDINARY_FOLDERS) as (keyof typeof CLOUDINARY_FOLDERS)[];

/**
 * Returns Cloudinary signed-upload params so the client can upload directly
 * and securely (signature generated server-side, secret never exposed).
 */
router.post(
  '/sign',
  authenticate,
  uploadLimiter,
  validate({ body: z.object({ folder: z.enum(FOLDER_KEYS as [string, ...string[]]) }) }),
  asyncHandler(async (req, res) => {
    const key = req.body.folder as keyof typeof CLOUDINARY_FOLDERS;
    const folder: CloudinaryFolder = CLOUDINARY_FOLDERS[key];
    if (!folder) throw BadRequest('Invalid folder');
    res.json(getSignedUploadParams(folder));
  }),
);

export default router;
