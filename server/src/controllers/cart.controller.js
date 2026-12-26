import * as cartService from '../services/cart.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getCart(req, res, next) {
  try {
    const cart = await cartService.getCart(req.user.id);
    res.status(200).json(new ApiResponse(200, cart, 'Cart retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function addItem(req, res, next) {
  try {
    const cart = await cartService.addCartItem(req.user.id, req.body);
    res.status(200).json(new ApiResponse(200, cart, 'Item added to cart'));
  } catch (error) {
    next(error);
  }
}

export async function updateItem(req, res, next) {
  try {
    const cart = await cartService.updateCartItemQuantity(
      req.user.id,
      req.params.itemId,
      req.body
    );
    res.status(200).json(new ApiResponse(200, cart, 'Cart item updated'));
  } catch (error) {
    next(error);
  }
}

export async function removeItem(req, res, next) {
  try {
    const cart = await cartService.removeCartItem(req.user.id, req.params.itemId);
    res.status(200).json(new ApiResponse(200, cart, 'Item removed from cart'));
  } catch (error) {
    next(error);
  }
}

export async function clearCart(req, res, next) {
  try {
    const cart = await cartService.clearCart(req.user.id);
    res.status(200).json(new ApiResponse(200, cart, 'Cart cleared'));
  } catch (error) {
    next(error);
  }
}

export async function mergeCart(req, res, next) {
  try {
    const result = await cartService.mergeGuestCart(req.user.id, req.body.items);
    res.status(200).json(new ApiResponse(200, result, 'Guest cart merged successfully'));
  } catch (error) {
    next(error);
  }
}
