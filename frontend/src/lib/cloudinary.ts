const CLOUD_NAME = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME ?? '';

/** Inject Cloudinary transformations into a delivery URL. */
function withTransform(url: string, transform: string): string {
  if (!url.includes('/upload/')) return url;
  return url.replace('/upload/', `/upload/${transform}/`);
}

/** Optimized URL: auto format + quality, optional resize. */
export function optimized(
  url: string,
  opts: { width?: number; height?: number; crop?: string } = {},
): string {
  const parts = ['f_auto', 'q_auto'];
  if (opts.width) parts.push(`w_${opts.width}`);
  if (opts.height) parts.push(`h_${opts.height}`);
  if (opts.crop) parts.push(`c_${opts.crop}`);
  return withTransform(url, parts.join(','));
}

/** Square thumbnail. */
export function thumbnail(url: string, size = 200): string {
  return withTransform(url, `f_auto,q_auto,w_${size},h_${size},c_fill,g_auto`);
}

/** Build a responsive srcSet string for <img>/<Image>. */
export function srcSet(url: string, widths: number[] = [320, 640, 960, 1280]): string {
  return widths.map((w) => `${optimized(url, { width: w, crop: 'limit' })} ${w}w`).join(', ');
}

export function buildUrl(publicId: string, transform = 'f_auto,q_auto'): string {
  if (!CLOUD_NAME) return publicId;
  return `https://res.cloudinary.com/${CLOUD_NAME}/image/upload/${transform}/${publicId}`;
}
