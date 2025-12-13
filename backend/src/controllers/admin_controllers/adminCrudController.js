// src/controllers/admin/adminCrudController.js - FIXED
import { pool } from '../../config/db.js';
import bcrypt from 'bcryptjs';
import { catchAsync } from '../../utils/catchAsync.js';
import { AppError } from '../../utils/appError.js';
import { successResponse } from '../../utils/responseFormatter.js'; // ✅ CRITICAL: Add this import

const DEFAULT_PASS = 'pass@123';
const hashPassword = async () => bcrypt.hash(DEFAULT_PASS, 12);

// ======================== GET ALL STUDENTS ========================
// ✅ FIXED: Added proper successResponse import and error handling
export const getAllStudents = catchAsync(async (req, res, next) => {
  const role = req.user.role;

  // Only Staff, Dept Head, and Admin can view student list
  if (!['Admin', 'Staff', 'Dept Head'].includes(role)) {
    return next(new AppError('Access denied', 403));
  }

  const [students] = await pool.execute(`
    SELECT 
      u.user_id,
      u.full_name,
      u.email,
      u.role,
      s.student_id,
      s.batch_year,
      s.practice_score,
      s.test_score,
      d.dept_id,
      d.dept_name,
      d.dept_code
    FROM users u
    INNER JOIN students s ON u.user_id = s.student_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    WHERE u.role = 'Student'
    ORDER BY u.full_name ASC
  `);

  return successResponse(res, {
    count: students.length,
    students: students.map(s => ({
      user_id: s.user_id,
      student_id: s.student_id,
      full_name: s.full_name,
      email: s.email,
      role: s.role,
      batch_year: s.batch_year,
      practice_score: Number(s.practice_score) || 0,
      test_score: Number(s.test_score) || 0,
      dept_id: s.dept_id,
      dept_name: s.dept_name || 'N/A',
      dept_code: s.dept_code || 'N/A'
    }))
  }, 'Students fetched successfully');
});

// ======================== REMOVE ========================

