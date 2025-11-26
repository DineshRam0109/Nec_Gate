// src/routes/admin/crud.routes.js
import { Router } from 'express';
import { protect } from '../../middleware/auth.middleware.js';
import { restrictToAdmin } from '../../middleware/restrictToAdmin.js';

import {
  // Staff
  addStaff,
  bulkAddStaff,
  removeStaff,

  // Students
  getAllStudents,  // ✅ ADD THIS
  addStudent,
  bulkAddStudents,
  removeStudents,

  // Department + Dept Head
  createDepartment,

  // Admin
  createAdmin
} from '../../controllers/admin_controllers/adminCrudController.js';

const router = Router();

// ========================================
// ALL ROUTES BELOW ARE ADMIN-ONLY
// ========================================
router.use(protect);
router.use(restrictToAdmin);

// ======================== STUDENTS ========================
router.get('/students', getAllStudents);  // ✅ ADD THIS ROUTE
router.post('/students', addStudent);
router.post('/students/bulk', bulkAddStudents);
router.delete('/students', removeStudents);

// ======================== STAFF ========================
router.post('/staff', addStaff);
router.post('/staff/bulk', bulkAddStaff);
router.delete('/staff/:staffId', removeStaff);

// ======================== DEPARTMENT + DEPT HEAD ========================
router.post('/departments', createDepartment);

// ======================== ADMIN ========================
router.post('/admins', createAdmin);


export default router;