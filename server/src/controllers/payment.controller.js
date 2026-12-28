import * as paymentService from '../services/payment.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function createPaymentOrder(req, res, next) {
  try {
    const idempotencyKey = req.get('Idempotency-Key') || null;
    const data = await paymentService.createPaymentOrder(
      req.user.id,
      req.body.orderId,
      idempotencyKey
    );
    const statusCode = data.reused ? 200 : 201;
    res
      .status(statusCode)
      .json(
        new ApiResponse(
          statusCode,
          data,
          data.reused ? 'Existing payment order returned' : 'Payment order created successfully'
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function verifyPayment(req, res, next) {
  try {
    const { payment, alreadyVerified } = await paymentService.verifyPayment(req.user.id, req.body);
    res
      .status(200)
      .json(
        new ApiResponse(
          200,
          payment,
          alreadyVerified ? 'Payment already verified' : 'Payment verified successfully'
        )
      );
  } catch (error) {
    next(error);
  }
}

export async function recordFailure(req, res, next) {
  try {
    const payment = await paymentService.recordPaymentFailure(req.user.id, req.body);
    res.status(200).json(new ApiResponse(200, payment, 'Payment status updated'));
  } catch (error) {
    next(error);
  }
}

export async function handleRazorpayWebhook(req, res, next) {
  try {
    const signature = req.get('x-razorpay-signature');
    const eventId = req.get('x-razorpay-event-id');
    const result = await paymentService.handleWebhook(req.body, signature, eventId);
    res.status(200).json(new ApiResponse(200, result, 'Webhook processed'));
  } catch (error) {
    next(error);
  }
}

export async function getMyPayments(req, res, next) {
  try {
    const { items, pagination } = await paymentService.listCustomerPayments(
      req.user.id,
      req.validatedQuery
    );
    res
      .status(200)
      .json(ApiResponse.paginated(items, pagination, 'Payments retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getMyPayment(req, res, next) {
  try {
    const payment = await paymentService.getCustomerPaymentById(req.user.id, req.params.id);
    res.status(200).json(new ApiResponse(200, payment, 'Payment retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getOrderPayment(req, res, next) {
  try {
    const summary = await paymentService.getOrderPaymentSummary(req.user.id, req.params.id);
    res.status(200).json(new ApiResponse(200, summary, 'Order payment summary retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getAdminStats(req, res, next) {
  try {
    const stats = await paymentService.getAdminPaymentStats();
    res.status(200).json(new ApiResponse(200, stats, 'Payment stats retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getAdminPayments(req, res, next) {
  try {
    const { items, pagination } = await paymentService.listAdminPayments(req.validatedQuery);
    res
      .status(200)
      .json(ApiResponse.paginated(items, pagination, 'Payments retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getAdminPayment(req, res, next) {
  try {
    const payment = await paymentService.getAdminPaymentById(req.params.id);
    res.status(200).json(new ApiResponse(200, payment, 'Payment details retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function initiateRefund(req, res, next) {
  try {
    const result = await paymentService.initiateRefund(req.user.id, req.params.id, req.body);
    res.status(200).json(new ApiResponse(200, result, 'Refund initiated successfully'));
  } catch (error) {
    next(error);
  }
}
