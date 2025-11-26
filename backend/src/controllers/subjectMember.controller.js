// src/controllers/subjectMember.controller.js
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import {pool} from '../config/db.js';
import { hasSubjectEditAccess } from '../services/accessService.js';

export const getSubjectMembers = catchAsync(async (req, res, next) => {
  const subjectId = req.subjectId;
  const userId = req.user.userId;
  const role = req.user.role;

  const isMember = await hasSubjectEditAccess(subjectId, userId, role);
  const isAdmin = role === 'Admin';

  // Current Members
  const [members] = await pool.execute(`
    SELECT 
      u.user_id, u.full_name, u.email, u.role,
      COALESCE(d.dept_code, 'NONE') AS dept_code,
      COALESCE(d.dept_name, 'No Department') AS dept_name,
      (d.head_user_id = u.user_id) AS is_dept_head
    FROM subject_access_ids sai
    JOIN users u ON sai.user_id = u.user_id
    LEFT JOIN staff st ON u.role = 'Staff' AND st.staff_id = u.user_id
    LEFT JOIN departments d ON d.dept_id = st.dept_id OR d.head_user_id = u.user_id
    WHERE sai.subject_id = ?
    ORDER BY 
      u.role = 'Admin' DESC,
      is_dept_head DESC,
      d.dept_name,
      u.full_name
  `, [subjectId]);

  const groupedMembers = {};
  members.forEach(m => {
    const key = m.role === 'Admin' ? 'Admins' : (m.dept_code || 'Others');
    if (!groupedMembers[key]) groupedMembers[key] = [];

    const canRemove = isAdmin 
      ? m.role !== 'Admin'
      : role === 'Dept Head'
        ? m.role === 'Staff' 
        : m.role === 'Staff' && m.user_id !== userId;

    groupedMembers[key].push({
      user_id: m.user_id,
      full_name: m.full_name,
      email: m.email,
      role: m.role,
      dept_name: m.dept_name,
      is_dept_head: Boolean(m.is_dept_head),
      can_remove: isMember ? canRemove : undefined
    });
  });

  // Pending Requests (only for members)
  let pendingRequests = [];
  if (isMember) {
    const [reqs] = await pool.execute(`
      SELECT 
        u.user_id, u.full_name, u.email, u.role,
        COALESCE(d.dept_code, 'NONE') AS dept_code,
        COALESCE(d.dept_name, 'No Department') AS dept_name,
        sar.requested_at
      FROM subject_access_requests sar
      JOIN users u ON sar.req_user_id = u.user_id
      LEFT JOIN staff st ON u.role = 'Staff' AND st.staff_id = u.user_id
      LEFT JOIN departments d ON st.dept_id = d.dept_id
      WHERE sar.subject_id = ?
      ORDER BY sar.requested_at DESC
    `, [subjectId]);

    const groupedReqs = {};
    reqs.forEach(r => {
      const key = r.dept_code || 'Others';
      if (!groupedReqs[key]) {
        groupedReqs[key] = { group: key === 'NONE' ? 'Others' : key, dept_name: r.dept_name, members: [] };
      }
      groupedReqs[key].members.push({
        user_id: r.user_id,
        full_name: r.full_name,
        email: r.email,
        role: r.role,
        requested_at: r.requested_at
      });
    });
    pendingRequests = Object.values(groupedReqs);
  }

  return successResponse(res, {
    isMember: !!isMember,
    members: Object.keys(groupedMembers).map(key => ({
      group: key === 'NONE' ? 'Others' : key,
      members: groupedMembers[key]
    })),
    pendingRequests: isMember ? pendingRequests : null,
    canManageRequests: !!isMember
  });
});

export const requestSubjectAccess = catchAsync(async (req, res, next) => {
  const subjectId = req.subjectId;
  const userId = req.user.userId;
  const role = req.user.role;

  const [already] = await pool.execute(
    'SELECT 1 FROM subject_access_ids WHERE subject_id = ? AND user_id = ?',
    [subjectId, userId]
  );
  if (already[0]) return next(new AppError('You already have subject access', 400));

  await pool.execute(
    'INSERT IGNORE INTO subject_access_requests (subject_id, req_user_id) VALUES (?, ?)',
    [subjectId, userId]
  );

  return successResponse(res, null, 'Subject Access request sent', 201);
});

