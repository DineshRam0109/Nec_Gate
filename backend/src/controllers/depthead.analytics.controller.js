// src/controllers/depthead.analytics.controller.js - COMPLETE FIXED VERSION
import { pool } from '../config/db.js';
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import exceljs from 'exceljs';

// ==================== DEPT HEAD DASHBOARD WITH ENHANCED VISUALIZATIONS ====================
export const getDeptHeadDashboard = catchAsync(async (req, res, next) => {
  const deptHeadId = req.user.userId;
  const { batch_year } = req.query;

  // Get department
  const [dept] = await pool.execute(
    `SELECT dept_id, dept_name, dept_code FROM departments WHERE head_user_id = ?`,
    [deptHeadId]
  );

  if (!dept[0]) {
    return next(new AppError('Department not found for this user', 404));
  }

  const { dept_id, dept_name, dept_code } = dept[0];

  // Build query with optional year filter
  let whereClause = 's.dept_id = ?';
  let queryParams = [dept_id];

  if (batch_year) {
    whereClause += ' AND s.batch_year = ?';
    queryParams.push(batch_year);
  }

  // 1. Overall statistics with enhanced metrics
  const [overallStats] = await pool.execute(`
    SELECT 
      COUNT(DISTINCT s.student_id) as total_students,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests_taken,
      SUM(CASE WHEN s.practice_score >= 70 THEN 1 ELSE 0 END) as high_performers_practice,
      SUM(CASE WHEN s.test_score >= 70 THEN 1 ELSE 0 END) as high_performers_test,
      SUM(CASE WHEN s.practice_score < 50 THEN 1 ELSE 0 END) as low_performers_practice,
      SUM(CASE WHEN s.test_score < 50 THEN 1 ELSE 0 END) as low_performers_test,
      SUM(CASE WHEN s.practice_score IS NULL AND s.test_score IS NULL THEN 1 ELSE 0 END) as inactive_students,
      ROUND(AVG(COALESCE(s.practice_score, 0)), 2) as avg_practice_score,
      ROUND(AVG(COALESCE(s.test_score, 0)), 2) as avg_test_score
    FROM students s
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE ${whereClause}
  `, queryParams);

  // 2. Year-wise breakdown with trend analysis
  const [yearBreakdown] = await pool.execute(`
    SELECT 
      s.batch_year,
      COUNT(DISTINCT s.student_id) as student_count,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests,
      ROUND(AVG(COALESCE(s.practice_score, 0)), 2) as avg_practice_score,
      ROUND(AVG(COALESCE(s.test_score, 0)), 2) as avg_test_score,
      SUM(CASE WHEN COALESCE(s.practice_score, 0) >= 70 THEN 1 ELSE 0 END) as top_practice_students,
      SUM(CASE WHEN COALESCE(s.test_score, 0) >= 70 THEN 1 ELSE 0 END) as top_test_students,
      SUM(CASE WHEN COALESCE(s.practice_score, 0) < 50 THEN 1 ELSE 0 END) as low_practice_students,
      SUM(CASE WHEN COALESCE(s.test_score, 0) < 50 THEN 1 ELSE 0 END) as low_test_students
    FROM students s
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.dept_id = ?
    GROUP BY s.batch_year
    ORDER BY s.batch_year DESC
  `, [dept_id]);

  // 3. Monthly activity trends
  const [monthlyTrends] = await pool.execute(`
    SELECT 
      DATE_FORMAT(pa.attempt_at, '%Y-%m') as month,
      COUNT(DISTINCT pa.student_id) as active_students,
      COUNT(pa.practice_id) as total_attempts,
      ROUND(AVG((pa.score / l.total_marks) * 100), 2) as avg_practice_score
    FROM practice_attempts pa
    JOIN levels l ON pa.level_id = l.level_id
    JOIN students s ON pa.student_id = s.student_id
    WHERE s.dept_id = ? AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
    GROUP BY DATE_FORMAT(pa.attempt_at, '%Y-%m')
    ORDER BY month
  `, [dept_id]);

  // 4. Performance distribution (for histogram)
  const [performanceDistribution] = await pool.execute(`
    SELECT 
      CASE 
        WHEN COALESCE(s.practice_score, 0) >= 90 THEN '90-100'
        WHEN COALESCE(s.practice_score, 0) >= 80 THEN '80-89'
        WHEN COALESCE(s.practice_score, 0) >= 70 THEN '70-79'
        WHEN COALESCE(s.practice_score, 0) >= 60 THEN '60-69'
        WHEN COALESCE(s.practice_score, 0) >= 50 THEN '50-59'
        ELSE 'Below 50'
      END as score_range,
      COUNT(*) as student_count
    FROM students s
    WHERE ${whereClause}
    GROUP BY score_range
    ORDER BY score_range DESC
  `, queryParams);

  // 5. Top 10 performers overall (FIXED: Using both practice and test scores)
  const [topPerformers] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE ${whereClause}
    GROUP BY s.student_id, u.full_name, s.batch_year, s.practice_score, s.test_score
    HAVING overall_score > 0
    ORDER BY overall_score DESC
    LIMIT 10
  `, queryParams);

  // Add rank to top performers
  const topPerformersWithRank = topPerformers.map((performer, index) => ({
    ...performer,
    rank_position: index + 1
  }));

  // 6. Subject-wise performance with enhanced metrics (FIXED)
  const [subjectPerformance] = await pool.execute(`
    SELECT 
      sj.subject_id,
      sj.subject_name,
      COUNT(DISTINCT pa.student_id) as total_students,
      COUNT(DISTINCT pa.practice_id) as total_attempts,
      SUM(CASE WHEN (pa.score / l.total_marks * 100) >= 70 THEN 1 ELSE 0 END) as high_scorers,
      SUM(CASE WHEN (pa.score / l.total_marks * 100) < 50 THEN 1 ELSE 0 END) as low_scorers,
      ROUND(AVG((pa.score / l.total_marks) * 100), 2) as avg_score,
      ROUND(MIN((pa.score / l.total_marks) * 100), 2) as min_score,
      ROUND(MAX((pa.score / l.total_marks) * 100), 2) as max_score,
      MAX(pa.score) as best_score_raw,
      MAX(l.total_marks) as best_score_total
    FROM subjects sj
    JOIN topics t ON sj.subject_id = t.subject_id
    JOIN levels l ON t.topic_id = l.topic_id
    JOIN practice_attempts pa ON l.level_id = pa.level_id
    JOIN students s ON pa.student_id = s.student_id
    WHERE ${whereClause}
    GROUP BY sj.subject_id, sj.subject_name
    HAVING total_attempts > 0
    ORDER BY avg_score DESC
  `, queryParams);

  // 7. Activity level analysis
  const [activityAnalysis] = await pool.execute(`
    SELECT 
      CASE 
        WHEN last_activity >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 'Very Active'
        WHEN last_activity >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'Active'
        WHEN last_activity >= DATE_SUB(NOW(), INTERVAL 90 DAY) THEN 'Moderate'
        ELSE 'Inactive'
      END as activity_level,
      COUNT(*) as student_count
    FROM (
      SELECT 
        s.student_id,
        GREATEST(
          COALESCE(MAX(pa.attempt_at), '1970-01-01'),
          COALESCE(MAX(sta.first_attempt_start_time), '1970-01-01')
        ) as last_activity
      FROM students s
      LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
      LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id
      WHERE ${whereClause}
      GROUP BY s.student_id
    ) activity_data
    GROUP BY activity_level
    ORDER BY FIELD(activity_level, 'Very Active', 'Active', 'Moderate', 'Inactive')
  `, queryParams);

  // 8. Tutor-wise performance
  const [tutorPerformance] = await pool.execute(`
    SELECT 
      tutor.user_id as tutor_id,
      tutor.full_name as tutor_name,
      COUNT(DISTINCT s.student_id) as total_students,
      ROUND(AVG(COALESCE(s.practice_score, 0)), 2) as avg_practice_score,
      ROUND(AVG(COALESCE(s.test_score, 0)), 2) as avg_test_score,
      SUM(CASE WHEN COALESCE(s.practice_score, 0) >= 70 THEN 1 ELSE 0 END) as high_performing_students,
      SUM(CASE WHEN COALESCE(s.practice_score, 0) < 50 THEN 1 ELSE 0 END) as low_performing_students
    FROM students s
    JOIN users tutor ON s.tutor_id = tutor.user_id
    WHERE ${whereClause}
    GROUP BY tutor.user_id, tutor.full_name
    ORDER BY avg_practice_score DESC
  `, queryParams);

  return successResponse(res, {
    department: {
      dept_id,
      dept_name,
      dept_code
    },
    applied_filter: {
      batch_year: batch_year || 'All Years'
    },
    
    dashboard_metrics: {
      total_students: overallStats[0]?.total_students || 0,
      total_practice_attempts: overallStats[0]?.total_practice_attempts || 0,
      total_tests_taken: overallStats[0]?.total_tests_taken || 0,
      high_performers_practice: overallStats[0]?.high_performers_practice || 0,
      high_performers_test: overallStats[0]?.high_performers_test || 0,
      low_performers_practice: overallStats[0]?.low_performers_practice || 0,
      low_performers_test: overallStats[0]?.low_performers_test || 0,
      inactive_students: overallStats[0]?.inactive_students || 0,
      avg_practice_score: parseFloat(overallStats[0]?.avg_practice_score || 0).toFixed(2),
      avg_test_score: parseFloat(overallStats[0]?.avg_test_score || 0).toFixed(2)
    },
    
    visualizations: {
      year_wise_breakdown: yearBreakdown.map(y => ({
        batch_year: y.batch_year,
        student_count: y.student_count,
        total_practice_attempts: y.total_practice_attempts,
        total_tests: y.total_tests,
        avg_practice_score: parseFloat(y.avg_practice_score || 0).toFixed(2),
        avg_test_score: parseFloat(y.avg_test_score || 0).toFixed(2),
        top_practice_students: y.top_practice_students,
        top_test_students: y.top_test_students,
        low_practice_students: y.low_practice_students,
        low_test_students: y.low_test_students
      })),
      
      monthly_trends: monthlyTrends.map(m => ({
        month: m.month,
        active_students: m.active_students,
        total_attempts: m.total_attempts,
        avg_practice_score: parseFloat(m.avg_practice_score || 0).toFixed(2)
      })),
      
      performance_distribution: performanceDistribution.map(p => ({
        score_range: p.score_range,
        student_count: p.student_count
      })),
      
      activity_analysis: activityAnalysis.map(a => ({
        activity_level: a.activity_level,
        student_count: a.student_count
      }))
    },
    
    performance_data: {
      top_performers: topPerformersWithRank.map(s => ({
        student_id: s.student_id,
        full_name: s.full_name,
        batch_year: s.batch_year,
        practice_score: parseFloat(s.practice_score).toFixed(2),
        test_score: parseFloat(s.test_score).toFixed(2),
        overall_score: parseFloat(s.overall_score).toFixed(2),
        rank_position: s.rank_position,
        total_practice_attempts: s.total_practice_attempts,
        total_tests: s.total_tests
      })),
      
      subject_performance: subjectPerformance.map(sp => ({
        subject_id: sp.subject_id,
        subject_name: sp.subject_name,
        total_students: sp.total_students,
        total_attempts: sp.total_attempts,
        high_scorers: sp.high_scorers,
        low_scorers: sp.low_scorers,
        avg_score: parseFloat(sp.avg_score || 0).toFixed(2),
        min_score: parseFloat(sp.min_score || 0).toFixed(2),
        max_score: parseFloat(sp.max_score || 0).toFixed(2),
        best_score: `${sp.best_score_raw}/${sp.best_score_total}`,
        score_deviation: 0 // Removed STDDEV as it was causing issues
      })),
      
      tutor_performance: tutorPerformance.map(t => ({
        tutor_id: t.tutor_id,
        tutor_name: t.tutor_name,
        total_students: t.total_students,
        avg_practice_score: parseFloat(t.avg_practice_score || 0).toFixed(2),
        avg_test_score: parseFloat(t.avg_test_score || 0).toFixed(2),
        high_performing_students: t.high_performing_students,
        low_performing_students: t.low_performing_students
      }))
    }
  }, 'Department dashboard fetched successfully');
});

// ==================== SEARCH DEPARTMENT STUDENTS ====================
export const searchDepartmentStudents = catchAsync(async (req, res, next) => {
  const deptHeadId = req.user.userId;
  const { 
    search_term = '', 
    batch_year = '',
    min_marks = '', 
    max_marks = '', 
    page = 1, 
    limit = 20 
  } = req.query;

  const [dept] = await pool.execute(
    `SELECT dept_id FROM departments WHERE head_user_id = ?`,
    [deptHeadId]
  );

  if (!dept[0]) {
    return next(new AppError('Department not found', 404));
  }

  const dept_id = dept[0].dept_id;
  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const offset = (pageNum - 1) * limitNum;
  
  let query = `
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score,
      tutor.full_name as tutor_name
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
    WHERE s.dept_id = ?
  `;

  const params = [dept_id];

  if (batch_year && batch_year.trim() !== '') {
    query += ` AND s.batch_year = ?`;
    params.push(batch_year);
  }

  if (search_term && search_term.trim() !== '') {
    query += ` AND (u.full_name LIKE ? OR u.email LIKE ?)`;
    params.push(`%${search_term}%`, `%${search_term}%`);
  }

  if (min_marks && !isNaN(min_marks)) {
    query += ` AND ((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2) >= ?`;
    params.push(parseFloat(min_marks));
  }

  if (max_marks && !isNaN(max_marks)) {
    query += ` AND ((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2) <= ?`;
    params.push(parseFloat(max_marks));
  }

  query += ` ORDER BY overall_score DESC LIMIT ${limitNum} OFFSET ${offset}`;

  const [students] = await pool.execute(query, params);

  const studentIds = students.map(s => s.student_id);
  
  let activityData = [];
  if (studentIds.length > 0) {
    const placeholders = studentIds.map(() => '?').join(',');
    
    const [activities] = await pool.execute(`
      SELECT 
        s.student_id,
        COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
        COUNT(DISTINCT sta.attempt_id) as total_tests,
        CASE 
          WHEN MAX(pa.attempt_at) IS NULL AND MAX(sta.first_attempt_start_time) IS NULL THEN NULL
          WHEN MAX(pa.attempt_at) IS NULL THEN MAX(sta.first_attempt_start_time)
          WHEN MAX(sta.first_attempt_start_time) IS NULL THEN MAX(pa.attempt_at)
          WHEN MAX(pa.attempt_at) > MAX(sta.first_attempt_start_time) THEN MAX(pa.attempt_at)
          ELSE MAX(sta.first_attempt_start_time)
        END as last_activity,
        CASE 
          WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 7 DAY) 
            OR MAX(sta.first_attempt_start_time) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 'Active'
          WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 30 DAY) 
            OR MAX(sta.first_attempt_start_time) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'Moderate'
          ELSE 'Inactive'
        END as activity_status
      FROM students s
      LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
      LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
        AND sta.status = 'completed'
      WHERE s.student_id IN (${placeholders})
      GROUP BY s.student_id
    `, studentIds);
    
    activityData = activities;
  }

  let countQuery = `
    SELECT COUNT(*) as total 
    FROM students s 
    JOIN users u ON s.student_id = u.user_id 
    WHERE s.dept_id = ?
  `;
  const countParams = [dept_id];

  if (batch_year && batch_year.trim() !== '') {
    countQuery += ` AND s.batch_year = ?`;
    countParams.push(batch_year);
  }

  if (search_term && search_term.trim() !== '') {
    countQuery += ` AND (u.full_name LIKE ? OR u.email LIKE ?)`;
    countParams.push(`%${search_term}%`, `%${search_term}%`);
  }

  if (min_marks && !isNaN(min_marks)) {
    countQuery += ` AND ((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2) >= ?`;
    countParams.push(parseFloat(min_marks));
  }

  if (max_marks && !isNaN(max_marks)) {
    countQuery += ` AND ((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2) <= ?`;
    countParams.push(parseFloat(max_marks));
  }

  const [countResult] = await pool.execute(countQuery, countParams);
  const total = countResult[0]?.total || 0;

  const formattedStudents = students.map(student => {
    const activity = activityData.find(a => a.student_id === student.student_id);
    
    return {
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      batch_year: student.batch_year,
      tutor_name: student.tutor_name || 'No Tutor',
      practice_score: parseFloat(student.practice_score || 0).toFixed(2),
      test_score: parseFloat(student.test_score || 0).toFixed(2),
      overall_score: parseFloat(student.overall_score || 0).toFixed(2),
      total_practice_attempts: activity?.total_practice_attempts || 0,
      total_tests: activity?.total_tests || 0,
      last_activity: activity?.last_activity ? new Date(activity.last_activity).toLocaleDateString() : 'No activity',
      activity_status: activity?.activity_status || 'Inactive'
    };
  });

  return successResponse(res, {
    students: formattedStudents,
    pagination: {
      page: pageNum,
      limit: limitNum,
      total,
      total_pages: Math.ceil(total / limitNum)
    }
  }, 'Students fetched successfully');
});

// ==================== INDIVIDUAL STUDENT DETAILED ANALYTICS ====================
export const getDeptStudentDetailedAnalytics = catchAsync(async (req, res, next) => {
  const { studentId } = req.params;
  const deptHeadId = req.user.userId;

  const [check] = await pool.execute(`
    SELECT 1 FROM students s
    JOIN departments d ON s.dept_id = d.dept_id
    WHERE s.student_id = ? AND d.head_user_id = ?
  `, [studentId, deptHeadId]);

  if (!check[0]) {
    return next(new AppError('Student not found in your department', 404));
  }

  // 1. Basic student info with global rank
  const [studentInfo] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      u.profile_image_url,
      d.dept_name,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests,
      MAX(GREATEST(
        COALESCE(pa.attempt_at, '1970-01-01'),
        COALESCE(sta.first_attempt_start_time, '1970-01-01')
      )) as last_activity_date,
      CASE 
        WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 'Active'
        WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'Moderate'
        ELSE 'Inactive'
      END as activity_status,
      tutor.full_name as tutor_name,
      (
        SELECT COUNT(*) + 1
        FROM students s2
        WHERE s2.dept_id = s.dept_id
        AND ROUND((COALESCE(s2.practice_score, 0) + COALESCE(s2.test_score, 0)) / 2, 2) > 
            ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2)
      ) as dept_rank
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.student_id = ?
    GROUP BY s.student_id, u.full_name, u.email, u.profile_image_url, 
             d.dept_name, s.batch_year, s.practice_score, s.test_score, tutor.full_name, s.dept_id
  `, [studentId]);

  if (!studentInfo[0]) {
    return next(new AppError('Student not found', 404));
  }

  const student = studentInfo[0];

  // 2. Subject-wise Analysis (FIXED: Changed best_score to show score/total_marks)
  const [subjectAnalysis] = await pool.execute(`
    SELECT 
      sj.subject_id,
      sj.subject_name,
      COUNT(DISTINCT pa.practice_id) as practice_attempts,
      ROUND(AVG((pa.score / l.total_marks) * 100), 2) as avg_practice_score,
      COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN pa.practice_id END) as passed_attempts,
      COUNT(DISTINCT l.level_id) as levels_attempted,
      COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN l.level_id END) as levels_passed,
      MAX(pa.score) as best_score,
      MAX(l.total_marks) as best_score_total,
      MIN(pa.score) as worst_score,
      MAX((pa.score / l.total_marks) * 100) as max_percentage
    FROM subjects sj
    LEFT JOIN topics t ON sj.subject_id = t.subject_id
    LEFT JOIN levels l ON t.topic_id = l.topic_id
    LEFT JOIN practice_attempts pa ON l.level_id = pa.level_id AND pa.student_id = ?
    WHERE pa.student_id = ?
    GROUP BY sj.subject_id, sj.subject_name
    HAVING COUNT(DISTINCT pa.practice_id) > 0
    ORDER BY avg_practice_score DESC
  `, [studentId, studentId]);

  const sortedSubjects = [...subjectAnalysis].sort((a, b) => 
    (b.avg_practice_score || 0) - (a.avg_practice_score || 0)
  );

  const strongSubjects = sortedSubjects.filter(s => s.avg_practice_score >= 70).slice(0, 3);
  const weakSubjects = sortedSubjects.filter(s => s.avg_practice_score < 50).slice(0, 3);

  // 3. Practice History
  const [practiceHistory] = await pool.execute(`
    SELECT 
      pa.practice_id,
      pa.score,
      pa.attempt_at,
      l.level_id,
      l.level_name,
      l.total_marks,
      l.threshold_percentage,
      t.topic_name,
      sj.subject_name,
      ROUND((pa.score / l.total_marks * 100), 2) as percentage,
      CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
           THEN 'Passed' ELSE 'Failed' END as status
    FROM practice_attempts pa
    JOIN levels l ON pa.level_id = l.level_id
    JOIN topics t ON l.topic_id = t.topic_id
    JOIN subjects sj ON t.subject_id = sj.subject_id
    WHERE pa.student_id = ?
    ORDER BY pa.attempt_at DESC
    LIMIT 50
  `, [studentId]);

  // 4. Test History (FIXED: Added time taken)
  const [testHistory] = await pool.execute(`
    SELECT 
      t.test_id,
      t.title as test_name,
      t.duration_minutes,
      sta.total_score,
      sta.correct_count,
      sta.wrong_count,
      sta.first_attempt_start_time,
      sta.time_remaining_sec,
      ROUND((t.duration_minutes * 60 - COALESCE(sta.time_remaining_sec, 0)) / 60, 2) as time_taken_minutes,
      ROUND((sta.correct_count / NULLIF((sta.correct_count + sta.wrong_count), 0)) * 100, 2) as accuracy,
      ROUND((sta.time_remaining_sec / (t.duration_minutes * 60)) * 100, 2) as time_utilization_percent,
      (SELECT COUNT(*) FROM student_test_attempts WHERE test_id = t.test_id AND status = 'completed') as total_participants,
      (SELECT COUNT(*) FROM student_test_attempts WHERE test_id = t.test_id AND total_score > sta.total_score AND status = 'completed') + 1 as global_rank,
      'attended' as attendance_status
    FROM student_test_attempts sta
    JOIN tests t ON sta.test_id = t.test_id
    WHERE sta.student_id = ? AND sta.status = 'completed'
    
    UNION ALL
    
    SELECT 
      t.test_id,
      t.title as test_name,
      t.duration_minutes,
      NULL as total_score,
      NULL as correct_count,
      NULL as wrong_count,
      t.end_time as first_attempt_start_time,
      NULL as time_remaining_sec,
      NULL as time_taken_minutes,
      NULL as accuracy,
      NULL as time_utilization_percent,
      (SELECT COUNT(*) FROM student_test_attempts WHERE test_id = t.test_id AND status = 'completed') as total_participants,
      NULL as global_rank,
      'not_attended' as attendance_status
    FROM tests t
    WHERE NOT EXISTS (
      SELECT 1 FROM student_test_attempts sta 
      WHERE sta.test_id = t.test_id AND sta.student_id = ?
    )
    AND t.end_time < NOW()
    
    ORDER BY first_attempt_start_time DESC
    LIMIT 50
  `, [studentId, studentId]);

  // 5. Performance trend
  const [performanceTrend] = await pool.execute(`
    SELECT 
      DATE(pa.attempt_at) as date,
      COUNT(*) as daily_attempts,
      ROUND(AVG((pa.score / l.total_marks) * 100), 2) as avg_daily_score,
      COUNT(DISTINCT l.level_id) as unique_levels
    FROM practice_attempts pa
    JOIN levels l ON pa.level_id = l.level_id
    WHERE pa.student_id = ?
      AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    GROUP BY DATE(pa.attempt_at)
    ORDER BY date
  `, [studentId]);

  const trendData = performanceTrend.map(d => parseFloat(d.avg_daily_score || 0));
  const trendDirection = calculateTrendDirection(trendData);

  const recommendations = generateRecommendations(student, subjectAnalysis, practiceHistory, testHistory);

  return successResponse(res, {
    student_info: {
      ...student,
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: parseFloat(student.overall_score).toFixed(2),
      tutor_name: student.tutor_name || 'No Tutor Assigned',
      dept_rank: student.dept_rank
    },
    subject_analysis: {
      all_subjects: subjectAnalysis.map(s => ({
        ...s,
        subject_name: s.subject_name,
        avg_practice_score: parseFloat(s.avg_practice_score || 0).toFixed(2),
        max_percentage: parseFloat(s.max_percentage || 0).toFixed(2),
        best_score: s.best_score_total ? `${s.best_score}/${s.best_score_total}` : 'N/A',
        worst_score: parseFloat(s.worst_score || 0).toFixed(2)
      })),
      strong_subjects: strongSubjects,
      weak_subjects: weakSubjects
    },
    practice_history: {
      attempts: practiceHistory.map(p => ({
        ...p,
        score: parseFloat(p.score).toFixed(2),
        percentage: parseFloat(p.percentage || 0).toFixed(2)
      })),
      total_attempts: practiceHistory.length
    },
    test_history: {
      tests: testHistory.map(t => ({
        ...t,
        total_score: t.total_score ? parseFloat(t.total_score).toFixed(2) : 'N/A',
        accuracy: t.accuracy ? parseFloat(t.accuracy).toFixed(2) : 'N/A',
        global_rank: t.global_rank || 'N/A',
        time_taken_minutes: t.time_taken_minutes ? parseFloat(t.time_taken_minutes).toFixed(2) : 'N/A',
        time_utilization_percent: t.time_utilization_percent ? parseFloat(t.time_utilization_percent).toFixed(2) : 'N/A'
      })),
      attended_count: testHistory.filter(t => t.attendance_status === 'attended').length,
      not_attended_count: testHistory.filter(t => t.attendance_status === 'not_attended').length
    },
    performance_trend: {
      direction: trendDirection,
      daily_data: performanceTrend.map(d => ({
        date: d.date,
        avg_score: parseFloat(d.avg_daily_score || 0).toFixed(2),
        attempts: d.daily_attempts
      })),
      dept_rank: student.dept_rank
    },
    recommendations: recommendations
  }, 'Student detailed analytics fetched successfully');
});

function calculateTrendDirection(scores) {
  if (scores.length < 2) return 'stable';
  
  const recentScores = scores.slice(-7);
  const olderScores = scores.slice(-14, -7);
  
  if (recentScores.length < 2 || olderScores.length < 2) return 'stable';
  
  const recentAvg = recentScores.reduce((a, b) => a + b, 0) / recentScores.length;
  const olderAvg = olderScores.reduce((a, b) => a + b, 0) / olderScores.length;
  
  if (recentAvg > olderAvg + 5) return 'improving';
  if (recentAvg < olderAvg - 5) return 'declining';
  return 'stable';
}

function generateRecommendations(student, subjects, practiceHistory, testHistory) {
  const recommendations = [];
  
  const overallScore = (parseFloat(student.practice_score) + parseFloat(student.test_score)) / 2;
  
  if (overallScore < 60) {
    recommendations.push('Overall performance needs improvement. Focus on consistent daily practice.');
  }
  
  const weakSubjects = subjects.filter(s => parseFloat(s.avg_practice_score || 0) < 50);
  if (weakSubjects.length > 0) {
    recommendations.push(`Focus on improving ${weakSubjects.map(s => s.subject_name).join(', ')} subjects`);
  }
  
  if (student.total_practice_attempts < 10) {
    recommendations.push('Increase practice frequency. Aim for at least 10 attempts per week.');
  }
  
  const notAttendedTests = testHistory.filter(t => t.attendance_status === 'not_attended').length;
  if (notAttendedTests > 0) {
    recommendations.push(`Student has missed ${notAttendedTests} tests. Encourage participation in all scheduled tests.`);
  }
  
  const practiceScores = practiceHistory.map(p => parseFloat(p.percentage));
  if (practiceScores.length > 5) {
    const scoreVariance = Math.max(...practiceScores) - Math.min(...practiceScores);
    if (scoreVariance > 30) {
      recommendations.push('Work on consistency. Scores vary significantly between attempts.');
    }
  }
  
  return recommendations;
}

export const exportDepartmentReport = catchAsync(async (req, res, next) => {
  const deptHeadId = req.user.userId;
  const { batch_year } = req.query;

  const [dept] = await pool.execute(
    `SELECT dept_id, dept_name, dept_code FROM departments WHERE head_user_id = ?`,
    [deptHeadId]
  );

  if (!dept[0]) {
    return next(new AppError('Department not found', 404));
  }

  const { dept_id, dept_name, dept_code } = dept[0];

  const [students] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score,
      tutor.full_name as tutor_name,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.dept_id = ? ${batch_year ? 'AND s.batch_year = ?' : ''}
    GROUP BY s.student_id, u.full_name, u.email, s.batch_year, 
             s.practice_score, s.test_score, tutor.full_name
    ORDER BY overall_score DESC
  `, batch_year ? [dept_id, batch_year] : [dept_id]);

  const [departmentStats] = await pool.execute(`
    SELECT 
      ROUND(AVG(COALESCE(s.practice_score, 0)), 2) as avg_practice_score,
      ROUND(AVG(COALESCE(s.test_score, 0)), 2) as avg_test_score,
      COUNT(DISTINCT s.student_id) as total_students
    FROM students s
    WHERE s.dept_id = ? ${batch_year ? 'AND s.batch_year = ?' : ''}
  `, batch_year ? [dept_id, batch_year] : [dept_id]);

  const workbook = new exceljs.Workbook();
  
  // Summary Sheet
  const summarySheet = workbook.addWorksheet('Department Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 30 },
    { header: 'Value', key: 'value', width: 30 }
  ];
  
  summarySheet.addRows([
    { metric: 'Department Name', value: dept_name },
    { metric: 'Department Code', value: dept_code },
    { metric: 'Batch Year', value: batch_year || 'All Years' },
    { metric: 'Report Generated', value: new Date().toLocaleString() },
    { metric: 'Total Students', value: departmentStats[0]?.total_students || 0 },
    { metric: 'Average Practice Score', value: `${departmentStats[0]?.avg_practice_score || 0}%` },
    { metric: 'Average Test Score', value: `${departmentStats[0]?.avg_test_score || 0}%` }
  ]);

  // Students Sheet
  const studentsSheet = workbook.addWorksheet('Students');
  studentsSheet.columns = [
    { header: 'Student ID', key: 'student_id', width: 15 },
    { header: 'Full Name', key: 'full_name', width: 25 },
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Batch Year', key: 'batch_year', width: 10 },
    { header: 'Practice Score %', key: 'practice_score', width: 15 },
    { header: 'Test Score %', key: 'test_score', width: 15 },
    { header: 'Overall Score %', key: 'overall_score', width: 15 },
    { header: 'Tutor', key: 'tutor_name', width: 25 },
    { header: 'Practice Attempts', key: 'practice_attempts', width: 15 },
    { header: 'Tests Taken', key: 'tests_taken', width: 15 }
  ];

  students.forEach(student => {
    studentsSheet.addRow({
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      batch_year: student.batch_year,
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: parseFloat(student.overall_score).toFixed(2),
      tutor_name: student.tutor_name || 'No Tutor',
      practice_attempts: student.total_practice_attempts,
      tests_taken: student.total_tests
    });
  });

  // Format headers
  [summarySheet, studentsSheet].forEach(sheet => {
    sheet.getRow(1).font = { bold: true, size: 12 };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6E6E6' }
    };
    sheet.getRow(1).alignment = { vertical: 'middle', horizontal: 'center' };
  });

  // Set response headers
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  const filename = `Department_Report_${dept_code}_${batch_year || 'All'}_${Date.now()}.xlsx`;
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);

  await workbook.xlsx.write(res);
  res.end();
});