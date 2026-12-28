import { getCart } from '../services/cart.service.js';
import * as couponService from '../services/coupon.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getAvailableCoupons(req, res, next) {
  try {
    const coupons = await couponService.listAvailableCoupons();
    res
      .status(200)
      .json(new ApiResponse(200, coupons, 'Available coupons retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function validateCoupon(req, res, next) {
  try {
    const cart = await getCart(req.user.id);
    const subtotalPaise = Math.round(Number(cart.subtotal || 0) * 100);

    const result = await couponService.validateCouponForSubtotal({
      code: req.body.code,
      subtotalPaise,
      userId: req.user.id,
    });

    res.status(200).json(
      new ApiResponse(
        200,
        {
          valid: true,
          coupon: result.coupon,
          discount: result.discountAmount,
          subtotal: cart.subtotal,
        },
        `Coupon "${result.coupon.code}" applied successfully`
      )
    );
  } catch (error) {
    next(error);
  }
}

export async function getAdminCoupons(req, res, next) {
  try {
    const coupons = await couponService.listAdminCoupons();
    res.status(200).json(new ApiResponse(200, coupons, 'Coupons retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function createAdminCoupon(req, res, next) {
  try {
    const coupon = await couponService.createCoupon(req.body);
    res.status(201).json(new ApiResponse(201, coupon, 'Coupon created successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateAdminCoupon(req, res, next) {
  try {
    const coupon = await couponService.updateCoupon(req.params.id, req.body);
    res.status(200).json(new ApiResponse(200, coupon, 'Coupon updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function deleteAdminCoupon(req, res, next) {
  try {
    const result = await couponService.deleteCoupon(req.params.id);
    res.status(200).json(new ApiResponse(200, result, 'Coupon deleted successfully'));
  } catch (error) {
    next(error);
  }
}
