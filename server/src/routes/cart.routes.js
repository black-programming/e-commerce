import { Router } from 'express';
import * as cartController from '../controllers/cart.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateParams, validateRequest } from '../middleware/validateRequest.js';
import {
  addCartItemSchema,
  cartItemIdParamSchema,
  mergeGuestCartSchema,
  updateCartItemSchema,
} from '../validators/cart.validator.js';

const router = Router();

// All cart routes require an authenticated user
router.use(authenticateUser);

router.get('/', cartController.getCart);
router.post('/items', validateRequest(addCartItemSchema), cartController.addItem);
router.patch(
  '/items/:itemId',
  validateParams(cartItemIdParamSchema),
  validateRequest(updateCartItemSchema),
  cartController.updateItem
);
router.delete('/items/:itemId', validateParams(cartItemIdParamSchema), cartController.removeItem);
router.delete('/', cartController.clearCart);
router.post('/merge', validateRequest(mergeGuestCartSchema), cartController.mergeCart);

export default router;
