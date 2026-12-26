import { Router } from 'express';
import { ROLES } from '../constants/index.js';
import * as inventoryController from '../controllers/inventory.controller.js';
import * as productController from '../controllers/product.controller.js';
import { authenticateUser, authorizeRoles } from '../middleware/auth.middleware.js';
import { validateParams, validateQuery, validateRequest } from '../middleware/validateRequest.js';
import {
  adjustInventorySchema,
  inventoryListQuerySchema,
  productIdParamSchema,
} from '../validators/product.validator.js';

const router = Router();

router.use(authenticateUser, authorizeRoles(ROLES.ADMIN));

// Product overview stats
router.get('/products/stats', productController.getProductStats);

// Inventory management & movement history
router.get(
  '/inventory',
  validateQuery(inventoryListQuerySchema),
  inventoryController.getInventoryList
);
router.patch(
  '/inventory/:id',
  validateParams(productIdParamSchema),
  validateRequest(adjustInventorySchema),
  inventoryController.adjustProductInventory
);
router.get(
  '/inventory/:id/history',
  validateParams(productIdParamSchema),
  inventoryController.getProductInventoryHistory
);

export default router;
