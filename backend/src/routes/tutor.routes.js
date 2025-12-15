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

router.use(protect);
router.use(restrictTo('Staff'));

// Student management routes
router.get('/my-students', getMyTutorStudents);
router.get('/my-students/search', searchMyStudents);
router.get('/unassigned', getUnassignedStudents);
router.post('/assign/:studentId', assignStudentToTutor);
router.post('/assign/bulk', bulkAssignStudentsToTutor);
router.delete('/remove/:studentId', removeStudentFromTutor);



export default router;