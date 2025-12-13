// src/services/accessService.js
import { pool } from '../config/db.js';

/**
 * Get all subject IDs accessible to a user based on role and permissions
 */
export const getAccessibleSubjectIds = async (userId, role) => {
  const subjectIds = new Set();

  if (role === 'Admin') {
    // Admins can access all subjects
    const [subjects] = await pool.execute('SELECT subject_id FROM subjects');
    subjects.forEach(s => subjectIds.add(s.subject_id));
  }

  else if (role === 'Student') {
    // Students can access unlocked subjects from their department
    const [student] = await pool.execute(
      'SELECT dept_id FROM students WHERE student_id = ?',
      [userId]
    );
    if (student[0]?.dept_id) {
      const [rows] = await pool.execute(
        `SELECT s.subject_id 
         FROM subjects s 
         INNER JOIN subject_access_dept sad ON s.subject_id = sad.subject_id 
         WHERE sad.dept_id = ? AND s.locked = 0`,
        [student[0].dept_id]
      );
      rows.forEach(r => subjectIds.add(r.subject_id));
    }
  }

  else if (role === 'Staff') {
    // Staff can access subjects they're explicitly granted access to
    const [rows] = await pool.execute(
      'SELECT subject_id FROM subject_access_ids WHERE user_id = ?',
      [userId]
    );
    rows.forEach(r => subjectIds.add(r.subject_id));
  }

  else if (role === 'Dept Head') {
    // ✅ FIXED: Dept Heads get access from TWO sources:
    // 1. Individual access (subject_access_ids) - for subjects they created or were granted access to
    // 2. Department access (subject_access_dept) - for subjects assigned to their department
    
    // Get individual access
    const [individualAccess] = await pool.execute(
      'SELECT subject_id FROM subject_access_ids WHERE user_id = ?',
      [userId]
    );
    individualAccess.forEach(r => subjectIds.add(r.subject_id));

    // Get department access
    const [dept] = await pool.execute(
      'SELECT dept_id FROM departments WHERE head_user_id = ?',
      [userId]
    );
    if (dept[0]?.dept_id) {
      const [deptAccess] = await pool.execute(
        'SELECT subject_id FROM subject_access_dept WHERE dept_id = ?',
        [dept[0].dept_id]
      );
      deptAccess.forEach(r => subjectIds.add(r.subject_id));
    }

    console.log('🔍 Dept Head Access:', {
      userId,
      individualAccessCount: individualAccess.length,
      deptAccessCount: dept[0]?.dept_id ? await pool.execute('SELECT COUNT(*) as cnt FROM subject_access_dept WHERE dept_id = ?', [dept[0].dept_id]).then(r => r[0][0].cnt) : 0,
      totalSubjects: subjectIds.size
    });
  }

  return Array.from(subjectIds);
};

/**
 * Check if user has EDIT access to a subject
 * Students do NOT have edit access
 */
export const hasSubjectEditAccess = async (subjectId, userId, role) => {
  // Admin always has edit access
  if (role === 'Admin') return true;

  // Students never have edit access
  if (role === 'Student') return false;

  // Staff/Dept Head must be in subject_access_ids
  const [rows] = await pool.execute(
    'SELECT 1 FROM subject_access_ids WHERE subject_id = ? AND user_id = ? LIMIT 1',
    [subjectId, userId]
  );

  return rows.length > 0;
};

/**
 * Check if user can VIEW a specific subject
 * - Admin: can view all
 * - Students: can view if unlocked AND in their department
 * - Staff/Dept Head: can view if they have explicit access
 */
export const hasSubjectViewAccess = async (subjectId, userId, role) => {
  if (role === 'Admin') return true;

  if (role === 'Student') {
    const [student] = await pool.execute(
      'SELECT dept_id FROM students WHERE student_id = ?',
      [userId]
    );
    
    if (!student[0]?.dept_id) return false;

    const [rows] = await pool.execute(
      `SELECT 1 
       FROM subjects s 
       INNER JOIN subject_access_dept sad ON s.subject_id = sad.subject_id 
       WHERE s.subject_id = ? AND sad.dept_id = ? AND s.locked = 0 
       LIMIT 1`,
      [subjectId, student[0].dept_id]
    );
    return rows.length > 0;
  }

  // ✅ FIXED: Staff/Dept Head can view subjects from:
  // 1. Individual access (subject_access_ids)
  // 2. Department access (for Dept Heads only)
  
  // Check individual access first
  const [individualAccess] = await pool.execute(
    'SELECT 1 FROM subject_access_ids WHERE subject_id = ? AND user_id = ? LIMIT 1',
    [subjectId, userId]
  );
  
  if (individualAccess.length > 0) return true;

  // For Dept Heads, also check department access
  if (role === 'Dept Head') {
    const [dept] = await pool.execute(
      'SELECT dept_id FROM departments WHERE head_user_id = ?',
      [userId]
    );
    
    if (dept[0]?.dept_id) {
      const [deptAccess] = await pool.execute(
        'SELECT 1 FROM subject_access_dept WHERE subject_id = ? AND dept_id = ? LIMIT 1',
        [subjectId, dept[0].dept_id]
      );
      return deptAccess.length > 0;
    }
  }

  return false;
};