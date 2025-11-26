import { pool } from '../config/db.js';
import bcrypt from 'bcrypt';
import jwt from 'jsonwebtoken';
import { AppError } from '../utils/appError.js';
import { catchAsync } from '../utils/catchAsync.js';
import {
  generateAndSaveOTP,
  verifyOTP,
  deleteOTP,
  checkOTPCooldown
} from '../utils/otp.util.js';
import { sendOTPEmail, sendPasswordChangedEmail } from '../services/email.service.js';

const signToken = (user) => jwt.sign(
  { userId: user.user_id, role: user.role, email: user.email },
  process.env.JWT_ACCESS_SECRET,
  { expiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '3h' }
);

// ✅ ENHANCED: Login with complete user data
export const login = catchAsync(async (req, res, next) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return next(new AppError('User registered mail id and password required', 400));
  }

  // ✅ Get base user info
  const [rows] = await pool.execute(
    'SELECT user_id, full_name, email, password_hash, role FROM users WHERE email = ?',
    [email]
  );

  const user = rows[0];
  if (!user || !(await bcrypt.compare(password, user.password_hash))) {
    return next(new AppError('Invalid user credentials', 401));
  }

  // ✅ Get role-specific additional data
  let additionalData = {};

  if (user.role === 'Student') {
    const [student] = await pool.execute(
      `SELECT s.dept_id, s.batch_year, s.practice_score, s.test_score,
              d.dept_code, d.dept_name
       FROM students s
       LEFT JOIN departments d ON s.dept_id = d.dept_id
       WHERE s.student_id = ?`,
      [user.user_id]
    );

    if (student[0]) {
      additionalData = {
        deptId: student[0].dept_id,
        deptCode: student[0].dept_code,
        deptName: student[0].dept_name,
        batchYear: student[0].batch_year,
        practiceScore: student[0].practice_score || 0,
        testScore: student[0].test_score || 0
      };
    }
  } else if (user.role === 'Dept Head') {
    const [dept] = await pool.execute(
      'SELECT dept_id, dept_code, dept_name FROM departments WHERE head_user_id = ?',
      [user.user_id]
    );

    if (dept[0]) {
      additionalData = {
        deptId: dept[0].dept_id,
        deptCode: dept[0].dept_code,
        deptName: dept[0].dept_name
      };
    }
  } else if (user.role === 'Staff') {
    const [staff] = await pool.execute(
      `SELECT s.dept_id, d.dept_code, d.dept_name
       FROM staff s
       LEFT JOIN departments d ON s.dept_id = d.dept_id
       WHERE s.staff_id = ?`,
      [user.user_id]
    );

    if (staff[0]) {
      additionalData = {
        deptId: staff[0].dept_id,
        deptCode: staff[0].dept_code,
        deptName: staff[0].dept_name
      };
    }
  }

  const token = signToken(user);

  await pool.execute('UPDATE users SET last_login = NOW() WHERE user_id = ?', [user.user_id]);

  // ✅ Return enhanced user data
  return res.status(200).json({
    success: true,
    token,
    user: {
      userId: user.user_id,
      fullName: user.full_name,
      email: user.email,
      role: user.role,
      ...additionalData
    }
  });
});

// 2. Logout
export const logout = (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'Logged out successfully'
  });
};

// 3. Change Password (Protected)
export const changePassword = catchAsync(async (req, res, next) => {
  const { currentPassword, newPassword } = req.body;
  const userId = req.user.userId;

  if (!currentPassword || !newPassword) {
    return next(new AppError('Provide current password and new password', 400));
  }
  if (newPassword.length < 6) {
    return next(new AppError('Password too short. Ensure minimum length 6', 400));
  }
  if (currentPassword === newPassword) {
    return next(new AppError('New password must be different', 400));
  }

  const [rows] = await pool.execute(
    'SELECT password_hash, full_name, email FROM users WHERE user_id = ?',
    [userId]
  );
  const user = rows[0];
  if (!user) return next(new AppError('User not found', 404));

  if (!(await bcrypt.compare(currentPassword, user.password_hash))) {
    return next(new AppError('Current password incorrect', 401));
  }

  const newHash = await bcrypt.hash(newPassword, 12);
  await pool.execute(
    'UPDATE users SET password_hash = ?, updated_at = NOW() WHERE user_id = ?',
    [newHash, userId]
  );

  const ip = req.ip || 'Unknown';
  const device = (req.get('User-Agent') || 'Unknown').substring(0, 100);
  await sendPasswordChangedEmail(user.email, user.full_name, ip, device);

  return res.status(200).json({
    success: true,
    message: 'Password changed successfully'
  });
});

// 4. Send Forgot Password OTP
export const sendForgotPassOTP = catchAsync(async (req, res, next) => {
  const { email } = req.body;
  if (!email) return next(new AppError('User registered mail id is required', 400));

  const [rows] = await pool.execute(
    'SELECT user_id, full_name FROM users WHERE email = ?',
    [email]
  );
  if (!rows[0]) return next(new AppError('User not found', 404));

  const user = rows[0];

  const canSend = await checkOTPCooldown(user.user_id);
  if (!canSend) {
    return res.status(429).json({
      success: false,
      message: 'Too many requests. Please Try again after 2 minutes.'
    });
  }

  const otp = await generateAndSaveOTP(user.user_id);
  await sendOTPEmail(email, user.full_name, otp);

  return res.status(200).json({
    success: true,
    message: 'OTP sent successfully'
  });
});

// 5. Verify OTP & Reset Password
export const verifyOTPAndResetPassword = catchAsync(async (req, res, next) => {
  const { email, otp, newPassword } = req.body;

  if (!email || !otp || !newPassword) {
    return next(new AppError('Request with insufficient data', 400));
  }
  if (newPassword.length < 6) {
    return next(new AppError('Password too short. Ensure minimum length 6', 400));
  }
  
  const [rows] = await pool.execute(
    'SELECT user_id, full_name FROM users WHERE email = ?',
    [email]
  );
  if (!rows[0]) return next(new AppError('User not found', 404));

  const user = rows[0];

  const isValid = await verifyOTP(user.user_id, otp);
  if (!isValid) return next(new AppError('Invalid or expired OTP', 400));

  const newHash = await bcrypt.hash(newPassword, 12);
  await pool.execute(
    'UPDATE users SET password_hash = ? WHERE user_id = ?',
    [newHash, user.user_id]
  );
  await deleteOTP(user.user_id);

  const ip = req.ip || 'Unknown';
  const device = (req.get('User-Agent') || 'Unknown').substring(0, 100);
  await sendPasswordChangedEmail(email, user.full_name, ip, device);

  return res.status(200).json({
    success: true,
    message: 'Password reset successful'
  });
});