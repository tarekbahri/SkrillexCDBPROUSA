export type ClassifiedLedMediaKind = 'video' | 'image' | 'unknown';

const VIDEO_EXTENSIONS = new Set([
  'mp4',
  'm4v',
  'mov',
  'webm',
  'mkv',
  'avi',
  'ogv',
  'ogg',
  'wmv',
  'flv',
  'ts',
  'mts',
  'm2ts',
  '3gp',
  '3g2',
  'mpg',
  'mpeg',
  'f4v',
  'vob',
  'divx',
  'asf',
  'mxf',
]);

const IMAGE_EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
  'gif',
  'bmp',
  'avif',
  'svg',
  'ico',
  'tif',
  'tiff',
  'heic',
  'heif',
]);

/**
 * Accepts ANY file size (zero cap). Inspects both MIME type and filename extension so
 * mobile browsers and desktop OSes that leave `file.type` blank or `application/octet-stream`
 * for large `.mp4`, `.mov`, `.mkv`, `.webm`, `.avi`, `.m4v` files still load properly.
 */
export function classifyLedMediaFile(file: {
  name: string;
  type?: string | null;
}): ClassifiedLedMediaKind {
  const mime = (file.type ?? '').trim().toLowerCase();
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('image/')) return 'image';

  const cleanName = (file.name ?? '').trim().toLowerCase();
  const dotIdx = cleanName.lastIndexOf('.');
  if (dotIdx >= 0 && dotIdx < cleanName.length - 1) {
    const ext = cleanName.slice(dotIdx + 1);
    if (VIDEO_EXTENSIONS.has(ext)) return 'video';
    if (IMAGE_EXTENSIONS.has(ext)) return 'image';
  }

  // Fallback for generic binary containers that may still be browser-playable video
  if (mime === 'application/mp4' || mime === 'application/ogg' || mime === 'application/x-mpegurl') {
    return 'video';
  }
  return 'unknown';
}

export function inferVideoMimeType(file: { name: string; type?: string | null }): string {
  const mime = (file.type ?? '').trim();
  if (mime && mime !== 'application/octet-stream') return mime;
  const cleanName = (file.name ?? '').trim().toLowerCase();
  const ext = cleanName.includes('.') ? cleanName.slice(cleanName.lastIndexOf('.') + 1) : '';
  switch (ext) {
    case 'webm':
      return 'video/webm';
    case 'ogv':
    case 'ogg':
      return 'video/ogg';
    case 'mov':
      return 'video/quicktime';
    case 'mkv':
      return 'video/x-matroska';
    case 'avi':
      return 'video/x-msvideo';
    case 'png':
      return 'image/png';
    case 'jpg':
    case 'jpeg':
      return 'image/jpeg';
    case 'webp':
      return 'image/webp';
    case 'gif':
      return 'image/gif';
    default:
      return 'video/mp4';
  }
}

export function formatMediaFileSize(bytes: number | undefined | null): string {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes) || bytes <= 0) return '';
  const units = ['B', 'KB', 'MB', 'GB', 'TB'];
  let val = bytes;
  let idx = 0;
  while (val >= 1024 && idx < units.length - 1) {
    val /= 1024;
    idx++;
  }
  if (idx <= 1) return `${Math.round(val)} ${units[idx]}`;
  return `${val >= 100 ? val.toFixed(0) : val.toFixed(1)} ${units[idx]}`;
}

export const LED_MEDIA_FILE_ACCEPT =
  'video/*,.mp4,.m4v,.mov,.webm,.mkv,.avi,.ogv,.ogg,.ts,.mts,.m2ts,.3gp,.mpg,.mpeg,.flv,.wmv,image/*';

/** Chunk size (256 KB) for streaming arbitrary-size LED files over Dual-Screen WebRTC without OOM. */
export const DUAL_MEDIA_CHUNK_BYTES = 256 * 1024;

export function computeMediaChunkCount(totalBytes: number, chunkBytes = DUAL_MEDIA_CHUNK_BYTES): number {
  if (!Number.isFinite(totalBytes) || totalBytes <= 0) return 0;
  const safeChunk = Math.max(1024, Math.floor(chunkBytes));
  return Math.ceil(totalBytes / safeChunk);
}
