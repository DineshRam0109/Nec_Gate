// src/middleware/restrictToOwnProfile.js
import { AppError } from '../utils/appError.js';

export const restrictToOwnProfile = (req, res, next) => {
  // req.user comes from protect middleware
  // Allow only if the requested userId matches logged-in user
  if (req.params.id && Number(req.params.id) !== req.user.userId) {
    return next(new AppError('You can only access your own profile', 403));
  }
  // For routes without :id (like /me), we don't need to check
  next();
};