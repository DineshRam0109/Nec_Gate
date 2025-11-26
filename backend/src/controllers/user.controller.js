import { pool } from '../config/db.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError } from '../utils/appError.js';

// 1. Dashboard Summary (Lightweight) - FIXED
export const getMyBasicProfile = catchAsync(async (req, res, next) => {
  const userId = req.user.userId;
  const role = req.user.role;

  let query = '';
  let values = [userId];

  switch (role) {
    case 'Student':
      query = `
        SELECT 
          u.full_name, 
          u.profile_image_url,
          u.role,
          COALESCE(s.practice_score, 0) AS practice_score,
          COALESCE(s.test_score, 0) AS test_score
        FROM users u
        LEFT JOIN students s ON u.user_id = s.student_id
        WHERE u.user_id = ? AND u.role = 'Student'
      `;
      break;

    case 'Staff':
      query = `
        SELECT u.full_name, u.profile_image_url, u.role, d.dept_code
        FROM users u
        LEFT JOIN staff st ON u.user_id = st.staff_id
        LEFT JOIN departments d ON st.dept_id = d.dept_id
        WHERE u.user_id = ? AND u.role = 'Staff'
      `;
      break;

    case 'Dept Head':
      query = `
        SELECT u.full_name, u.profile_image_url, u.role, d.dept_code
        FROM users u
        LEFT JOIN departments d ON d.head_user_id = u.user_id
        WHERE u.user_id = ? AND u.role = 'Dept Head'
      `;
      break;

    case 'Admin':
      query = `
        SELECT full_name, profile_image_url, role
        FROM users 
        WHERE user_id = ? AND role = 'Admin'
      `;
      break;

    default:
      return next(new AppError('Invalid user role', 400));
  }

  const [rows] = await pool.execute(query, values);
  if (!rows[0]) return next(new AppError('Profile not found', 404));

  const data = rows[0];

  const response = {
    userId:userId,
    full_name: data.full_name,
    profile_image_url: data.profile_image_url || null,
    role: data.role,
    dashboard: {}
  };

  if (role === 'Student') {
    response.dashboard = {
      practice_score: Number(data.practice_score),
      test_score: Number(data.test_score)
    };
  } else if (role === 'Staff' || role === 'Dept Head') {
    response.dashboard = { dept_code: data.dept_code || 'N/A' };
  }

  return res.status(200).json({
    success: true,
    data: response,
    message: 'Profile fetched successfully'
  });
});

// 2. Complete Profile - FIXED
export const getMyCompleteProfile = catchAsync(async (req, res, next) => {
  const userId = req.user.userId;
  const role = req.user.role;

  const BASE_USER_FIELDS = `
    u.user_id,
    u.full_name,
    u.email,
    u.phone_number,
    u.profile_image_url,
    u.role
  `;

  let query = '';
  let values = [userId];

  switch (role) {
    case 'Student':
      query = `
        SELECT 
          ${BASE_USER_FIELDS},
          d.dept_name,
          s.batch_year,
          COALESCE(s.practice_score, 0) AS practice_score,
          COALESCE(s.test_score, 0) AS test_score,
          tutor.full_name AS tutor_name,
          tutor_staff.designation AS tutor_designation,
          tutor_dept.dept_code AS tutor_dept_code
        FROM users u
        LEFT JOIN students s ON u.user_id = s.student_id
        LEFT JOIN departments d ON s.dept_id = d.dept_id
        LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
        LEFT JOIN staff tutor_staff ON tutor.user_id = tutor_staff.staff_id
        LEFT JOIN departments tutor_dept ON tutor_staff.dept_id = tutor_dept.dept_id
        WHERE u.user_id = ? AND u.role = 'Student'
      `;
      break;

    case 'Staff':
      query = `
        SELECT 
          ${BASE_USER_FIELDS},
          d.dept_name,
          st.designation,
          st.is_tutor
        FROM users u
        LEFT JOIN staff st ON u.user_id = st.staff_id
        LEFT JOIN departments d ON st.dept_id = d.dept_id
        WHERE u.user_id = ? AND u.role = 'Staff'
      `;
      break;

    case 'Dept Head':
      query = `
        SELECT 
          ${BASE_USER_FIELDS},
          d.dept_name,
          d.dept_code
        FROM users u
        LEFT JOIN departments d ON d.head_user_id = u.user_id
        WHERE u.user_id = ? AND u.role = 'Dept Head'
      `;
      break;

    case 'Admin':
      query = `
        SELECT ${BASE_USER_FIELDS}
        FROM users u
        WHERE user_id = ? AND role = 'Admin'
      `;
      break;

    default:
      return next(new AppError('Invalid role', 400));
  }

  const [rows] = await pool.execute(query, values);
  if (!rows[0]) return next(new AppError('Profile not found', 404));

  const u = rows[0];

  const profile = {
    user_id: u.user_id,
    full_name: u.full_name,
    email: u.email,
    phone_number: u.phone_number || null,
    profile_image_url: u.profile_image_url || null,
    role: u.role
  };

  // Role-specific extensions
  if (role === 'Student') {
    Object.assign(profile, {
      dept_name: u.dept_name || 'Not Assigned',
      batch_year: u.batch_year || null,
      practice_score: Number(u.practice_score),
      test_score: Number(u.test_score),
      tutor: u.tutor_name ? {
        name: u.tutor_name,
        designation: u.tutor_designation || null,
        dept_code: u.tutor_dept_code || null
      } : null
    });
  }

  if (role === 'Staff') {
    Object.assign(profile, {
      dept_name: u.dept_name || 'Not Assigned',
      designation: u.designation || null,
      is_tutor: !!u.is_tutor
    });
  }

  if (role === 'Dept Head') {
    Object.assign(profile, {
      dept_name: u.dept_name || 'Not Assigned',
      dept_code: u.dept_code || null
    });
  }

  return res.status(200).json({
    success: true,
    data: profile,
    message: 'Complete profile fetched'
  });
});
