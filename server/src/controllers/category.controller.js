import * as categoryService from '../services/category.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getCategories(req, res, next) {
  try {
    const includeInactive = req.user?.role === 'ADMIN' && req.query.includeInactive === 'true';
    const categories = await categoryService.listCategories({ includeInactive });
    res
      .status(200)
      .json(new ApiResponse(200, categories, 'Categories retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getCategory(req, res, next) {
  try {
    const category = await categoryService.getCategoryById(req.params.id);
    res.status(200).json(new ApiResponse(200, category, 'Category retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function createCategory(req, res, next) {
  try {
    const category = await categoryService.createCategory(req.body);
    res.status(201).json(new ApiResponse(201, category, 'Category created successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateCategory(req, res, next) {
  try {
    const category = await categoryService.updateCategory(req.params.id, req.body);
    res.status(200).json(new ApiResponse(200, category, 'Category updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function deleteCategory(req, res, next) {
  try {
    await categoryService.deleteCategory(req.params.id);
    res.status(200).json(new ApiResponse(200, null, 'Category deleted successfully'));
  } catch (error) {
    next(error);
  }
}
