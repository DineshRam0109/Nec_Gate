// src/routes/practice.routes.js
import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { attachLevel } from '../middleware/level.middleware.js';
import {
  getStudentPracticeHistory,
  getLevelQuestions,
  submitPracticeAttempt
} from '../controllers/practice.controller.js';

const router = Router({ mergeParams: true });

router.use(protect);
router.use(attachLevel);

// ✅ GET practice questions (accessible by all authenticated users)
router.get('/questions', getLevelQuestions);

// ✅ SUBMIT practice attempt (Students save to DB, Staff/Admin test in preview mode)
router.post('/submit', submitPracticeAttempt);

// ✅ GET practice history (Students: own history, Staff/Admin: any student's history)
router.get('/history/:studentId', getStudentPracticeHistory);

export default router;