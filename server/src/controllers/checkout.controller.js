import * as checkoutService from '../services/checkout.service.js';
import { getShippingMethods } from '../services/shipping.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function listShippingMethods(req, res) {
  res
    .status(200)
    .json(new ApiResponse(200, getShippingMethods(), 'Shipping methods retrieved'));
}

export async function validateCheckout(req, res, next) {
  try {
    const summary = await checkoutService.validateCheckout(req.user.id, req.body);
    res.status(200).json(new ApiResponse(200, summary, 'Checkout validated successfully'));
  } catch (error) {
    next(error);
  }
}
