// src/routes/topic.routes.js
import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import { attachSubject, restrictToSubjectEditor } from '../middleware/subject.middleware.js';
import { attachTopic } from '../middleware/topic.middleware.js';
import levelRoutes from './level.routes.js';
import {
  getTopicsBySubject,
  createTopic,
  updateTopicName,
  reorderTopics,
  exportTopicBackup,
  deleteTopicWithBackup
} from '../controllers/topic.controller.js';

const router = Router({ mergeParams: true });

// All topic routes require:
// 1. Login
// 2. Valid subject (from parent route)
// 3. Subject edit access (for mutations)
router.use(protect);
router.use(attachSubject);

// Public: Anyone with subject access can view topics
router.get('/', getTopicsBySubject);

// Protected: Only subject editors can modify
router.post('/', restrictToSubjectEditor, createTopic);
router.patch('/reorder', restrictToSubjectEditor, reorderTopics);

router.use('/:topicId', attachTopic);
router.get('/:topicId/export', restrictToSubjectEditor, exportTopicBackup);
router.delete('/:topicId', restrictTo('Admin','Dept Head'),restrictToSubjectEditor, deleteTopicWithBackup);
router.patch('/:topicId/name', restrictToSubjectEditor, updateTopicName);

router.use('/:topicId/levels', levelRoutes);
export default router;