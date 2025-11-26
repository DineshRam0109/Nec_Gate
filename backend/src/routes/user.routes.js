// src/routes/user.routes.js
import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import {
  getMyBasicProfile,
  getMyCompleteProfile
} from '../controllers/user.controller.js';

const router = Router();

// All profile routes require login
router.use(protect);

// Get basic profile for dashboard
router.get('/me/basic', getMyBasicProfile);

// Get complete profile
router.get('/me/complete', getMyCompleteProfile);

// routes/user.routes.js or admin.routes.js
export default router;