// src/routes/admin/crud.routes.js
import { Router } from 'express';
import { restrictTo,protect } from '../../middleware/auth.middleware.js';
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
  getAllDepartments,

  // Admin
  createAdmin
} from '../../controllers/admin_controllers/adminCrudController.js';

const router = Router();

// ========================================
// ALL ROUTES BELOW ARE ADMIN-ONLY
// ========================================
router.use(protect);


// ======================== STUDENTS ========================
router.get('/students',restrictToAdmin, getAllStudents);  // ✅ ADD THIS ROUTE
router.post('/students', restrictToAdmin,addStudent);
router.post('/students/bulk',restrictToAdmin, bulkAddStudents);
router.delete('/students', restrictToAdmin,removeStudents);

// ======================== STAFF ========================
router.post('/staff',restrictToAdmin, addStaff);
router.post('/staff/bulk', restrictToAdmin,bulkAddStaff);
router.delete('/staff/:staffId', restrictToAdmin,removeStaff);

// ======================== DEPARTMENT + DEPT HEAD ========================
router.post('/departments', restrictToAdmin,createDepartment);
router.get('/departments/list', restrictTo('Admin','Staff'),getAllDepartments);


// ======================== ADMIN ========================
router.post('/admins', restrictToAdmin, createAdmin);


export default router;