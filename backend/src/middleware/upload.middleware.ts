import { Request } from 'express';
import multer, { FileFilterCallback } from 'multer';
import path from 'path';
import { env } from '../config/env';
import { UnsupportedMediaType } from '../utils/errors';

export const IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
export const IMAGE_EXT = ['.jpg', '.jpeg', '.png', '.webp'];

export const AUDIO_MIME = [
  'audio/mpeg', // mp3
  'audio/mp3',
  'audio/wav',
  'audio/x-wav',
  'audio/wave',
  'audio/mp4', // m4a
  'audio/x-m4a',
  'audio/m4a',
];
export const AUDIO_EXT = ['.mp3', '.wav', '.m4a'];

function buildFilter(allowedMime: string[], allowedExt: string[], label: string) {
  return (_req: Request, file: Express.Multer.File, cb: FileFilterCallback): void => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = allowedMime.includes(file.mimetype.toLowerCase());
    const extOk = allowedExt.includes(ext);
    if (mimeOk && extOk) {
      cb(null, true);
      return;
    }
    cb(
      UnsupportedMediaType(
        `Unsupported ${label} file. Allowed: ${allowedExt.join(', ')}`,
      ) as unknown as Error,
    );
  };
}

/** In-memory storage so files stream straight to Cloudinary (never to disk/DB). */
const memoryStorage = multer.memoryStorage();

export const uploadImage = multer({
  storage: memoryStorage,
  limits: { fileSize: env.uploads.maxImageSize, files: 1 },
  fileFilter: buildFilter(IMAGE_MIME, IMAGE_EXT, 'image'),
});

export const uploadAudio = multer({
  storage: memoryStorage,
  limits: { fileSize: env.uploads.maxAudioSize, files: 1 },
  fileFilter: buildFilter(AUDIO_MIME, AUDIO_EXT, 'audio'),
});

/** Accepts up to N images (e.g. customer photo orders). */
export const uploadImages = (max = 5) =>
  multer({
    storage: memoryStorage,
    limits: { fileSize: env.uploads.maxImageSize, files: max },
    fileFilter: buildFilter(IMAGE_MIME, IMAGE_EXT, 'image'),
  });
