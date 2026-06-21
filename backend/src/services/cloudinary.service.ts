import type { UploadApiOptions, UploadApiResponse } from 'cloudinary';
import { cloudinary, CloudinaryFolder } from '../config/cloudinary';
import { assertCloudinaryConfigured } from '../config/env';
import { AppError } from '../utils/errors';
import { logger } from '../utils/logger';

export interface UploadResult {
  url: string;
  publicId: string;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  duration?: number;
  resourceType: 'image' | 'video' | 'raw';
}

function toResult(res: UploadApiResponse): UploadResult {
  return {
    url: res.secure_url,
    publicId: res.public_id,
    format: res.format,
    bytes: res.bytes,
    width: res.width,
    height: res.height,
    duration: res.duration,
    resourceType: res.resource_type as UploadResult['resourceType'],
  };
}

function streamUpload(buffer: Buffer, options: UploadApiOptions): Promise<UploadApiResponse> {
  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(options, (error, result) => {
      if (error || !result) {
        reject(new AppError(502, 'Cloudinary upload failed', 'UPLOAD_FAILED', error?.message));
        return;
      }
      resolve(result);
    });
    stream.end(buffer);
  });
}

/**
 * Upload an image buffer. Cloudinary applies automatic optimization
 * (quality:auto, format:auto) and an upper bound on dimensions.
 */
export async function uploadImage(
  buffer: Buffer,
  folder: CloudinaryFolder,
  opts: { filename?: string } = {},
): Promise<UploadResult> {
  assertCloudinaryConfigured();
  const res = await streamUpload(buffer, {
    folder,
    resource_type: 'image',
    overwrite: false,
    unique_filename: true,
    use_filename: Boolean(opts.filename),
    filename_override: opts.filename,
    transformation: [{ quality: 'auto', fetch_format: 'auto' }],
    eager: [
      { width: 400, height: 400, crop: 'fill', gravity: 'auto', quality: 'auto' }, // thumbnail
    ],
    eager_async: false,
  });
  logger.info('Image uploaded to Cloudinary', { publicId: res.public_id, folder });
  return toResult(res);
}

/** Upload an audio buffer (stored as a Cloudinary "video" resource). */
export async function uploadAudio(
  buffer: Buffer,
  folder: CloudinaryFolder,
  opts: { filename?: string } = {},
): Promise<UploadResult> {
  assertCloudinaryConfigured();
  const res = await streamUpload(buffer, {
    folder,
    resource_type: 'video', // Cloudinary handles audio under the video pipeline
    overwrite: false,
    unique_filename: true,
    use_filename: Boolean(opts.filename),
    filename_override: opts.filename,
  });
  logger.info('Audio uploaded to Cloudinary', { publicId: res.public_id, folder });
  return toResult(res);
}

/** Delete a file by public ID. */
export async function deleteFile(
  publicId: string,
  resourceType: 'image' | 'video' | 'raw' = 'image',
): Promise<void> {
  assertCloudinaryConfigured();
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType });
    logger.info('Deleted Cloudinary file', { publicId });
  } catch (err) {
    logger.warn('Failed to delete Cloudinary file', {
      publicId,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}

export interface OptimizedUrlOptions {
  width?: number;
  height?: number;
  crop?: 'fill' | 'fit' | 'scale' | 'thumb' | 'limit';
  quality?: string | number;
  format?: string;
}

/** Build an optimized delivery URL for a stored public ID. */
export function generateOptimizedUrl(
  publicId: string,
  options: OptimizedUrlOptions = {},
): string {
  const { width, height, crop = 'limit', quality = 'auto', format = 'auto' } = options;
  return cloudinary.url(publicId, {
    secure: true,
    transformation: [
      { width, height, crop, gravity: 'auto' },
      { quality, fetch_format: format },
    ],
  });
}

/** Square thumbnail URL. */
export function generateThumbnailUrl(publicId: string, size = 400): string {
  return generateOptimizedUrl(publicId, { width: size, height: size, crop: 'fill' });
}

/** Responsive URL set (srcset-friendly) for a public ID. */
export function generateResponsiveUrls(
  publicId: string,
  widths: number[] = [320, 640, 960, 1280],
): { width: number; url: string }[] {
  return widths.map((width) => ({
    width,
    url: generateOptimizedUrl(publicId, { width, crop: 'limit' }),
  }));
}

/** Signature params for secure direct (client-side) signed uploads. */
export function getSignedUploadParams(folder: CloudinaryFolder): {
  timestamp: number;
  signature: string;
  apiKey: string;
  cloudName: string;
  folder: CloudinaryFolder;
} {
  assertCloudinaryConfigured();
  const timestamp = Math.round(Date.now() / 1000);
  const signature = cloudinary.utils.api_sign_request(
    { timestamp, folder },
    cloudinary.config().api_secret as string,
  );
  return {
    timestamp,
    signature,
    apiKey: cloudinary.config().api_key as string,
    cloudName: cloudinary.config().cloud_name as string,
    folder,
  };
}
