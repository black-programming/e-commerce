import * as productService from '../services/product.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getProducts(req, res, next) {
  try {
    const isAdmin = req.user?.role === 'ADMIN';
    const { items, pagination } = await productService.listProducts(req.validatedQuery, {
      isAdmin,
    });
    res
      .status(200)
      .json(ApiResponse.paginated(items, pagination, 'Products retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function searchProducts(req, res, next) {
  try {
    const isAdmin = req.user?.role === 'ADMIN';
    const { items, pagination } = await productService.listProducts(req.validatedQuery, {
      isAdmin,
    });
    res
      .status(200)
      .json(ApiResponse.paginated(items, pagination, 'Search results retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getProduct(req, res, next) {
  try {
    const isAdmin = req.user?.role === 'ADMIN';
    const product = await productService.getProductById(req.params.id, { isAdmin });
    res.status(200).json(new ApiResponse(200, product, 'Product retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getProductBrands(req, res, next) {
  try {
    const brands = await productService.getAvailableBrands();
    res.status(200).json(new ApiResponse(200, brands, 'Brands retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getRelatedProducts(req, res, next) {
  try {
    const limit = Math.min(Number(req.query.limit) || 4, 12);
    const items = await productService.getRelatedProducts(req.params.id, { limit });
    res.status(200).json(new ApiResponse(200, items, 'Related products retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getProductStats(req, res, next) {
  try {
    const stats = await productService.getProductStats();
    res.status(200).json(new ApiResponse(200, stats, 'Product stats retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function createProduct(req, res, next) {
  try {
    const product = await productService.createProduct(req.body, req.user.id);
    res.status(201).json(new ApiResponse(201, product, 'Product created successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateProduct(req, res, next) {
  try {
    const product = await productService.updateProduct(req.params.id, req.body, req.user.id);
    res.status(200).json(new ApiResponse(200, product, 'Product updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateProductStatus(req, res, next) {
  try {
    const product = await productService.updateProductStatus(req.params.id, req.body.isActive);
    res.status(200).json(new ApiResponse(200, product, 'Product status updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function deleteProduct(req, res, next) {
  try {
    await productService.deleteProduct(req.params.id);
    res.status(200).json(new ApiResponse(200, null, 'Product deleted successfully'));
  } catch (error) {
    next(error);
  }
}

export async function uploadProductImages(req, res, next) {
  try {
    const replaceImageId = req.body?.replaceImageId || req.query?.replaceImageId;
    const makePrimary = req.body?.makePrimary === 'true' || req.body?.makePrimary === true;

    const images = await productService.uploadProductImages(req.params.id, req.files, {
      replaceImageId,
      makePrimary,
    });
    res.status(201).json(new ApiResponse(201, images, 'Product images uploaded successfully'));
  } catch (error) {
    next(error);
  }
}

export async function deleteProductImage(req, res, next) {
  try {
    await productService.deleteProductImage(req.params.id, req.params.imageId);
    res.status(200).json(new ApiResponse(200, null, 'Product image deleted successfully'));
  } catch (error) {
    next(error);
  }
}

export async function reorderProductImages(req, res, next) {
  try {
    const images = await productService.reorderProductImages(req.params.id, req.body);
    res.status(200).json(new ApiResponse(200, images, 'Product images reordered successfully'));
  } catch (error) {
    next(error);
  }
}

export async function addVariant(req, res, next) {
  try {
    const variant = await productService.createProductVariant(req.params.id, req.body);
    res.status(201).json(new ApiResponse(201, variant, 'Product variant created successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateVariant(req, res, next) {
  try {
    const variant = await productService.updateProductVariant(
      req.params.id,
      req.params.variantId,
      req.body
    );
    res.status(200).json(new ApiResponse(200, variant, 'Product variant updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function deleteVariant(req, res, next) {
  try {
    await productService.deleteProductVariant(req.params.id, req.params.variantId);
    res.status(200).json(new ApiResponse(200, null, 'Product variant deleted successfully'));
  } catch (error) {
    next(error);
  }
}
