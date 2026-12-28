import express, { Router } from 'express';
import * as paymentController from '../controllers/payment.controller.js';

const router = Router();

// Exact raw JSON body required for Razorpay HMAC-SHA256 webhook signature verification
router.post(
  '/razorpay',
  express.raw({ type: 'application/json', limit: '1mb' }),
  paymentController.handleRazorpayWebhook
);

export default router;
