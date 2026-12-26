import { v2 as cloudinary } from 'cloudinary';
import crypto from 'node:crypto';
import { env } from './env.js';
import { ApiError } from '../utils/ApiError.js';

export function isCloudinaryConfigured() {
  const { cloudName, apiKey, apiSecret } = env.cloudinary;
  return (
    Boolean(cloudName && apiKey && apiSecret) &&
    cloudName !== 'your_cloud_name' &&
    apiKey !== 'your_api_key' &&
    apiSecret !== 'your_api_secret'
  );
}

if (isCloudinaryConfigured()) {
  cloudinary.config({
    cloud_name: env.cloudinary.cloudName,
    api_key: env.cloudinary.apiKey,
    api_secret: env.cloudinary.apiSecret,
    secure: true,
  });
}

/**
 * Uploads an in-memory image buffer to Cloudinary.
 */
export async function uploadImageBuffer(buffer, { folder = 'ecommerce/products' } = {}) {
  if (!isCloudinaryConfigured()) {
    if (env.nodeEnv === 'test') {
      const mockId = `test/${folder}/${crypto.randomUUID()}`;
      return {
        url: `https://res.cloudinary.com/demo/image/upload/${mockId}.jpg`,
        publicId: mockId,
      };
    }
    throw new ApiError(
      503,
      'Cloudinary is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.'
    );
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
        transformation: [{ quality: 'auto', fetch_format: 'auto' }],
      },
      (error, result) => {
        if (error) {
          return reject(new ApiError(502, `Cloudinary upload failed: ${error.message}`));
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
}

/**
 * Deletes an image asset from Cloudinary safely.
 */
export async function deleteCloudinaryAsset(publicId) {
  if (!publicId || publicId.startsWith('test/') || !isCloudinaryConfigured()) {
    return { deleted: false };
  }

  try {
    await cloudinary.uploader.destroy(publicId);
    return { deleted: true };
  } catch (error) {
    console.warn(`[Cloudinary] Failed to delete asset ${publicId}: ${error.message}`);
    return { deleted: false };
  }
}
