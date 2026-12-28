import * as orderService from '../services/order.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function placeOrder(req, res, next) {
  try {
    const idempotencyKey = req.get('Idempotency-Key') || req.body.idempotencyKey;
    const { order, idempotentReplay } = await orderService.createOrder(
      req.user.id,
      req.body,
      idempotencyKey
    );

    const statusCode = idempotentReplay ? 200 : 201;
    res
      .status(statusCode)
      .json(
        new ApiResponse(
          statusCode,
          order,
          idempotentReplay ? 'Existing order returned' : 'Order placed successfully'
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function getMyOrders(req, res, next) {
  try {
    const { items, pagination } = await orderService.listCustomerOrders(
      req.user.id,
      req.validatedQuery
    );
    res
      .status(200)
      .json(ApiResponse.paginated(items, pagination, 'Orders retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getMyOrder(req, res, next) {
  try {
    const order = await orderService.getCustomerOrderById(req.user.id, req.params.id);
    res.status(200).json(new ApiResponse(200, order, 'Order retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getMyOrderTracking(req, res, next) {
  try {
    const tracking = await orderService.getOrderTracking(req.user.id, req.params.id);
    res.status(200).json(new ApiResponse(200, tracking, 'Tracking retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function cancelMyOrder(req, res, next) {
  try {
    const order = await orderService.cancelCustomerOrder(
      req.user.id,
      req.params.id,
      req.body.reason
    );
    res.status(200).json(new ApiResponse(200, order, 'Order cancelled successfully'));
  } catch (error) {
    next(error);
  }
}

export async function requestReturn(req, res, next) {
  try {
    const order = await orderService.requestOrderReturn(
      req.user.id,
      req.params.id,
      req.body.reason
    );
    res.status(200).json(new ApiResponse(200, order, 'Return request submitted'));
  } catch (error) {
    next(error);
  }
}

// Admin handlers
export async function getAdminOrders(req, res, next) {
  try {
    const { items, pagination } = await orderService.listAdminOrders(req.validatedQuery);
    res
      .status(200)
      .json(ApiResponse.paginated(items, pagination, 'Admin orders retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getAdminOrder(req, res, next) {
  try {
    const order = await orderService.getAdminOrderById(req.params.id);
    res.status(200).json(new ApiResponse(200, order, 'Order retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateOrderStatus(req, res, next) {
  try {
    const order = await orderService.updateAdminOrderStatus(
      req.params.id,
      req.body,
      req.user.id
    );
    res.status(200).json(new ApiResponse(200, order, 'Order status updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getOrderStats(req, res, next) {
  try {
    const stats = await orderService.getAdminOrderStats();
    res.status(200).json(new ApiResponse(200, stats, 'Order stats retrieved successfully'));
  } catch (error) {
    next(error);
  }
}
