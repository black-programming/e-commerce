import * as inventoryService from '../services/inventory.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getInventoryList(req, res, next) {
  try {
    const { items, pagination } = await inventoryService.listInventory(req.validatedQuery);
    res
      .status(200)
      .json(ApiResponse.paginated(items, pagination, 'Inventory retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function adjustProductInventory(req, res, next) {
  try {
    const updated = await inventoryService.adjustInventory(
      req.params.id,
      req.body,
      req.user.id
    );
    res.status(200).json(new ApiResponse(200, updated, 'Inventory updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getProductInventoryHistory(req, res, next) {
  try {
    const history = await inventoryService.getInventoryHistory(req.params.id);
    res
      .status(200)
      .json(new ApiResponse(200, history, 'Inventory history retrieved successfully'));
  } catch (error) {
    next(error);
  }
}
