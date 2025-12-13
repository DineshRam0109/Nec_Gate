// src/controllers/subject.controller.js
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import {pool} from '../config/db.js';
import { getAccessibleSubjectIds } from '../services/accessService.js';
import { exportSubjectFull } from '../utils/backup/exportContent.js';
import { sendZipBackup } from '../utils/backup/sendZip.js';

// ✅ FIXED: Proper subject visibility logic based on roles and lock status
export const getSubjects = catchAsync(async (req, res, next) => {
  const userId = req.user.userId;
  const role = req.user.role;

  // Get all subjects with lock status
  const [allSubjects] = await pool.execute(`
    SELECT subject_id, subject_name, locked, subject_image_url
    FROM subjects 
    ORDER BY subject_name
  `);

  const accessibleIds = await getAccessibleSubjectIds(userId, role);

  const mySubjects = [];
  const otherSubjects = [];

  allSubjects.forEach(sub => {
    const hasAccess = accessibleIds.includes(sub.subject_id);
    const isLocked = Boolean(sub.locked);

    const base = {
      subject_id: sub.subject_id,
      subject_name: sub.subject_name,
      sub_image_url: sub.subject_image_url || null,
      isLocked
    };

    if (role === 'Admin') {
      // ✅ Admins see ALL subjects (locked and unlocked) with edit access
      mySubjects.push({ ...base, canEdit: true, canRecord: false });
    }
    else if (role === 'Student') {
      // ✅ Students ONLY see UNLOCKED subjects they have access to
      if (hasAccess && !isLocked) {
        mySubjects.push({ ...base, canEdit: false, canRecord: true });
      }
      // Students don't see locked subjects or subjects without access at all
    }
    else if (role === 'Staff' || role === 'Dept Head') {
      // ✅ Staff/Dept Heads see subjects based on access
      if (hasAccess) {
        // They can edit subjects they have access to (even if locked)
        mySubjects.push({ ...base, canEdit: true, canRecord: false });
      } else {
        // They can see other subjects (even locked) to request access
        otherSubjects.push({ ...base, canEdit: false, canRecord: false });
      }
    }
  });

  return successResponse(res, { mySubjects, otherSubjects });
});

export const createSubject = catchAsync(async (req, res, next) => {
  const { subject_name, sub_image_url, dept_ids = [] } = req.body;
  const creatorId = req.user.userId;

  if (!subject_name?.trim()) {
    return next(new AppError('Subject name is required', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const [result] = await conn.execute(
      `INSERT INTO subjects (subject_name, subject_image_url, created_by, updated_by) VALUES (?, ?, ?, ?)`,
      [subject_name.trim(), sub_image_url, creatorId, creatorId]
    );
    const subjectId = result.insertId;

    // Grant access to all Admins
    await conn.execute(
      `INSERT IGNORE INTO subject_access_ids (subject_id, user_id)
       SELECT ?, user_id FROM users WHERE role = 'Admin'`,
      [subjectId]
    );

    // Grant dept access + auto-grant to Dept Heads
    if (dept_ids.length > 0) {
      const placeholders = dept_ids.map(() => '(?, ?)').join(', ');
      const values = [];
      dept_ids.forEach(id => {
        values.push(subjectId, id);
      });
      await conn.execute(
        `INSERT IGNORE INTO subject_access_dept (subject_id, dept_id) VALUES ${placeholders}`,
        values
      );

      await conn.execute(
        `INSERT IGNORE INTO subject_access_ids (subject_id, user_id)
         SELECT ?, head_user_id FROM departments WHERE dept_id IN (?) AND head_user_id IS NOT NULL`,
        [subjectId, dept_ids]
      );
    }

    // Creator gets edit access (CRITICAL: This must always succeed)
    await conn.execute(
      `INSERT IGNORE INTO subject_access_ids (subject_id, user_id) VALUES (?, ?)`,
      [subjectId, creatorId]
    );

    await conn.commit();

    // ✅ FIXED: Return complete subject info including access flags
    return successResponse(res, {
      subject_id: subjectId,
      subject_name: subject_name.trim(),
      sub_image_url: sub_image_url || null,
      canEdit: true, // Creator always has edit access
      canRecord: false,
      isLocked: false,
      message: 'Subject created successfully'
    }, 'Subject created', 201);

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

export const updateSubjectName = catchAsync(async (req, res, next) => {
  const { subject_name } = req.body;
  const subjectId = req.subjectId;
  const userId = req.user.userId;

  if (!subject_name?.trim()) {
    return next(new AppError('Subject name is required', 400));
  }

  const trimmed = subject_name.trim();
  const [current] = await pool.execute(
    'SELECT subject_name FROM subjects WHERE subject_id = ?',
    [subjectId]
  );

  if (current[0].subject_name === trimmed) {
    return next(new AppError('New name is same as current', 400));
  }

  await pool.execute(
    'UPDATE subjects SET subject_name = ?, updated_by = ?, updated_at = NOW() WHERE subject_id = ?',
    [trimmed, userId, subjectId]
  );

  return successResponse(res, { subject_id: subjectId, subject_name: trimmed });
});

export const toggleSubjectLock = catchAsync(async (req, res, next) => {
  const subjectId = req.subjectId;
  const userId = req.user.userId;

  const [rows] = await pool.execute(
    'SELECT locked FROM subjects WHERE subject_id = ? FOR UPDATE',
    [subjectId]
  );

  const newLocked = rows[0].locked === 1 ? 0 : 1;

  await pool.execute(
    'UPDATE subjects SET locked = ?, updated_by = ?, updated_at = NOW() WHERE subject_id = ?',
    [newLocked, userId, subjectId]
  );

  return successResponse(res, {
    subject_id: subjectId,
    isLocked: Boolean(newLocked)
  }, newLocked ? 'Subject locked - Students cannot access' : 'Subject unlocked - Students can now practice');
});

export const exportSubjectBackup = catchAsync(async (req, res, next) => {
  const backup = await exportSubjectFull(req.subject.subject_id);
  await sendZipBackup(res, backup, `SUBJECT_${req.subject.subject_id}_${req.subject.subject_name.replace(/\s+/g, '_')}`);
});

export const deleteSubjectWithBackup = catchAsync(async (req, res, next) => {
  if (req.user.role !== 'Admin') return next(new AppError('Only Admins can delete subjects', 403));

  const backup = await exportSubjectFull(req.subject.subject_id);
  await sendZipBackup(res, backup, `DELETED_SUBJECT_${req.subject.subject_id}`);

  res.on('finish', async () => {
    await pool.execute('DELETE FROM subjects WHERE subject_id = ?', [req.subject.subject_id]);
    console.log(`Subject ${req.subject.subject_id} permanently deleted`);
  });
});