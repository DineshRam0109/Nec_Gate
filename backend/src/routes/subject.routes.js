// src/routes/subject.routes.js
import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import { attachSubject, restrictToSubjectEditor } from '../middleware/subject.middleware.js';

import subjectMemberRoutes from './subjectMember.routes.js';
import topicRoutes from './topic.routes.js';

import {
  getSubjects,
  createSubject,
  updateSubjectName,
  toggleSubjectLock,
  exportSubjectBackup,
  deleteSubjectWithBackup
} from '../controllers/subject.controller.js';

const router = Router();


router.use(protect);

router.get('/', getSubjects);
router.post('/', restrictTo('Admin', 'Staff', 'Dept Head'), createSubject);

router.use('/:subjectId', attachSubject);

router.get('/:subjectId/export', restrictToSubjectEditor, exportSubjectBackup);
router.delete('/:subjectId', restrictTo('Admin'), deleteSubjectWithBackup);
router.patch('/:subjectId/name', restrictToSubjectEditor, updateSubjectName);
router.patch('/:subjectId/toggle-lock', restrictToSubjectEditor, toggleSubjectLock);

router.use(subjectMemberRoutes);     
router.use('/:subjectId/topics', topicRoutes);  

export default router;