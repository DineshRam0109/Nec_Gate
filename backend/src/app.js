// src/app.js
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import rateLimit from 'express-rate-limit';
import mongoSanitize from 'express-mongo-sanitize';
import xss from 'xss-clean';
import hpp from 'hpp';

// Import routes
import authRoutes from './routes/auth.routes.js';
import userRoutes from './routes/user.routes.js';
import departmentRoutes from './routes/department.routes.js'; // ✅ ADD THIS
import subjectRoutes from './routes/subject.routes.js';
import subjectMemberRoutes from './routes/subjectMember.routes.js';
import topicRoutes from './routes/topic.routes.js';
import levelRoutes from './routes/level.routes.js';
import practiceRoutes from './routes/practice.routes.js';
import adminParticipantsRoutes from './routes/admin/participants.routes.js';
import adminCrudRoutes from './routes/admin/crud.routes.js';
import tutorRoutes from './routes/tutor.routes.js';
import testRoutes from './routes/test.routes.js';
import tutorAnalyticsRoutes from './routes/tutorAnalytics.routes.js';
import deptHeadAnalyticsRoutes from './routes/deptHeadAnalytics.routes.js';
import studentAnalyticsRoutes from './routes/student.analytics.routes.js';
import adminAnalyticsRoutes from './routes/adminAnalytics.routes.js';


import { globalErrorHandler } from './middleware/error.middleware.js';
import { AppError } from './utils/appError.js';

const app = express();

// ======================== SECURITY ========================
app.use(helmet());
app.use(cors({ 
  origin: process.env.CLIENT_URL || '*', 
  credentials: true 
}));

if (process.env.NODE_ENV === 'development') {
  app.use(morgan('dev'));
}

// const limiter = rateLimit({
//   windowMs: 10 * 60 * 1000,
//   max: 100,
//   message: 'Too many requests from this IP. Please try again later.',
// });
// app.use('/api/', limiter);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));

// Security middleware
app.use(mongoSanitize());
app.use(xss());
app.use(hpp({ whitelist: ['batchYear', 'deptId', 'role'] }));

// ======================== ROUTES ========================
// ✅ CORE ROUTES - Must be registered BEFORE nested routes
app.use('/api/v1/auth', authRoutes);
app.use('/api/v1/users', userRoutes);
app.use('/api/v1/departments', departmentRoutes); // ✅ ADD THIS LINE

// ✅ SUBJECT & NESTED ROUTES
app.use('/api/v1/subjects', subjectRoutes);
app.use('/api/v1/subjects/:subjectId/members', subjectMemberRoutes);
app.use('/api/v1/subjects/:subjectId/topics', topicRoutes);
app.use('/api/v1/subjects/:subjectId/topics/:topicId/levels', levelRoutes);
app.use('/api/v1/subjects/:subjectId/topics/:topicId/levels/:levelId/practice', practiceRoutes);

// ✅ ADMIN ROUTES
app.use('/api/v1/admin/participants', adminParticipantsRoutes);
app.use('/api/v1/admin', adminCrudRoutes);

// ✅ OTHER ROUTES
app.use('/api/v1/tutor', tutorRoutes);
app.use('/api/v1/tests', testRoutes);
app.use('/api/v1/tutor-analytics', tutorAnalyticsRoutes);
app.use('/api/v1/depthead/analytics', deptHeadAnalyticsRoutes);
app.use('/api/v1/student-analytics', studentAnalyticsRoutes);
app.use('/api/v1/admin-analytics', adminAnalyticsRoutes);



// ======================== HEALTH CHECK ========================
app.get('/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'GATE PORTAL IS ALIVE AND READY TO CHANGE INDIA',
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

app.get('/api/v1/health', (req, res) => {
  res.status(200).json({
    status: 'success',
    message: 'API v1 is healthy',
    routes: {
      auth: '/api/v1/auth',
      users: '/api/v1/users',
      departments: '/api/v1/departments',
      subjects: '/api/v1/subjects',
      admin: '/api/v1/admin',
      tests: '/api/tests'
    },
    timestamp: new Date().toISOString(),
  });
});

// ======================== ERROR HANDLERS ========================
// 404 handler - Must be AFTER all routes
app.all('*', (req, res, next) => {
  next(new AppError(`Can't find ${req.originalUrl} on this server!`, 404));
});

// Global error handler - Must be LAST
app.use(globalErrorHandler);

export default app;