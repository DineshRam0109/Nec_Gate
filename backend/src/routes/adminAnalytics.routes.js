import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import {
  getAdminDashboard,
  getAdminStudents,
  getAdminStudentDetails,
  exportAdminReport,
  getTutorsList
} from '../controllers/admin.analytics.controller.js';

const router = Router();

// Protect all routes
router.use(protect);
router.use(restrictTo('Admin'));

// Routes (these will be prefixed with /api/v1/admin-analytics)
router.get('/dashboard', getAdminDashboard);
router.get('/students', getAdminStudents);
router.get('/student/:studentId', getAdminStudentDetails);
router.get('/export', exportAdminReport);
router.get('/tutors', getTutorsList);



export default router;