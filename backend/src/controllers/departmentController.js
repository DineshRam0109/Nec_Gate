import { pool } from '../config/db.js';
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';

export const getDepartments = catchAsync(async (req, res, next) => {
  const [departments] = await pool.execute(`
    SELECT 
      d.dept_id,
      d.dept_name,
      d.dept_code,
      d.head_user_id,
      u.full_name as head_name
    FROM departments d
    LEFT JOIN users u ON d.head_user_id = u.user_id
    ORDER BY d.dept_name ASC
  `);

  return successResponse(res, { 
    departments,
    count: departments.length 
  }, 'Departments fetched successfully');
});

export const getDepartmentById = catchAsync(async (req, res, next) => {
  const { deptId } = req.params;

  const [departments] = await pool.execute(`
    SELECT 
      d.dept_id,
      d.dept_name,
      d.dept_code,
      d.head_user_id,
      u.full_name as head_name,
      u.email as head_email
    FROM departments d
    LEFT JOIN users u ON d.head_user_id = u.user_id
    WHERE d.dept_id = ?
  `, [deptId]);

  if (!departments[0]) {
    return next(new AppError('Department not found', 404));
  }

  return successResponse(res, departments[0], 'Department fetched successfully');
});

export const createDepartment = catchAsync(async (req, res, next) => {
  const { dept_name, dept_code, head_user_id } = req.body;

  if (!dept_name || !dept_code) {
    return next(new AppError('Department name and code are required', 400));
  }

  // Check if dept_code already exists
  const [existing] = await pool.execute(
    'SELECT dept_id FROM departments WHERE dept_code = ?',
    [dept_code]
  );

  if (existing.length > 0) {
    return next(new AppError('Department code already exists', 400));
  }

  const [result] = await pool.execute(
    'INSERT INTO departments (dept_name, dept_code, head_user_id) VALUES (?, ?, ?)',
    [dept_name, dept_code, head_user_id || null]
  );

  return successResponse(res, {
    dept_id: result.insertId,
    dept_name,
    dept_code,
    head_user_id
  }, 'Department created successfully', 201);
});

export const updateDepartment = catchAsync(async (req, res, next) => {
  const { deptId } = req.params;
  const { dept_name, dept_code, head_user_id } = req.body;

  const [existing] = await pool.execute(
    'SELECT dept_id FROM departments WHERE dept_id = ?',
    [deptId]
  );

  if (!existing[0]) {
    return next(new AppError('Department not found', 404));
  }

  await pool.execute(
    'UPDATE departments SET dept_name = ?, dept_code = ?, head_user_id = ? WHERE dept_id = ?',
    [dept_name, dept_code, head_user_id || null, deptId]
  );

  return successResponse(res, {
    dept_id: deptId,
    dept_name,
    dept_code,
    head_user_id
  }, 'Department updated successfully');
});

export const deleteDepartment = catchAsync(async (req, res, next) => {
  const { deptId } = req.params;

  const [existing] = await pool.execute(
    'SELECT dept_id FROM departments WHERE dept_id = ?',
    [deptId]
  );

  if (!existing[0]) {
    return next(new AppError('Department not found', 404));
  }

  await pool.execute('DELETE FROM departments WHERE dept_id = ?', [deptId]);

  return successResponse(res, null, 'Department deleted successfully');
});