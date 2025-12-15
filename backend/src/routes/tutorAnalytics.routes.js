// src/routes/tutorAnalytics.routes.js
import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { restrictTo } from '../middleware/auth.middleware.js';

import {
  getTutorWardDashboard,
  searchTutorStudents,
  getStudentDetailedAnalytics,
  exportIndividualStudentReport,
  exportWardSummaryReport,
  exportTestWisePerformance,
  exportSubjectWiseAnalytics
} from '../controllers/tutor.analytics.controller.js';

const router = Router();

router.use(protect);
router.use(restrictTo('Staff'));

// Dashboard routes
router.get('/dashboard', getTutorWardDashboard);
router.get('/students', searchTutorStudents);
router.get('/student/:studentId', getStudentDetailedAnalytics);

// Export routes
router.get('/export/individual/:studentId', exportIndividualStudentReport);
router.get('/export/ward-summary', exportWardSummaryReport);
router.get('/export/test-performance', exportTestWisePerformance);
router.get('/export/subject-analytics', exportSubjectWiseAnalytics);

export default router;