import { v2 as cloudinary } from 'cloudinary';
import { env } from './env';

cloudinary.config({
  cloud_name: env.cloudinary.cloudName,
  api_key: env.cloudinary.apiKey,
  api_secret: env.cloudinary.apiSecret,
  secure: true,
});

export { cloudinary };

/** Cloudinary folder convention. */
export const CLOUDINARY_FOLDERS = {
  vegetables: 'freshveg/vegetables',
  orderImages: 'freshveg/orders/images',
  orderAudio: 'freshveg/orders/audio',
  admin: 'freshveg/admin',
} as const;

export type CloudinaryFolder =
  (typeof CLOUDINARY_FOLDERS)[keyof typeof CLOUDINARY_FOLDERS];
