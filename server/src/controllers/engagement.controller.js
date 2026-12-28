import * as engagementService from '../services/engagement.service.js';
import * as notificationService from '../services/notification.service.js';
import * as reviewService from '../services/review.service.js';
import * as wishlistService from '../services/wishlist.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

// Wishlist
export async function getWishlist(req, res, next) {
  try {
    const data = await wishlistService.getWishlist(req.user.id);
    res.status(200).json(new ApiResponse(200, data, 'Wishlist retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function addToWishlist(req, res, next) {
  try {
    const data = await wishlistService.addToWishlist(req.user.id, req.body.productId);
    res.status(201).json(new ApiResponse(201, data, 'Added to wishlist'));
  } catch (error) {
    next(error);
  }
}

export async function removeWishlistItem(req, res, next) {
  try {
    const data = await wishlistService.removeWishlistItem(req.user.id, req.params.itemId);
    res.status(200).json(new ApiResponse(200, data, 'Removed from wishlist'));
  } catch (error) {
    next(error);
  }
}

export async function clearWishlist(req, res, next) {
  try {
    const data = await wishlistService.clearWishlist(req.user.id);
    res.status(200).json(new ApiResponse(200, data, 'Wishlist cleared'));
  } catch (error) {
    next(error);
  }
}

// Reviews
export async function getProductReviews(req, res, next) {
  try {
    const data = await reviewService.getProductReviews(req.params.productId, req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Reviews retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function createProductReview(req, res, next) {
  try {
    const review = await reviewService.createReview(
      req.user.id,
      req.params.productId,
      req.body
    );
    res.status(201).json(new ApiResponse(201, review, 'Review submitted successfully'));
  } catch (error) {
    next(error);
  }
}

export async function updateReview(req, res, next) {
  try {
    const review = await reviewService.updateReview(req.user.id, req.params.reviewId, req.body);
    res.status(200).json(new ApiResponse(200, review, 'Review updated successfully'));
  } catch (error) {
    next(error);
  }
}

export async function deleteReview(req, res, next) {
  try {
    const result = await reviewService.deleteReview(
      req.user.id,
      req.user.role,
      req.params.reviewId
    );
    res.status(200).json(new ApiResponse(200, result, 'Review deleted successfully'));
  } catch (error) {
    next(error);
  }
}

export async function listAdminReviews(req, res, next) {
  try {
    const data = await reviewService.listAdminReviews(req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Reviews retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function updateAdminReviewStatus(req, res, next) {
  try {
    const review = await reviewService.updateReviewStatus(req.params.reviewId, req.body.status);
    res.status(200).json(new ApiResponse(200, review, 'Review status updated'));
  } catch (error) {
    next(error);
  }
}

// Notifications
export async function getNotifications(req, res, next) {
  try {
    const data = await notificationService.listNotifications(req.user.id, req.validatedQuery);
    res.status(200).json(new ApiResponse(200, data, 'Notifications retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function getUnreadNotificationCount(req, res, next) {
  try {
    const data = await notificationService.getUnreadCount(req.user.id);
    res.status(200).json(new ApiResponse(200, data, 'Unread count retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function markNotificationRead(req, res, next) {
  try {
    const data = await notificationService.markNotificationRead(
      req.user.id,
      req.params.notificationId
    );
    res.status(200).json(new ApiResponse(200, data, 'Notification marked as read'));
  } catch (error) {
    next(error);
  }
}

export async function markAllNotificationsRead(req, res, next) {
  try {
    const data = await notificationService.markAllNotificationsRead(req.user.id);
    res.status(200).json(new ApiResponse(200, data, 'All notifications marked as read'));
  } catch (error) {
    next(error);
  }
}

export async function deleteNotification(req, res, next) {
  try {
    const data = await notificationService.deleteNotification(
      req.user.id,
      req.params.notificationId
    );
    res.status(200).json(new ApiResponse(200, data, 'Notification deleted'));
  } catch (error) {
    next(error);
  }
}

// Recently Viewed
export async function getRecentlyViewed(req, res, next) {
  try {
    const data = await engagementService.getRecentlyViewed(req.user.id);
    res.status(200).json(new ApiResponse(200, data, 'Recently viewed products retrieved'));
  } catch (error) {
    next(error);
  }
}

export async function recordRecentlyViewed(req, res, next) {
  try {
    const data = await engagementService.recordRecentlyViewed(req.user.id, req.params.productId);
    res.status(200).json(new ApiResponse(200, data, 'Recently viewed recorded'));
  } catch (error) {
    next(error);
  }
}

export async function clearRecentlyViewed(req, res, next) {
  try {
    const data = await engagementService.clearRecentlyViewed(req.user.id);
    res.status(200).json(new ApiResponse(200, data, 'Recently viewed history cleared'));
  } catch (error) {
    next(error);
  }
}

// Recommendations
export async function getRecommendations(req, res, next) {
  try {
    const data = await engagementService.getRecommendations({
      userId: req.user?.id || null,
      limit: req.validatedQuery.limit,
      excludeId: req.validatedQuery.excludeId,
    });
    res.status(200).json(new ApiResponse(200, data, 'Recommendations retrieved'));
  } catch (error) {
    next(error);
  }
}
