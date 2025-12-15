// src/routes/deptHeadAnalytics.routes.js - FIXED VERSION
import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';

import {
  getDeptHeadDashboard,
  searchDepartmentStudents,
  getDeptStudentDetailedAnalytics,
  exportDepartmentReport
} from '../controllers/depthead.analytics.controller.js';

const router = Router();

// All routes require authentication and Dept Head role
router.use(protect);
router.use(restrictTo('Dept Head'));

// Define routes
router.get('/dashboard', getDeptHeadDashboard);
router.get('/students', searchDepartmentStudents);
router.get('/student/:studentId', getDeptStudentDetailedAnalytics);
router.get('/export', exportDepartmentReport);

export default router;