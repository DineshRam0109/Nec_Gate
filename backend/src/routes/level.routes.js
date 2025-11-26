// level.routes.js - FIXED with proper route ordering
import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { attachTopic } from '../middleware/topic.middleware.js';
import { restrictToSubjectEditor } from '../middleware/subject.middleware.js';
import { attachLevel } from '../middleware/level.middleware.js';
import practiceRoutes from './practice.routes.js';
import {
  getLevelsByTopic,
  createLevelWithQuestions,
  reorderLevels,
  parseBulkQuestions,
  updateLevelQuestions,
  updateLevelName,
  exportLevelBackup,
  deleteLevelWithBackup,
  toggleLevelLock,
  getLevelQuestionsWithAnswers,
  addQuestionToLevel,
  deleteQuestionFromLevel
} from '../controllers/level.controller.js';

import multer from 'multer';

const upload = multer({
  storage: multer.memoryStorage(), // Store in memory for processing
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (req, file, cb) => {
    if (
      file.mimetype.includes('spreadsheet') || 
      file.mimetype.includes('excel') || 
      file.originalname.endsWith('.xlsx') ||
      file.originalname.endsWith('.xls')
    ) {
      cb(null, true);
    } else {
      cb(new Error('Only Excel files (.xlsx, .xls) are allowed'));
    }
  }
});

const router = Router({ mergeParams: true });

router.use(protect);
router.use(attachTopic);

// ========================================
// TOPIC-LEVEL ROUTES (no :levelId)
// ========================================

// Get all levels for a topic (accessible by all authenticated users)
router.get('/', getLevelsByTopic);

// Create new level with questions (Subject Editors only)
router.post('/', restrictToSubjectEditor, createLevelWithQuestions);

// Parse bulk questions from Excel file (Subject Editors only)
router.post('/parse-bulk', restrictToSubjectEditor, upload.single('file'), parseBulkQuestions);

// Reorder levels within a topic (Subject Editors only)
router.patch('/reorder', restrictToSubjectEditor, reorderLevels);

// ========================================
// LEVEL-SPECIFIC ROUTES (with :levelId)
// ========================================

// ⚠️ CRITICAL: Specific routes MUST come BEFORE /:levelId/practice
// Otherwise Express will match /:levelId/practice before /questions-with-answers

// Get questions WITH correct answers (for management view)
router.get('/:levelId/questions-with-answers', attachLevel, restrictToSubjectEditor, getLevelQuestionsWithAnswers);

// Add single question to level (manual add)
router.post('/:levelId/questions', attachLevel, restrictToSubjectEditor, addQuestionToLevel);

// Update existing questions in bulk
router.patch('/:levelId/questions', attachLevel, restrictToSubjectEditor, updateLevelQuestions);

// Delete specific question from level
router.delete('/:levelId/questions/:questionId', attachLevel, restrictToSubjectEditor, deleteQuestionFromLevel);

// Update level name and threshold percentage
router.patch('/:levelId/name', attachLevel, restrictToSubjectEditor, updateLevelName);

// Toggle level lock status (locked/unlocked)
router.patch('/:levelId/toggle-lock', attachLevel, restrictToSubjectEditor, toggleLevelLock);

// Export level as backup (download zip)
router.get('/:levelId/export', attachLevel, restrictToSubjectEditor, exportLevelBackup);

// Delete level and download backup
router.delete('/:levelId', attachLevel, restrictToSubjectEditor, deleteLevelWithBackup);

// ========================================
// PRACTICE ROUTES (nested)
// ========================================
// This MUST be last to avoid route conflicts
router.use('/:levelId/practice', practiceRoutes);

export default router;