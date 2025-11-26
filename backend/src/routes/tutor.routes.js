// src/routes/tutor.routes.js
import { Router } from 'express';
import { protect } from '../middleware/auth.middleware.js';
import { restrictTo } from '../middleware/auth.middleware.js';

import {
  getMyTutorStudents,
  getUnassignedStudents,
  assignStudentToTutor,
  removeStudentFromTutor,
  bulkAssignStudentsToTutor,
  searchMyStudents
} from '../controllers/tutorward.management.controller.js';

const router = Router();

// All routes require login + Staff + is_tutor = 1
router.use(protect);
router.use(restrictTo('Staff'));

// Optional: Extra check that user is actually a tutor (is_tutor = 1)
// You can add a custom middleware if needed

router.get('/my-students', getMyTutorStudents);
router.get('/my-students/search', searchMyStudents); // bonus

router.get('/unassigned', getUnassignedStudents);

router.post('/assign/:studentId', assignStudentToTutor);
router.post('/assign/bulk', bulkAssignStudentsToTutor); // BONUS

router.delete('/remove/:studentId', removeStudentFromTutor);

export default router;