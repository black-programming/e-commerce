import { Router } from 'express';
import * as authController from '../controllers/auth.controller.js';
import { authenticateUser, authorizeRoles } from '../middleware/auth.middleware.js';
import { authRateLimiter } from '../middleware/rateLimiter.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  registerSchema,
  resetPasswordSchema,
} from '../validators/auth.validator.js';

const router = Router();

router.post(
  '/register',
  authRateLimiter,
  validateRequest(registerSchema),
  authController.register
);
router.post('/login', authRateLimiter, validateRequest(loginSchema), authController.login);
router.post('/logout', authController.logout);
router.post('/refresh', authController.refresh);
router.get('/me', authenticateUser, authController.getMe);
router.post(
  '/forgot-password',
  authRateLimiter,
  validateRequest(forgotPasswordSchema),
  authController.forgotPassword
);
router.post(
  '/reset-password',
  authRateLimiter,
  validateRequest(resetPasswordSchema),
  authController.resetPassword
);
router.post(
  '/change-password',
  authenticateUser,
  validateRequest(changePasswordSchema),
  authController.changePassword
);

// Role-based verification endpoint for ADMIN authorization checks
router.get('/admin-check', authenticateUser, authorizeRoles('ADMIN'), (req, res) => {
  res.status(200).json(new ApiResponse(200, { role: req.user.role }, 'Admin access verified'));
});

export default router;
