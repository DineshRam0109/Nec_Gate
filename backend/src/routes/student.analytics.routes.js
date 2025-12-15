// src/routes/student.analytics.routes.js
import express from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import { getMyAnalytics, exportMyReport } from '../controllers/student.analytics.controller.js';

const router = express.Router();

// ==================== STUDENT ANALYTICS ROUTES ====================

// Students can view their own analytics
router.get('/my-analytics', protect, restrictTo('Student'), getMyAnalytics);

// Students can export their own report
router.get('/export/my-report', protect, restrictTo('Student'), exportMyReport);

export default router;