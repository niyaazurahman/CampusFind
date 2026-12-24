import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { put } from '@vercel/blob';

/**
 * Storage Abstraction Service for CampusFind
 * Uses Vercel Blob when BLOB_READ_WRITE_TOKEN is configured,
 * and falls back to local file storage in public/uploads for local dev/tests.
 */

const UPLOADS_DIR = process.env.UPLOAD_DIR
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(process.cwd(), 'public', 'uploads');
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

export interface StoredFileResult {
  url: string;
  filename: string;
  sizeBytes: number;
  mimeType: string;
}

export async function storeImageBase64(
  base64Data: string,
  originalFilename?: string
): Promise<StoredFileResult> {
  // Check if it's already a regular HTTP URL
  if (base64Data.startsWith('http://') || base64Data.startsWith('https://')) {
    const url = new URL(base64Data);
    if (url.protocol !== 'https:' && process.env.NODE_ENV === 'production') {
      throw new Error('Remote image URLs must use HTTPS in production.');
    }
    return {
      url: base64Data,
      filename: originalFilename || 'remote-image',
      sizeBytes: 0,
      mimeType: 'image/jpeg',
    };
  }

  const matches = base64Data.match(/^data:([A-Za-z0-9.+/-]+);base64,(.+)$/);
  let declaredMimeType: string | undefined;
  let buffer: Buffer;

  if (matches && matches.length === 3) {
    declaredMimeType = matches[1].toLowerCase();
    buffer = Buffer.from(matches[2], 'base64');
  } else {
    buffer = Buffer.from(base64Data, 'base64');
  }

  if (buffer.length === 0 || buffer.length > MAX_IMAGE_BYTES) {
    throw new Error('Image size must be between 1 byte and 5 MB.');
  }

  const detectedMimeType = detectImageMime(buffer);
  if (!detectedMimeType) {
    throw new Error('Only JPEG, PNG, GIF, and WebP images are accepted.');
  }

  if (
    declaredMimeType &&
    declaredMimeType !== detectedMimeType &&
    !(declaredMimeType === 'image/jpg' && detectedMimeType === 'image/jpeg')
  ) {
    throw new Error('The declared image MIME type does not match the file contents.');
  }

  const extMap: Record<string, string> = {
    'image/jpeg': '.jpg',
    'image/png': '.png',
    'image/webp': '.webp',
    'image/gif': '.gif',
  };

  const ext = extMap[detectedMimeType];
  const uniqueId = crypto.randomUUID().slice(0, 12);
  const filename = `item-${Date.now()}-${uniqueId}${ext}`;

  if (process.env.BLOB_READ_WRITE_TOKEN) {
    const blob = await put(`uploads/${filename}`, buffer, {
      access: 'public',
      contentType: detectedMimeType,
    });
    return {
      url: blob.url,
      filename,
      sizeBytes: buffer.length,
      mimeType: detectedMimeType,
    };
  }

  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }

  const filePath = path.join(UPLOADS_DIR, filename);
  await fs.promises.writeFile(filePath, buffer);

  // Return public URL path
  return {
    url: `/uploads/${filename}`,
    filename,
    sizeBytes: buffer.length,
    mimeType: detectedMimeType,
  };
}

function detectImageMime(buffer: Buffer): string | undefined {
  if (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  ) {
    return 'image/jpeg';
  }

  if (
    buffer.length >= 8 &&
    buffer.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])
    )
  ) {
    return 'image/png';
  }

  if (
    buffer.length >= 6 &&
    (buffer.subarray(0, 6).toString('ascii') === 'GIF87a' ||
      buffer.subarray(0, 6).toString('ascii') === 'GIF89a')
  ) {
    return 'image/gif';
  }

  if (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return 'image/webp';
  }

  return undefined;
}
