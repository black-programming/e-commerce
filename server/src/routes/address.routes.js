import { Router } from 'express';
import * as addressController from '../controllers/address.controller.js';
import { authenticateUser } from '../middleware/auth.middleware.js';
import { validateParams, validateRequest } from '../middleware/validateRequest.js';
import {
  addressIdParamSchema,
  createAddressSchema,
  updateAddressSchema,
} from '../validators/address.validator.js';

const router = Router();

router.use(authenticateUser);

router.get('/', addressController.getAddresses);
router.get('/:id', validateParams(addressIdParamSchema), addressController.getAddress);
router.post('/', validateRequest(createAddressSchema), addressController.createAddress);
router.put(
  '/:id',
  validateParams(addressIdParamSchema),
  validateRequest(updateAddressSchema),
  addressController.updateAddress
);
router.patch(
  '/:id/default',
  validateParams(addressIdParamSchema),
  addressController.setDefaultAddress
);
router.delete('/:id', validateParams(addressIdParamSchema), addressController.deleteAddress);

export default router;
