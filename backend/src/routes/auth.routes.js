// routes/auth.routes.js
import { Router } from 'express';
import { 
  login, 
  logout, 
  changePassword, 
  sendForgotPassOTP, 
  verifyOTPAndResetPassword 
} from '../controllers/auth.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = Router();

// Public routes
router.post('/login', login);
router.post('/logout', logout);                    // optional, just for consistency
router.post('/forgot-password', sendForgotPassOTP);
router.post('/reset-password', verifyOTPAndResetPassword);

// Protected routes
router.patch('/change-password', protect, changePassword);

export default router;