import { Router } from 'express';
import * as userController from '../controllers/user.controller.js';
import { authenticateUser, authorizeRoles } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validateRequest.js';
import { updateProfileSchema } from '../validators/user.validator.js';

const router = Router();

router.use(authenticateUser, authorizeRoles('CUSTOMER', 'ADMIN'));

router.get('/profile', userController.getProfile);
router.put('/profile', validateRequest(updateProfileSchema), userController.updateProfile);

export default router;
