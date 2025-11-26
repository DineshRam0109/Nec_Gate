// src/middleware/subjectMembers.middleware.js
import { AppError } from '../utils/appError.js';
import { hasSubjectEditAccess } from '../services/accessService.js';

/**
 * Only Staff/Admin/Dept Head with subject access can view members
 * Students CANNOT view members
 */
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