export const removeStaff = catchAsync(async (req, res, next) => {
  const { staffId } = req.params;
  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Prevent deleting a Dept Head
    const [isHead] = await conn.execute(
      `SELECT dept_id FROM departments WHERE head_user_id = ?`,
      [staffId]
    );
    if (isHead.length > 0) {
      return next(new AppError('Cannot delete Dept Head. Reassign department first.', 400));
    }

    const [tutorCheck] = await conn.execute(
      `SELECT is_tutor FROM staff WHERE staff_id = ?`,
      [staffId]
    );

    let warning = null;
    let affectedStudents = 0;

    if (tutorCheck[0]?.is_tutor === 1) {
      const [count] = await conn.execute(
        `SELECT COUNT(*) as cnt FROM students WHERE tutor_id = ?`,
        [staffId]
      );
      affectedStudents = count[0].cnt;

      if (affectedStudents > 0) {
        warning = `This tutor had ${affectedStudents} students. Tutor assignment removed.`;
      }
      
      await conn.execute(`UPDATE students SET tutor_id = NULL WHERE tutor_id = ?`, [staffId]);
    }

    await conn.execute(`DELETE FROM staff WHERE staff_id = ?`, [staffId]);
    await conn.execute(`DELETE FROM users WHERE user_id = ? AND role = 'Staff'`, [staffId]);

    await conn.commit();

    res.status(200).json({
      status: 'success',
      message: 'Staff removed successfully',
      warning,
      data: { affectedStudents }
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

export const removeStudents = catchAsync(async (req, res, next) => {
  let { studentIds } = req.body;
  if (!studentIds) return next(new AppError('studentIds required', 400));
  studentIds = Array.isArray(studentIds) ? studentIds : [studentIds];

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const placeholders = studentIds.map(() => '?').join(',');
    const [result] = await conn.execute(
      `DELETE FROM students WHERE student_id IN (${placeholders})`,
      studentIds
    );
    await conn.execute(
      `DELETE FROM users WHERE user_id IN (${placeholders}) AND role = 'Student'`,
      studentIds
    );

    await conn.commit();
    res.status(200).json({
      status: 'success',
      message: `${result.affectedRows} student(s) removed`
    });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ======================== ADD ========================

const createUserWithRole = async (conn, { full_name, email, phone_number, role, extra = {} }) => {
  if (!full_name || !email) throw new AppError('Name and email required', 400);

  const password_hash = await hashPassword();

  const [result] = await conn.execute(
    `INSERT INTO users (full_name, email, phone_number, password_hash, role, profile_image_url)
     VALUES (?, ?, ?, ?, ?, NULL)`,
    [full_name, email, phone_number || null, password_hash, role]
  );

  const userId = result.insertId;

  if (role === 'Student') {
    await conn.execute(
      `INSERT INTO students (student_id, dept_id, batch_year, tutor_id)
       VALUES (?, ?, ?, NULL)`,
      [userId, extra.dept_id, extra.batch_year]
    );
  }

  if (role === 'Staff') {
    await conn.execute(
      `INSERT INTO staff (staff_id, dept_id, designation, is_tutor)
       VALUES (?, ?, ?, 0)`,
      [userId, extra.dept_id, extra.designation || null]
    );
  }

  return { userId, email, password: DEFAULT_PASS };
};

export const addStudent = catchAsync(async (req, res, next) => {
  const { full_name, email, phone_number, dept_id, batch_year } = req.body;

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { userId, email: createdEmail, password } = await createUserWithRole(conn, {
      full_name, email, phone_number, role: 'Student',
      extra: { dept_id, batch_year }
    });

    await conn.commit();
    res.status(201).json({
      status: 'success',
      message: 'Student created',
      credentials: { email: createdEmail, password }
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return next(new AppError('Email already exists', 400));
    next(err);
  } finally {
    conn.release();
  }
});

export const addStaff = catchAsync(async (req, res, next) => {
  const { full_name, email, phone_number, dept_id, designation } = req.body;

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { userId, email: createdEmail, password } = await createUserWithRole(conn, {
      full_name, email, phone_number, role: 'Staff',
      extra: { dept_id, designation }
    });

    await conn.commit();
    res.status(201).json({
      status: 'success',
      message: 'Staff created',
      credentials: { email: createdEmail, password }
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') return next(new AppError('Email already exists', 400));
    next(err);
  } finally {
    conn.release();
  }
});

export const bulkAddStudents = catchAsync(async (req, res, next) => {
  const students = req.body;
  if (!Array.isArray(students) || students.length === 0) {
    return next(new AppError('Send array of students', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  const results = { success: 0, failed: [], duplicates: 0 };

  try {
    for (const s of students) {
      try {
        await createUserWithRole(conn, { ...s, role: 'Student' });
        results.success++;
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          results.duplicates++;
          results.failed.push({ email: s.email, reason: 'Duplicate email' });
        } else {
          results.failed.push({ email: s.email, reason: err.message });
        }
      }
    }

    await conn.commit();
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }

  res.status(201).json({
    status: 'success',
    summary: results
  });
});

export const createDepartment = catchAsync(async (req, res, next) => {
  const { dept_name, dept_code, head_name, head_email, head_phone } = req.body;

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const { userId, email, password } = await createUserWithRole(conn, {
      full_name: head_name,
      email: head_email,
      phone_number: head_phone,
      role: 'Dept Head'
    });

    await conn.execute(
      `INSERT INTO departments (dept_name, dept_code, head_user_id) VALUES (?, ?, ?)`,
      [dept_name, dept_code, userId]
    );

    await conn.commit();

    res.status(201).json({
      status: 'success',
      message: 'Department & Dept Head created',
      credentials: { email, password: DEFAULT_PASS }
    });
  } catch (err) {
    await conn.rollback();
    if (err.code === 'ER_DUP_ENTRY') {
      const field = err.message.includes('email') ? 'Email' : 'Department code';
      return next(new AppError(`${field} already exists`, 400));
    }
    next(err);
  } finally {
    conn.release();
  }
});

export const createAdmin = catchAsync(async (req, res, next) => {
  const { full_name, email, phone_number } = req.body;
  if (!full_name || !email) return next(new AppError('Name & email required', 400));

  const password_hash = await hashPassword();

  const [result] = await pool.execute(
    `INSERT INTO users (full_name, email, phone_number, password_hash, role)
     VALUES (?, ?, ?, ?, 'Admin')`,
    [full_name, email, phone_number || null, password_hash]
  );

  res.status(201).json({
    status: 'success',
    message: 'Admin created',
    credentials: { email, password: DEFAULT_PASS }
  });
});

export const bulkAddStaff = catchAsync(async (req, res, next) => {
  const staffList = req.body;

  if (!Array.isArray(staffList) || staffList.length === 0) {
    return next(new AppError('Send a non-empty array of staff objects', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  const results = {
    success: 0,
    failed: [],
    duplicates: 0
  };

  try {
    for (const staff of staffList) {
      const { full_name, email, phone_number, dept_id, designation } = staff;

      if (!full_name || !email) {
        results.failed.push({ email: email || 'N/A', reason: 'Name and email required' });
        continue;
      }

      try {
        await createUserWithRole(conn, {
          full_name,
          email,
          phone_number: phone_number || null,
          role: 'Staff',
          extra: { dept_id, designation }
        });

        results.success++;
      } catch (err) {
        if (err.code === 'ER_DUP_ENTRY') {
          results.duplicates++;
          results.failed.push({ email, reason: 'Email already exists' });
        } else {
          results.failed.push({ email, reason: err.message || 'Unknown error' });
        }
      }
    }

    await conn.commit();

    res.status(201).json({
      status: 'success',
      message: `${results.success} staff added successfully`,
      summary: {
        totalAttempted: staffList.length,
        successful: results.success,
        duplicatesSkipped: results.duplicates,
        failed: results.failed.length,
        errors: results.failed
      },
      note: `Default password for all new staff: ${DEFAULT_PASS}`
    });

  } catch (err) {
    await conn.rollback();
    return next(new AppError('Bulk upload failed', 500));
  } finally {
    conn.release();
  }
});
export const getAllDepartments = catchAsync(async (req, res, next) => {
  const [departments] = await pool.execute(
    'SELECT dept_id, dept_name, dept_code FROM departments ORDER BY dept_id'
  );
  res.status(200).json({
    status: 'success',
    data: { departments }
  });
});