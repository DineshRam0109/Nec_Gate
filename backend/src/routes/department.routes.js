// src/routes/department.routes.js
import { Router } from 'express';
import { protect, restrictTo } from '../middleware/auth.middleware.js';
import {
  getDepartments,
  getDepartmentById,
  createDepartment,
  updateDepartment,
  deleteDepartment
} from '../controllers/departmentController.js';

const router = Router();

// All routes require authentication
router.use(protect);

// Get all departments - accessible by all authentizcated users
router.get('/', getDepartments);

// Get department by ID
router.get('/:deptId', getDepartmentById);

// Admin-only routes
router.post('/', restrictTo('Admin'), createDepartment);
router.patch('/:deptId', restrictTo('Admin'), updateDepartment);
router.delete('/:deptId', restrictTo('Admin'), deleteDepartment);

export default router;