export const acceptSubjectRequest = catchAsync(async (req, res, next) => {
  const subjectId = req.subjectId;
  const targetId = parseInt(req.body.userId);
  if (!targetId) return next(new AppError('userId is required', 400));

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const [user] = await conn.execute('SELECT role FROM users WHERE user_id = ?', [targetId]);
    if (!user[0]) return next(new AppError('User not found', 404));

    await conn.execute(
      'INSERT IGNORE INTO subject_access_ids (subject_id, user_id) VALUES (?, ?)',
      [subjectId, targetId]
    );

    if (user[0].role === 'Dept Head') {
      const [dept] = await conn.execute('SELECT dept_id FROM departments WHERE head_user_id = ?', [targetId]);
      if (dept[0]?.dept_id) {
        await conn.execute(
          'INSERT IGNORE INTO subject_access_dept (subject_id, dept_id) VALUES (?, ?)',
          [subjectId, dept[0].dept_id]
        );
      }
    }

    await conn.execute(
      'DELETE FROM subject_access_requests WHERE subject_id = ? AND req_user_id = ?',
      [subjectId, targetId]
    );

    await conn.commit();
    return successResponse(res, null, 'Request accepted');
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const rejectSubjectRequest = catchAsync(async (req, res, next) => {
  const subjectId = req.subjectId;
  const targetId = parseInt(req.body.userId);
  if (!targetId) return next(new AppError('userId is required', 400));

  await pool.execute(
    'DELETE FROM subject_access_requests WHERE subject_id = ? AND req_user_id = ?',
    [subjectId, targetId]
  );

  return successResponse(res, null, 'Request rejected');
});

export const removeSubjectMember = catchAsync(async (req, res, next) => {
  const subjectId = req.subjectId;
  const targetId = parseInt(req.params.userId);
  const actorId = req.user.userId;
  const actorRole = req.user.role;

  if (targetId === actorId) return next(new AppError('Use /leave instead', 400));

  const [target] = await pool.execute('SELECT role FROM users WHERE user_id = ?', [targetId]);
  if (!target[0]) return next(new AppError('User not found', 404));

  if (target[0].role === 'Admin') {
    return next(new AppError('Admins cannot be removed', 403));
  }

  if (actorRole === 'Staff' && target[0].role !== 'Staff') {
    return next(new AppError('Staff can only remove other Staff', 403));
  }

  const [count] = await pool.execute(
    'SELECT COUNT(*) as total FROM subject_access_ids WHERE subject_id = ?',
    [subjectId]
  );
  if (count[0].total <= 1) {
    return next(new AppError('Cannot remove the last member', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    await conn.execute('DELETE FROM subject_access_ids WHERE subject_id = ? AND user_id = ?', [subjectId, targetId]);

    if (target[0].role === 'Dept Head') {
      const [dept] = await conn.execute('SELECT dept_id FROM departments WHERE head_user_id = ?', [targetId]);
      if (dept[0]?.dept_id) {
        await conn.execute('DELETE FROM subject_access_dept WHERE subject_id = ? AND dept_id = ?', [subjectId, dept[0].dept_id]);
      }
    }

    await conn.commit();
    return successResponse(res, null, 'Member removed');
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const leaveSubject = catchAsync(async (req, res, next) => {
  const subjectId = req.subjectId;
  const userId = req.user.userId;
  const role = req.user.role;

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    await conn.execute('DELETE FROM subject_access_ids WHERE subject_id = ? AND user_id = ?', [subjectId, userId]);

    if (role === 'Dept Head') {
      const [dept] = await conn.execute('SELECT dept_id FROM departments WHERE head_user_id = ?', [userId]);
      if (dept[0]?.dept_id) {
        await conn.execute('DELETE FROM subject_access_dept WHERE subject_id = ? AND dept_id = ?', [subjectId, dept[0].dept_id]);
      }
    }

    await conn.commit();
    return successResponse(res, null, 'You have left the subject');
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});