import { env } from '../config/env.js';
import * as authService from '../services/auth.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { parseDurationToMs } from '../utils/crypto.js';

const REFRESH_COOKIE_NAME = 'refreshToken';

function getRefreshCookieOptions() {
  return {
    httpOnly: true,
    secure: env.cookieSecure,
    sameSite: env.cookieSameSite,
    path: '/api/auth',
    maxAge: parseDurationToMs(env.refreshTokenExpiresIn),
  };
}

function getRequestMeta(req) {
  return {
    userAgent: req.get('user-agent'),
    ipAddress: req.ip,
  };
}

export async function register(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.registerUser(
      req.body,
      getRequestMeta(req)
    );

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    res
      .status(201)
      .json(new ApiResponse(201, { user, accessToken }, 'Account registered successfully'));
  } catch (error) {
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { user, accessToken, refreshToken } = await authService.loginUser(
      req.body,
      getRequestMeta(req)
    );

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    res.status(200).json(new ApiResponse(200, { user, accessToken }, 'Signed in successfully'));
  } catch (error) {
    next(error);
  }
}

export async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    const { user, accessToken, refreshToken } = await authService.refreshUserSession(
      rawRefreshToken,
      getRequestMeta(req)
    );

    res.cookie(REFRESH_COOKIE_NAME, refreshToken, getRefreshCookieOptions());
    res.status(200).json(new ApiResponse(200, { user, accessToken }, 'Session refreshed'));
  } catch (error) {
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    next(error);
  }
}

export async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies?.[REFRESH_COOKIE_NAME];
    await authService.logoutUser(rawRefreshToken);

    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
  } catch (error) {
    next(error);
  }
}

export async function getMe(req, res) {
  res.status(200).json(new ApiResponse(200, { user: req.user }, 'Authenticated user retrieved'));
}

export async function forgotPassword(req, res, next) {
  try {
    const result = await authService.requestPasswordReset(req.body.email);
    res.status(200).json(
      new ApiResponse(
        200,
        env.nodeEnv === 'test' && result.testResetToken
          ? { testResetToken: result.testResetToken }
          : null,
        'If an account exists with that email, a password reset link has been sent.'
      )
    );
  } catch (error) {
    next(error);
  }
}

export async function resetPassword(req, res, next) {
  try {
    await authService.resetPassword(req.body);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res
      .status(200)
      .json(new ApiResponse(200, null, 'Password has been reset successfully. Please sign in.'));
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req, res, next) {
  try {
    await authService.changePassword(req.user.id, req.body);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    res
      .status(200)
      .json(new ApiResponse(200, null, 'Password updated successfully. Please sign in again.'));
  } catch (error) {
    next(error);
  }
}
