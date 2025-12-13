import { AppError } from '../utils/appError.js';  // ✅ ADD THIS
export const restrictToAdmin = (req, res, next) => {
  if (req.user.role !== 'Admin') {
    return next(new AppError('Access denied. Admin only.', 403));
  }
  next();
};