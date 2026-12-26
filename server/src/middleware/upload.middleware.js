import multer from 'multer';
import { ApiError } from '../utils/ApiError.js';

const ALLOWED_MIME_TYPES = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/avif',
]);

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
    files: 6,
  },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new ApiError(400, 'Invalid image format. Allowed formats: JPEG, PNG, WebP, AVIF.')
      );
    }
    return cb(null, true);
  },
});

function hasValidImageSignature(buffer) {
  if (!buffer || buffer.length < 12) return false;
  // JPEG: FF D8 FF
  if (buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return true;
  // PNG: 89 50 4E 47
  if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
    return true;
  }
  // WebP: RIFF....WEBP
  if (
    buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buffer.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return true;
  }
  // AVIF: ....ftyp
  if (buffer.subarray(4, 8).toString('ascii') === 'ftyp') return true;
  return false;
}

export function uploadProductImagesMiddleware(req, res, next) {
  upload.array('images', 6)(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new ApiError(400, 'Image exceeds maximum allowed size of 5 MB.'));
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
          return next(new ApiError(400, 'Maximum 6 images can be uploaded at once.'));
        }
        return next(new ApiError(400, err.message));
      }
      return next(err);
    }

    const files = req.files || [];
    for (const file of files) {
      if (!hasValidImageSignature(file.buffer)) {
        return next(
          new ApiError(400, `File "${file.originalname}" is not a valid image file.`)
        );
      }
    }

    return next();
  });
}
