// src/routes/subjectMember.routes.js
import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import { attachSubject, restrictToSubjectEditor } from '../middleware/subject.middleware.js';

import {
  getSubjectMembers,
  requestSubjectAccess,
  acceptSubjectRequest,
  rejectSubjectRequest,
  removeSubjectMember,
  leaveSubject
} from '../controllers/subjectMember.controller.js';

const router = Router({ mergeParams: true });

// All routes already protected from parent
router.use('/:subjectId', attachSubject);

// 1. View members — ANY Staff/Dept Head/Admin can see (even non-members)
router.get('/:subjectId/members', restrictTo('Admin', 'Staff', 'Dept Head'), getSubjectMembers);

// 2. Request access — only eligible roles
router.post('/:subjectId/request', restrictTo('Admin','Staff', 'Dept Head'), requestSubjectAccess);

// 3. Accept/Reject/Remove — only actual subject editors
router.post('/:subjectId/accept', restrictToSubjectEditor, acceptSubjectRequest);
router.post('/:subjectId/reject', restrictToSubjectEditor, rejectSubjectRequest);
router.delete('/:subjectId/members/:userId', restrictToSubjectEditor, removeSubjectMember);

// 4. Leave — any current member can leave
router.post('/:subjectId/leave', restrictTo('Staff', 'Dept Head'),leaveSubject);

export default router;