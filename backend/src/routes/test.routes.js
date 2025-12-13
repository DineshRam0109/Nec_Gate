// src/routes/test.routes.js
import express from 'express';
import {
  createTest,
  assignTest,
  uploadTestQuestionsBulk,
  addQuestionsToTest,
  getAllTests,
  getMyTests,
  startTest,
  submitTest,
  searchTests,
  getTestLeaderboard,
  exportTestResults,
  getGlobalTestLeaderboard
} from '../controllers/test.controller.js';
import { protect } from '../middleware/auth.middleware.js';

const router = express.Router();

// Apply protect middleware to all routes
router.use(protect);

// Test Management Routes (Admin/Staff/Dept Head)
router.post('/create', createTest);
router.post('/:testId/assign', assignTest);
router.post('/upload-bulk', uploadTestQuestionsBulk);
router.post('/:testId/add-questions', addQuestionsToTest);

// Test Search & Listing
router.get('/all', getAllTests);
router.get('/search', searchTests);

// Student Test Routes
router.get('/my-tests', getMyTests);
router.get('/:testId/start', startTest);
router.post('/:testId/submit', submitTest);

// Leaderboard Routes
router.get('/:testId/leaderboard', getTestLeaderboard);
router.get('/leaderboard/global', getGlobalTestLeaderboard);

// Export Results (Only Admin/Staff/Dept Head)
router.get('/:testId/export-results', exportTestResults);

export default router;