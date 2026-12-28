import * as addressService from '../services/address.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getAddresses(req, res, next) {
  try {
    const addresses = await addressService.listAddresses(req.user.id);
    res
      .status(200)
      .json(new ApiResponse(200, addresses, 'Addresses retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getAddress(req, res, next) {
  try {
    const address = await addressService.getAddressById(req.user.id, req.params.id);
    res.status(200).json(new ApiResponse(200, address, 'Address retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function createAddress(req, res, next) {
  try {
    const address = await addressService.createAddress(req.user.id, req.body);
    res.status(201).json(new ApiResponse(201, address, 'Address created successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateAddress(req, res, next) {
  try {
    const address = await addressService.updateAddress(req.user.id, req.params.id, req.body);
    res.status(200).json(new ApiResponse(200, address, 'Address updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function setDefaultAddress(req, res, next) {
  try {
    const address = await addressService.setDefaultAddress(req.user.id, req.params.id);
    res
      .status(200)
      .json(new ApiResponse(200, address, 'Default address updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function deleteAddress(req, res, next) {
  try {
    await addressService.deleteAddress(req.user.id, req.params.id);
    res.status(200).json(new ApiResponse(200, null, 'Address deleted successfully'));
  } catch (error) {
    next(error);
  }
}
