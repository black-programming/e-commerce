import * as userService from '../services/user.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export async function getProfile(req, res, next) {
  try {
    const user = await userService.getUserProfile(req.user.id);
    res.status(200).json(new ApiResponse(200, { user }, 'Profile retrieved successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateProfile(req, res, next) {
  try {
    const user = await userService.updateUserProfile(req.user.id, req.body);
    res.status(200).json(new ApiResponse(200, { user }, 'Profile updated successfully'));
  } catch (error) {
    next(error);
  }
}
