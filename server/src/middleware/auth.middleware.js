import { prisma } from '../config/db.js';
import { ApiError } from '../utils/ApiError.js';
import { verifyAccessToken } from '../utils/jwt.js';

const USER_SAFE_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  avatarUrl: true,
  role: true,
  isActive: true,
  isEmailVerified: true,
  createdAt: true,
  updatedAt: true,
};

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  return authHeader.slice(7).trim() || null;
}

/**
 * Verifies JWT access token, loads user from DB, and rejects inactive/deleted accounts.
 */
export async function authenticateUser(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      return next(new ApiError(401, 'Authentication required. Please sign in.'));
    }

    let decoded;
    try {
      decoded = verifyAccessToken(token);
    } catch {
      return next(new ApiError(401, 'Invalid or expired access token.'));
    }

    const user = await prisma.user.findFirst({
      where: { id: decoded.sub, deletedAt: null },
      select: USER_SAFE_SELECT,
    });

    if (!user) {
      return next(new ApiError(401, 'User account no longer exists.'));
    }

    if (!user.isActive) {
      return next(new ApiError(403, 'Your account has been deactivated. Contact support.'));
    }

    req.user = user;
    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Attaches req.user if a valid access token is provided; otherwise continues as guest.
 */
export async function optionalAuthenticateUser(req, res, next) {
  try {
    const token = extractBearerToken(req);
    if (!token) {
      req.user = null;
      return next();
    }

    try {
      const decoded = verifyAccessToken(token);
      const user = await prisma.user.findFirst({
        where: { id: decoded.sub, deletedAt: null, isActive: true },
        select: USER_SAFE_SELECT,
      });
      req.user = user || null;
    } catch {
      req.user = null;
    }

    return next();
  } catch (error) {
    return next(error);
  }
}

/**
 * Role-based access control guard. Must be used after authenticateUser.
 */
export function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, 'Authentication required.'));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new ApiError(403, 'You do not have permission to perform this action.'));
    }
    return next();
  };
}
