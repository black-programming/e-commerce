import * as analyticsService from '../services/analytics.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getOverview(req, res, next) {
  try {
    const data = await analyticsService.getDashboardOverview(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Dashboard overview retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getSales(req, res, next) {
  try {
    const data = await analyticsService.getSalesAnalytics(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Sales analytics retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getRevenue(req, res, next) {
  try {
    const data = await analyticsService.getRevenueAnalytics(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Revenue analytics retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getOrders(req, res, next) {
  try {
    const data = await analyticsService.getOrderAnalytics(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Order analytics retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getProducts(req, res, next) {
  try {
    const data = await analyticsService.getProductAnalytics(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Product analytics retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getInventory(req, res, next) {
  try {
    const data = await analyticsService.getInventoryAnalytics(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Inventory analytics retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getCustomers(req, res, next) {
  try {
    const data = await analyticsService.getCustomerAnalytics(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Customer analytics retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getPayments(req, res, next) {
  try {
    const data = await analyticsService.getPaymentAnalytics(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Payment analytics retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getRecentActivity(req, res, next) {
  try {
    const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 15));
    const data = await analyticsService.getRecentActivity(limit);
    res.status(200).json(new ApiResponse(200, data, 'Recent activity retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getReport(req, res, next) {
  try {
    const report = await analyticsService.generateReport(req.params.type, req.validatedQuery);
    if (req.validatedQuery.format === 'csv') {
      res.setHeader('Content-Type', 'text/csv; charset=utf-8');
      res.setHeader(
        'Content-Disposition',
        `attachment; filename="aurelia-${report.type}-report.csv"`
      );
      return res.status(200).send(report.csv);
    }
    res.status(200).json(new ApiResponse(200, report, 'Report generated successfully'));
  } catch (error) {
    next(error);
  }
}
