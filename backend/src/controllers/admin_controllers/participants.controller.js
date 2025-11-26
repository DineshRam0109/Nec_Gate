// src/controllers/admin/participants.controller.js
import { pool } from '../../config/db.js';
import { AppError } from '../../utils/appError.js';
import {catchAsync} from '../../utils/catchAsync.js';

export const getParticipants = catchAsync(async (req, res, next) => {
  const { role, deptId, batchYear, isTutor } = req.query;

  let query = `
    SELECT 
      u.user_id,
      u.full_name,
      u.email,
      u.role,
      u.profile_image_url,
      d.dept_code,
      d.dept_name,
      s.batch_year,
      st.is_tutor,
      st.designation
    FROM users u
    LEFT JOIN departments d ON 
      (u.role = 'Dept Head' AND d.head_user_id = u.user_id) OR
      (u.role = 'Staff' AND EXISTS(SELECT 1 FROM staff WHERE staff_id = u.user_id AND dept_id = d.dept_id)) OR
      (u.role = 'Student' AND EXISTS(SELECT 1 FROM students WHERE student_id = u.user_id AND dept_id = d.dept_id))
    LEFT JOIN students s ON u.role = 'Student' AND s.student_id = u.user_id
    LEFT JOIN staff st ON u.role = 'Staff' AND st.staff_id = u.user_id
  `;

  const conditions = [];
  const params = [];

  // Role filter
  if (role && ['Admin', 'Dept Head', 'Staff', 'Student'].includes(role)) {
    conditions.push('u.role = ?');
    params.push(role);
  }

  // Department filter
  if (deptId) {
    if (role === 'Dept Head' || !role) {
      conditions.push('d.head_user_id = u.user_id AND d.dept_id = ?');
      params.push(deptId);
    }
    if (role === 'Staff' || !role) {
      conditions.push('EXISTS(SELECT 1 FROM staff WHERE staff_id = u.user_id AND dept_id = ?)');
      params.push(deptId);
    }
    if (role === 'Student' || !role) {
      conditions.push('EXISTS(SELECT 1 FROM students WHERE student_id = u.user_id AND dept_id = ?)');
      params.push(deptId);
    }
  }

  // Batch year
  if (batchYear) {
    conditions.push('s.batch_year = ?');
    params.push(batchYear);
  }

  // Staff: is_tutor filter
  if (isTutor !== undefined) {
    conditions.push('st.is_tutor = ?');
    params.push(isTutor === 'true' ? 1 : 0);
  }

  if (conditions.length > 0) {
    query += ' WHERE ' + conditions.join(' AND ');
  }

  query += ' ORDER BY u.role, u.full_name';

  const [rows] = await pool.execute(query, params);

  res.status(200).json({
    status: 'success',
    count: rows.length,
    data: { participants: rows }
  });
});

export const getParticipantEditable = catchAsync(async (req, res, next) => {
  const { userId } = req.params;

  const [rows] = await pool.execute(`
    SELECT 
      u.user_id, u.full_name, u.email, u.phone_number, u.profile_image_url, u.role,
      d.dept_id, d.dept_name, d.dept_code,
      s.batch_year, s.tutor_id, t.full_name AS tutor_name,
      st.designation, st.is_tutor
    FROM users u
    LEFT JOIN departments d ON 
      (u.role = 'Dept Head' AND d.head_user_id = u.user_id) OR
      (u.role = 'Staff' AND EXISTS(SELECT 1 FROM staff WHERE staff_id = u.user_id AND dept_id = d.dept_id)) OR
      (u.role = 'Student' AND EXISTS(SELECT 1 FROM students WHERE student_id = u.user_id AND dept_id = d.dept_id))
    LEFT JOIN students s ON u.role = 'Student' AND s.student_id = u.user_id
    LEFT JOIN staff st ON u.role = 'Staff' AND st.staff_id = u.user_id
    LEFT JOIN users t ON s.tutor_id = t.user_id
    WHERE u.user_id = ?
  `, [userId]);

  if (!rows[0]) return next(new AppError('User not found', 404));

  const [depts] = await pool.execute('SELECT dept_id, dept_name FROM departments ORDER BY dept_name');
  const [tutors] = await pool.execute(`
    SELECT u.user_id, u.full_name 
    FROM users u 
    JOIN staff st ON u.user_id = st.staff_id 
    WHERE st.is_tutor = 1 
    ORDER BY u.full_name
  `);

  res.status(200).json({
    status: 'success',
    data: {
      participant: rows[0],
      dropdowns: { departments: depts, tutors }
    }
  });
});

export const updateParticipant = catchAsync(async (req, res, next) => {
  const { userId } = req.params;
  const { full_name, email, phone_number, dept_id, batch_year, tutor_id, designation } = req.body;

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Update users table
    await conn.execute(
      `UPDATE users SET full_name = ?, email = ?, phone_number = ? WHERE user_id = ?`,
      [full_name, email, phone_number || null, userId]
    );

    const [user] = await conn.execute('SELECT role FROM users WHERE user_id = ?', [userId]);
    const role = user[0]?.role;

    if (!role) throw new AppError('User not found', 404);

    if (role === 'Student') {
      await conn.execute(
        `UPDATE students SET dept_id = ?, batch_year = ?, tutor_id = ? WHERE student_id = ?`,
        [dept_id || null, batch_year, tutor_id || null, userId]
      );
    }

    if (role === 'Staff') {
      await conn.execute(
        `UPDATE staff SET dept_id = ?, designation = ? WHERE staff_id = ?`,
        [dept_id || null, designation || null, userId]
      );
    }

    // Dept Head & Admin: no extra fields to update here

    await conn.commit();

    res.status(200).json({
      status: 'success',
      message: 'Profile updated successfully'
    });
  } catch (err) {
    await conn.rollback();
    return next(err);
  } finally {
    conn.release();
  }
});

export const deleteParticipant = catchAsync(async (req, res, next) => {
  const { userId } = req.params;

  if (req.user.user_id === userId) {
    return next(new AppError('You cannot delete yourself', 400));
  }

  await pool.execute('DELETE FROM users WHERE user_id = ?', [userId]);

  res.status(204).json({ status: 'success', data: null });
});