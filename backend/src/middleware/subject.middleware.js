// src/middleware/subject.middleware.js
import { AppError } from '../utils/appError.js';
import { hasSubjectEditAccess } from '../services/accessService.js';
import { pool } from '../config/db.js';

// Attach subject + validate existence
export const attachSubject = async (req, res, next) => {
  let subjectId = req.params.subjectId || req.body.subjectId;
  if (!subjectId) return next(new AppError('Subject ID is required', 400));

  subjectId = parseInt(subjectId);
  if (isNaN(subjectId)) return next(new AppError('Invalid Subject ID', 400));

  const [rows] = await pool.execute(
    'SELECT subject_id, subject_name, locked FROM subjects WHERE subject_id = ?',
    [subjectId]
  );
  if (!rows[0]) return next(new AppError('Subject not found', 404));

  req.subject = rows[0];
  req.subjectId = rows[0].subject_id;
  next();
};

// Only users with edit access (Admin bypasses, others need subject_access_ids)
export const restrictToSubjectEditor = async (req, res, next) => {
  const { role, userId } = req.user;
  const { subjectId } = req;

  if (!['Admin', 'Staff', 'Dept Head'].includes(role)) {
    return next(new AppError('Permission denied', 403));
  }

  const hasAccess = await hasSubjectEditAccess(subjectId, userId, role);
  if (!hasAccess) {
    return next(new AppError('You are not authorized to perform this action', 403));
  }

  next();
};

// For viewing subject members/collaborators
// Students CANNOT view this
export const restrictToSubjectMembersView = async (req, res, next) => {
  const { role, userId } = req.user;
  const { subjectId } = req;

  // Students cannot view subject members/collaborators
  if (role === 'Student') {
    return next(new AppError('Students cannot view subject collaborators', 403));
  }

  // For Staff/Dept Head, check if they have access
  if (['Staff', 'Dept Head'].includes(role)) {
    const hasAccess = await hasSubjectEditAccess(subjectId, userId, role);
    if (!hasAccess) {
      return next(new AppError('You do not have permission to perform this action', 403));
    }
  }

  // Admin always passes
  next();
};