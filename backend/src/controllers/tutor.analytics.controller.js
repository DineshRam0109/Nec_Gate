// src/controllers/tutor.analytics.controller.js
import { pool } from '../config/db.js';
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import exceljs from 'exceljs';

// ==================== OVERALL WARD PERFORMANCE DASHBOARD ====================
export const getTutorWardDashboard = catchAsync(async (req, res, next) => {
  const tutorId = req.user.userId;

  // Get tutor's wards
  const [wards] = await pool.execute(
    `SELECT student_id FROM students WHERE tutor_id = ?`,
    [tutorId]
  );

  if (wards.length === 0) {
    return successResponse(res, {
      dashboard: {
        total_students: 0,
        total_practice_attempts: 0,
        total_tests_taken: 0,
        avg_practice_score: '0.00',
        avg_test_score: '0.00'
      },
      top_performers: {
        practice: [],
        test: []
      },
      top_5_students: [],
      activity_overview: [],
      ward_ids: []
    }, 'No students in your ward');
  }

  const wardIds = wards.map(w => w.student_id);
  const placeholders = wardIds.map(() => '?').join(',');

  // 1. Overall statistics
  const [overallStats] = await pool.execute(`
    SELECT 
      COUNT(DISTINCT s.student_id) as total_students,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests_taken,
      COALESCE(AVG(s.practice_score), 0) as avg_practice_score,
      COALESCE(AVG(s.test_score), 0) as avg_test_score
    FROM students s
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.student_id IN (${placeholders})
  `, wardIds);

  // 2. Top performers - Practice
  const [topPracticePerformers] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      COALESCE(s.practice_score, 0) as practice_score,
      RANK() OVER (ORDER BY COALESCE(s.practice_score, 0) DESC) as practice_rank
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    WHERE s.student_id IN (${placeholders})
    ORDER BY s.practice_score DESC
    LIMIT 10
  `, wardIds);

  // 3. Top performers - Test
  const [topTestPerformers] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      COALESCE(s.test_score, 0) as test_score,
      RANK() OVER (ORDER BY COALESCE(s.test_score, 0) DESC) as test_rank
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    WHERE s.student_id IN (${placeholders})
    ORDER BY s.test_score DESC
    LIMIT 10
  `, wardIds);

  // 4. Overall top 5 rank students
  const [top5Students] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      d.dept_name,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score,
      RANK() OVER (ORDER BY (COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) DESC) as overall_rank,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests,
      COALESCE(MAX(GREATEST(pa.attempt_at, sta.first_attempt_start_time)), 'No activity') as last_activity
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.student_id IN (${placeholders})
    GROUP BY s.student_id, u.full_name, u.email, d.dept_name, 
             s.batch_year, s.practice_score, s.test_score
    ORDER BY overall_score DESC
    LIMIT 5
  `, wardIds);

  // 5. Activity status
  const [recentActivity] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      CASE 
        WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 'Active'
        WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'Moderate'
        ELSE 'Inactive'
      END as activity_status,
      COUNT(DISTINCT pa.practice_id) as recent_practice_count,
      COUNT(DISTINCT sta.attempt_id) as recent_test_count
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.student_id IN (${placeholders})
    GROUP BY s.student_id, u.full_name
    ORDER BY activity_status DESC
  `, wardIds);

  return successResponse(res, {
    dashboard: {
      total_students: overallStats[0]?.total_students || 0,
      total_practice_attempts: overallStats[0]?.total_practice_attempts || 0,
      total_tests_taken: overallStats[0]?.total_tests_taken || 0,
      avg_practice_score: parseFloat(overallStats[0]?.avg_practice_score || 0).toFixed(2),
      avg_test_score: parseFloat(overallStats[0]?.avg_test_score || 0).toFixed(2)
    },
    top_performers: {
      practice: topPracticePerformers.map(s => ({
        ...s,
        practice_score: parseFloat(s.practice_score).toFixed(2)
      })),
      test: topTestPerformers.map(s => ({
        ...s,
        test_score: parseFloat(s.test_score).toFixed(2)
      }))
    },
    top_5_students: top5Students.map(s => ({
      ...s,
      practice_score: parseFloat(s.practice_score).toFixed(2),
      test_score: parseFloat(s.test_score).toFixed(2),
      overall_score: parseFloat(s.overall_score).toFixed(2),
      last_activity: s.last_activity instanceof Date ? s.last_activity.toLocaleDateString() : s.last_activity
    })),
    activity_overview: recentActivity,
    ward_ids: wardIds
  }, 'Tutor ward dashboard fetched successfully');
});

// ==================== SEARCH STUDENTS WITH FILTERS ====================
// ==================== SEARCH STUDENTS WITH FILTERS ====================
export const searchTutorStudents = catchAsync(async (req, res, next) => {
  const tutorId = req.user.userId;
  const { 
    search_term = '', 
    min_marks = '', 
    max_marks = '', 
    page = 1, 
    limit = 20 
  } = req.query;

  const pageNum = parseInt(page) || 1;
  const limitNum = parseInt(limit) || 20;
  const offset = (pageNum - 1) * limitNum;
  
  // First, get basic student info with scores
  let query = `
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      d.dept_name,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    WHERE s.tutor_id = ?
  `;

  const params = [tutorId];

  // Search by name or email
  if (search_term && search_term.trim() !== '') {
    query += ` AND (u.full_name LIKE ? OR u.email LIKE ?)`;
    params.push(`%${search_term}%`, `%${search_term}%`);
  }

  // Filter by minimum marks
  if (min_marks && !isNaN(min_marks)) {
    query += ` AND (s.practice_score >= ? OR s.test_score >= ?)`;
    params.push(parseFloat(min_marks), parseFloat(min_marks));
  }

  // Filter by maximum marks
  if (max_marks && !isNaN(max_marks)) {
    query += ` AND (s.practice_score <= ? OR s.test_score <= ?)`;
    params.push(parseFloat(max_marks), parseFloat(max_marks));
  }

  // Add ORDER BY and LIMIT using template literals (not as prepared statement params)
  query += ` ORDER BY overall_score DESC LIMIT ${limitNum} OFFSET ${offset}`;

  try {
    const [students] = await pool.execute(query, params);

    // Get activity data separately for each student
    const studentIds = students.map(s => s.student_id);
    
    let activityData = [];
    if (studentIds.length > 0) {
      const placeholders = studentIds.map(() => '?').join(',');
      
      // Fixed query - handle NULLs properly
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

    // Get total count
    let countQuery = `
      SELECT COUNT(*) as total 
      FROM students s 
      JOIN users u ON s.student_id = u.user_id 
      WHERE s.tutor_id = ?
    `;
    const countParams = [tutorId];

    if (search_term && search_term.trim() !== '') {
      countQuery += ` AND (u.full_name LIKE ? OR u.email LIKE ?)`;
      countParams.push(`%${search_term}%`, `%${search_term}%`);
    }

    if (min_marks && !isNaN(min_marks)) {
      countQuery += ` AND (s.practice_score >= ? OR s.test_score >= ?)`;
      countParams.push(parseFloat(min_marks), parseFloat(min_marks));
    }

    if (max_marks && !isNaN(max_marks)) {
      countQuery += ` AND (s.practice_score <= ? OR s.test_score <= ?)`;
      countParams.push(parseFloat(max_marks), parseFloat(max_marks));
    }

    const [countResult] = await pool.execute(countQuery, countParams);
    const total = countResult[0]?.total || 0;

    // Merge activity data with student data
    const formattedStudents = students.map(student => {
      const activity = activityData.find(a => a.student_id === student.student_id);
      
      return {
        student_id: student.student_id,
        full_name: student.full_name,
        email: student.email,
        dept_name: student.dept_name,
        batch_year: student.batch_year,
        practice_score: parseFloat(student.practice_score || 0).toFixed(2),
        test_score: parseFloat(student.test_score || 0).toFixed(2),
        overall_score: parseFloat(student.overall_score || 0).toFixed(2),
        total_practice_attempts: activity?.total_practice_attempts || 0,
        total_tests: activity?.total_tests || 0,
        last_activity: activity?.last_activity ? new Date(activity.last_activity).toLocaleDateString() : 'No activity',
        activity_status: activity?.activity_status || 'Inactive',
        performance_trend: 'stable'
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

  } catch (error) {
    console.error('Database error in searchTutorStudents:', error);
    return next(new AppError('Database query error: ' + error.message, 500));
  }
});

// ==================== INDIVIDUAL STUDENT DETAILED ANALYTICS ====================
export const getStudentDetailedAnalytics = catchAsync(async (req, res, next) => {
  const { studentId } = req.params;
  const tutorId = req.user.userId;

  // Verify student is under this tutor
  const [check] = await pool.execute(
    `SELECT 1 FROM students WHERE student_id = ? AND tutor_id = ?`,
    [studentId, tutorId]
  );

  if (!check[0]) {
    return next(new AppError('Student not found in your ward', 404));
  }

  // 1. Basic student info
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
      END as activity_status
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.student_id = ?
    GROUP BY s.student_id, u.full_name, u.email, u.profile_image_url, 
             d.dept_name, s.batch_year, s.practice_score, s.test_score
  `, [studentId]);

  if (!studentInfo[0]) {
    return next(new AppError('Student not found', 404));
  }

  const student = studentInfo[0];

  // 2. Subject-wise Analysis
  const [subjectAnalysis] = await pool.execute(`
    SELECT 
      sj.subject_id,
      sj.subject_name,
      COUNT(DISTINCT pa.practice_id) as practice_attempts,
      COALESCE(AVG(pa.score), 0) as avg_practice_score,
      COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN pa.practice_id END) as passed_attempts,
      COUNT(DISTINCT l.level_id) as levels_attempted,
      COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN l.level_id END) as levels_passed,
      COALESCE(MAX(pa.score), 0) as best_score,
      COALESCE(MIN(pa.score), 0) as worst_score,
      COALESCE(STDDEV(pa.score), 0) as consistency_score
    FROM subjects sj
    LEFT JOIN topics t ON sj.subject_id = t.subject_id
    LEFT JOIN levels l ON t.topic_id = l.topic_id
    LEFT JOIN practice_attempts pa ON l.level_id = pa.level_id AND pa.student_id = ?
    WHERE pa.student_id = ?
    GROUP BY sj.subject_id, sj.subject_name
    HAVING COUNT(DISTINCT pa.practice_id) > 0
    ORDER BY avg_practice_score DESC
  `, [studentId, studentId]);

  // Identify strong and weak subjects
  const sortedSubjects = [...subjectAnalysis].sort((a, b) => 
    (b.avg_practice_score || 0) - (a.avg_practice_score || 0)
  );

  const strongSubjects = sortedSubjects.filter(s => s.avg_practice_score > 70).slice(0, 3);
  const weakSubjects = sortedSubjects.filter(s => s.avg_practice_score < 50).slice(0, 3);

  // 3. Practice History (Level-by-level)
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
           THEN 'Passed' ELSE 'Failed' END as status,
      NULL as time_spent_minutes
    FROM practice_attempts pa
    JOIN levels l ON pa.level_id = l.level_id
    JOIN topics t ON l.topic_id = t.topic_id
    JOIN subjects sj ON t.subject_id = sj.subject_id
    WHERE pa.student_id = ?
    ORDER BY pa.attempt_at DESC
    LIMIT 50
  `, [studentId]);

  // 4. Test History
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

  // 5. Performance trend (last 30 days)
  const [performanceTrend] = await pool.execute(`
    SELECT 
      DATE(pa.attempt_at) as date,
      COUNT(*) as daily_attempts,
      AVG(pa.score) as avg_daily_score,
      COUNT(DISTINCT l.level_id) as unique_levels,
      0 as total_time_minutes
    FROM practice_attempts pa
    JOIN levels l ON pa.level_id = l.level_id
    WHERE pa.student_id = ?
      AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    GROUP BY DATE(pa.attempt_at)
    ORDER BY date
  `, [studentId]);

  // Calculate trend direction
  const trendData = performanceTrend.map(d => parseFloat(d.avg_daily_score || 0));
  const trendDirection = calculateTrendDirection(trendData);

  // Generate recommendations
  const recommendations = generateRecommendations(student, subjectAnalysis, practiceHistory, testHistory);

  return successResponse(res, {
    student_info: {
      ...student,
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: parseFloat(student.overall_score).toFixed(2)
    },
    subject_analysis: {
      all_subjects: subjectAnalysis.map(s => ({
        ...s,
        avg_practice_score: parseFloat(s.avg_practice_score || 0).toFixed(2),
        consistency_score: parseFloat(s.consistency_score || 0).toFixed(2),
        best_score: parseFloat(s.best_score || 0).toFixed(2),
        worst_score: parseFloat(s.worst_score || 0).toFixed(2)
      })),
      strong_subjects: strongSubjects,
      weak_subjects: weakSubjects,
      performance_indicators: subjectAnalysis.map(s => ({
        subject: s.subject_name,
        score: parseFloat(s.avg_practice_score || 0),
        level: getPerformanceLevel(s.avg_practice_score),
        recommendation: getSubjectRecommendation(s)
      }))
    },
    practice_history: {
      attempts: practiceHistory.map(p => ({
        ...p,
        score: parseFloat(p.score).toFixed(2),
        percentage: parseFloat(p.percentage || 0).toFixed(2),
        time_spent_minutes: 'N/A'
      })),
      total_attempts: practiceHistory.length,
      average_score: practiceHistory.length > 0 ? 
        (practiceHistory.reduce((sum, p) => sum + parseFloat(p.score), 0) / practiceHistory.length).toFixed(2) : '0.00'
    },
    test_history: {
      tests: testHistory.map(t => ({
        ...t,
        total_score: t.total_score ? parseFloat(t.total_score).toFixed(2) : 'N/A',
        accuracy: t.accuracy ? parseFloat(t.accuracy).toFixed(2) : 'N/A',
        global_rank: t.global_rank || 'N/A',
        time_utilization_percent: t.time_utilization_percent || 'N/A'
      })),
      attended_count: testHistory.filter(t => t.attendance_status === 'attended').length,
      not_attended_count: testHistory.filter(t => t.attendance_status === 'not_attended').length,
      average_score: testHistory.filter(t => t.total_score).length > 0 ?
        (testHistory.filter(t => t.total_score)
          .reduce((sum, t) => sum + parseFloat(t.total_score), 0) / 
          testHistory.filter(t => t.total_score).length).toFixed(2) : '0.00'
    },
    performance_trend: {
      direction: trendDirection,
      daily_data: performanceTrend.map(d => ({
        date: d.date,
        avg_score: parseFloat(d.avg_daily_score || 0).toFixed(2),
        attempts: d.daily_attempts,
        time_spent: d.total_time_minutes || 0
      }))
    },
    quick_stats: {
      overall_score: parseFloat(student.overall_score).toFixed(2),
      activity_status: student.activity_status,
      last_activity: student.last_activity_date && student.last_activity_date > new Date('1970-01-02')
        ? new Date(student.last_activity_date).toLocaleDateString() 
        : 'No activity',
      total_practice_attempts: student.total_practice_attempts,
      total_tests: student.total_tests,
      improvement_rate: 'N/A'
    },
    recommendations: recommendations
  }, 'Student detailed analytics fetched successfully');
});

// ==================== EXPORT REPORTS ====================
export const exportIndividualStudentReport = catchAsync(async (req, res, next) => {
  const { studentId } = req.params;
  const tutorId = req.user.userId;

  // Verify student is under this tutor
  const [check] = await pool.execute(
    `SELECT 1 FROM students WHERE student_id = ? AND tutor_id = ?`,
    [studentId, tutorId]
  );

  if (!check[0]) {
    return next(new AppError('Student not found in your ward', 404));
  }

  // Get student data
  const [student] = await pool.execute(`
    SELECT 
      u.full_name,
      u.email,
      d.dept_name,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    WHERE s.student_id = ?
  `, [studentId]);

  // Get subject-wise performance
  const [subjects] = await pool.execute(`
    SELECT 
      sj.subject_name,
      COUNT(DISTINCT pa.practice_id) as attempts,
      COALESCE(AVG(pa.score), 0) as avg_score,
      COALESCE(MAX(pa.score), 0) as best_score
    FROM subjects sj
    LEFT JOIN topics t ON sj.subject_id = t.subject_id
    LEFT JOIN levels l ON t.topic_id = l.topic_id
    LEFT JOIN practice_attempts pa ON l.level_id = pa.level_id AND pa.student_id = ?
    WHERE pa.student_id IS NOT NULL
    GROUP BY sj.subject_id, sj.subject_name
  `, [studentId]);

  // Get test history
  const [tests] = await pool.execute(`
    SELECT 
      t.title,
      sta.total_score,
      ROUND((sta.correct_count / NULLIF((sta.correct_count + sta.wrong_count), 0)) * 100, 2) as accuracy,
      sta.first_attempt_start_time
    FROM student_test_attempts sta
    JOIN tests t ON sta.test_id = t.test_id
    WHERE sta.student_id = ? AND sta.status = 'completed'
    ORDER BY sta.first_attempt_start_time DESC
  `, [studentId]);

  // Create Excel workbook
  const workbook = new exceljs.Workbook();
  
  // Student Summary Sheet
  const summarySheet = workbook.addWorksheet('Student Summary');
  summarySheet.columns = [
    { header: 'Field', key: 'field', width: 25 },
    { header: 'Value', key: 'value', width: 30 }
  ];
  
  const studentData = student[0];
  summarySheet.addRows([
    { field: 'Student Name', value: studentData.full_name },
    { field: 'Email', value: studentData.email },
    { field: 'Department', value: studentData.dept_name },
    { field: 'Batch Year', value: studentData.batch_year },
    { field: 'Practice Score', value: parseFloat(studentData.practice_score).toFixed(2) },
    { field: 'Test Score', value: parseFloat(studentData.test_score).toFixed(2) },
    { field: 'Overall Score', value: ((parseFloat(studentData.practice_score) + parseFloat(studentData.test_score)) / 2).toFixed(2) },
    { field: 'Report Generated', value: new Date().toLocaleString() }
  ]);

  // Subject Performance Sheet
  const subjectSheet = workbook.addWorksheet('Subject Performance');
  subjectSheet.columns = [
    { header: 'Subject', key: 'subject', width: 25 },
    { header: 'Attempts', key: 'attempts', width: 15 },
    { header: 'Average Score', key: 'avg_score', width: 15 },
    { header: 'Best Score', key: 'best_score', width: 15 },
    { header: 'Performance Level', key: 'level', width: 20 }
  ];

  subjects.forEach(sub => {
    subjectSheet.addRow({
      subject: sub.subject_name,
      attempts: sub.attempts,
      avg_score: parseFloat(sub.avg_score || 0).toFixed(2),
      best_score: parseFloat(sub.best_score || 0).toFixed(2),
      level: getPerformanceLevel(sub.avg_score)
    });
  });

  // Test History Sheet
  const testSheet = workbook.addWorksheet('Test History');
  testSheet.columns = [
    { header: 'Test Name', key: 'test_name', width: 30 },
    { header: 'Score', key: 'score', width: 15 },
    { header: 'Accuracy %', key: 'accuracy', width: 15 },
    { header: 'Date Taken', key: 'date', width: 20 }
  ];

  tests.forEach(test => {
    testSheet.addRow({
      test_name: test.title,
      score: parseFloat(test.total_score || 0).toFixed(2),
      accuracy: test.accuracy ? `${parseFloat(test.accuracy).toFixed(2)}%` : 'N/A',
      date: new Date(test.first_attempt_start_time).toLocaleDateString()
    });
  });

  // Style headers
  [summarySheet, subjectSheet, testSheet].forEach(sheet => {
    sheet.getRow(1).font = { bold: true };
    sheet.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE6E6E6' }
    };
  });

  // Set response headers
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="Student_Report_${studentId}.xlsx"`);

  // Write to response
  await workbook.xlsx.write(res);
  res.end();
});

export const exportWardSummaryReport = catchAsync(async (req, res, next) => {
  const tutorId = req.user.userId;

  // Get all ward students with performance data
  const [students] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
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
      )) as last_activity
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.tutor_id = ?
    GROUP BY s.student_id, u.full_name, u.email, d.dept_name, 
             s.batch_year, s.practice_score, s.test_score
    ORDER BY overall_score DESC
  `, [tutorId]);

  // Create Excel workbook
  const workbook = new exceljs.Workbook();
  
  // Ward Summary Sheet
  const summarySheet = workbook.addWorksheet('Ward Summary');
  summarySheet.columns = [
    { header: 'Student ID', key: 'student_id', width: 15 },
    { header: 'Full Name', key: 'full_name', width: 25 },
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Department', key: 'dept_name', width: 20 },
    { header: 'Batch Year', key: 'batch_year', width: 15 },
    { header: 'Practice Score', key: 'practice_score', width: 15 },
    { header: 'Test Score', key: 'test_score', width: 15 },
    { header: 'Overall Score', key: 'overall_score', width: 15 },
    { header: 'Practice Attempts', key: 'practice_attempts', width: 15 },
    { header: 'Tests Taken', key: 'tests_taken', width: 15 },
    { header: 'Last Activity', key: 'last_activity', width: 20 },
    { header: 'Performance Level', key: 'performance_level', width: 20 }
  ];

  students.forEach(student => {
    const overallScore = parseFloat(student.overall_score);
    const lastActivity = student.last_activity && new Date(student.last_activity) > new Date('1970-01-02')
      ? new Date(student.last_activity).toLocaleDateString()
      : 'No activity';
    
    summarySheet.addRow({
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      dept_name: student.dept_name,
      batch_year: student.batch_year,
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: overallScore.toFixed(2),
      practice_attempts: student.total_practice_attempts,
      tests_taken: student.total_tests,
      last_activity: lastActivity,
      performance_level: getOverallPerformanceLevel(overallScore)
    });
  });

  // Add summary statistics row
  const avgPracticeScore = students.length > 0 ? 
    students.reduce((sum, s) => sum + parseFloat(s.practice_score), 0) / students.length : 0;
  const avgTestScore = students.length > 0 ? 
    students.reduce((sum, s) => sum + parseFloat(s.test_score), 0) / students.length : 0;
  const totalPracticeAttempts = students.reduce((sum, s) => sum + (s.total_practice_attempts || 0), 0);
  const totalTests = students.reduce((sum, s) => sum + (s.total_tests || 0), 0);

  summarySheet.addRow({});
  summarySheet.addRow({
    student_id: 'SUMMARY',
    full_name: '',
    email: '',
    dept_name: 'Total Students: ' + students.length,
    batch_year: '',
    practice_score: `Avg: ${avgPracticeScore.toFixed(2)}`,
    test_score: `Avg: ${avgTestScore.toFixed(2)}`,
    overall_score: `Avg: ${((avgPracticeScore + avgTestScore) / 2).toFixed(2)}`,
    practice_attempts: `Total: ${totalPracticeAttempts}`,
    tests_taken: `Total: ${totalTests}`,
    last_activity: '',
    performance_level: ''
  });

  // Style headers and summary
  summarySheet.getRow(1).font = { bold: true };
  summarySheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE6E6E6' }
  };
  
  const summaryRow = summarySheet.getRow(students.length + 3);
  summaryRow.font = { bold: true, color: { argb: 'FF0000FF' } };

  // Set response headers
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="Ward_Summary_Report.xlsx"`);

  // Write to response
  await workbook.xlsx.write(res);
  res.end();
});

export const exportTestWisePerformance = catchAsync(async (req, res, next) => {
  const tutorId = req.user.userId;
  
  // Get test-wise performance data for tutor's wards
  const [testPerformance] = await pool.execute(`
    SELECT 
      t.test_id,
      t.title as test_name,
      COUNT(DISTINCT sta.student_id) as student_count,
      COALESCE(AVG(sta.total_score), 0) as avg_score,
      COALESCE(MIN(sta.total_score), 0) as min_score,
      COALESCE(MAX(sta.total_score), 0) as max_score,
      COALESCE(AVG((sta.correct_count / NULLIF((sta.correct_count + sta.wrong_count), 0)) * 100), 0) as avg_accuracy
    FROM tests t
    LEFT JOIN student_test_attempts sta ON t.test_id = sta.test_id
    WHERE sta.student_id IN (
      SELECT student_id FROM students WHERE tutor_id = ?
    )
    AND sta.status = 'completed'
    GROUP BY t.test_id, t.title
    ORDER BY t.end_time DESC
  `, [tutorId]);

  // Create Excel workbook
  const workbook = new exceljs.Workbook();
  const sheet = workbook.addWorksheet('Test-wise Performance');
  
  sheet.columns = [
    { header: 'Test ID', key: 'test_id', width: 15 },
    { header: 'Test Name', key: 'test_name', width: 30 },
    { header: 'Students Attempted', key: 'student_count', width: 20 },
    { header: 'Average Score', key: 'avg_score', width: 15 },
    { header: 'Min Score', key: 'min_score', width: 15 },
    { header: 'Max Score', key: 'max_score', width: 15 },
    { header: 'Average Accuracy %', key: 'avg_accuracy', width: 20 }
  ];

  testPerformance.forEach(test => {
    sheet.addRow({
      test_id: test.test_id,
      test_name: test.test_name,
      student_count: test.student_count,
      avg_score: parseFloat(test.avg_score || 0).toFixed(2),
      min_score: parseFloat(test.min_score || 0).toFixed(2),
      max_score: parseFloat(test.max_score || 0).toFixed(2),
      avg_accuracy: test.avg_accuracy ? `${parseFloat(test.avg_accuracy).toFixed(2)}%` : 'N/A'
    });
  });

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE6E6E6' }
  };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="Test_Wise_Performance.xlsx"');
  
  await workbook.xlsx.write(res);
  res.end();
});

export const exportSubjectWiseAnalytics = catchAsync(async (req, res, next) => {
  const tutorId = req.user.userId;
  
  // Get subject-wise analytics for tutor's wards
  const [subjectAnalytics] = await pool.execute(`
    SELECT 
      sj.subject_id,
      sj.subject_name,
      COUNT(DISTINCT s.student_id) as total_students,
      COUNT(DISTINCT pa.practice_id) as total_attempts,
      COALESCE(AVG(pa.score), 0) as avg_score,
      COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN pa.practice_id END) as passed_attempts,
      ROUND((COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN pa.practice_id END) / NULLIF(COUNT(DISTINCT pa.practice_id), 0) * 100), 2) as pass_rate
    FROM subjects sj
    LEFT JOIN topics t ON sj.subject_id = t.subject_id
    LEFT JOIN levels l ON t.topic_id = l.topic_id
    LEFT JOIN practice_attempts pa ON l.level_id = pa.level_id
    LEFT JOIN students s ON pa.student_id = s.student_id
    WHERE s.tutor_id = ?
    GROUP BY sj.subject_id, sj.subject_name
    HAVING COUNT(DISTINCT pa.practice_id) > 0
    ORDER BY avg_score DESC
  `, [tutorId]);

  // Create Excel workbook
  const workbook = new exceljs.Workbook();
  const sheet = workbook.addWorksheet('Subject-wise Analytics');
  
  sheet.columns = [
    { header: 'Subject ID', key: 'subject_id', width: 15 },
    { header: 'Subject Name', key: 'subject_name', width: 25 },
    { header: 'Total Students', key: 'total_students', width: 15 },
    { header: 'Total Attempts', key: 'total_attempts', width: 15 },
    { header: 'Average Score', key: 'avg_score', width: 15 },
    { header: 'Passed Attempts', key: 'passed_attempts', width: 15 },
    { header: 'Pass Rate %', key: 'pass_rate', width: 15 }
  ];

  subjectAnalytics.forEach(subject => {
    sheet.addRow({
      subject_id: subject.subject_id,
      subject_name: subject.subject_name,
      total_students: subject.total_students,
      total_attempts: subject.total_attempts,
      avg_score: parseFloat(subject.avg_score || 0).toFixed(2),
      passed_attempts: subject.passed_attempts,
      pass_rate: subject.pass_rate ? `${parseFloat(subject.pass_rate).toFixed(2)}%` : '0%'
    });
  });

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE6E6E6' }
  };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', 'attachment; filename="Subject_Wise_Analytics.xlsx"');
  
  await workbook.xlsx.write(res);
  res.end();
});

// ==================== HELPER FUNCTIONS ====================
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

function getPerformanceLevel(score) {
  if (!score) return 'No Data';
  const numScore = parseFloat(score);
  if (numScore >= 80) return 'Excellent';
  if (numScore >= 70) return 'Good';
  if (numScore >= 60) return 'Average';
  if (numScore >= 50) return 'Below Average';
  return 'Needs Improvement';
}

function getOverallPerformanceLevel(overallScore) {
  if (overallScore >= 75) return 'Excellent';
  if (overallScore >= 65) return 'Good';
  if (overallScore >= 55) return 'Average';
  if (overallScore >= 45) return 'Below Average';
  return 'Needs Attention';
}

function getSubjectRecommendation(subject) {
  const avgScore = parseFloat(subject.avg_practice_score || 0);
  
  if (avgScore >= 80) {
    return 'Excellent performance! Consider advanced topics.';
  } else if (avgScore >= 70) {
    return 'Good performance. Focus on consistency.';
  } else if (avgScore >= 60) {
    return 'Average performance. Review difficult concepts.';
  } else if (avgScore >= 50) {
    return 'Needs improvement. Practice more questions.';
  } else {
    return 'Requires focused attention. Consider extra help.';
  }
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
    recommendations.push(`You have missed ${notAttendedTests} tests. Try to attend all scheduled tests.`);
  }
  
  const practiceScores = practiceHistory.map(p => parseFloat(p.score));
  if (practiceScores.length > 5) {
    const scoreVariance = Math.max(...practiceScores) - Math.min(...practiceScores);
    if (scoreVariance > 30) {
      recommendations.push('Work on consistency. Your scores vary significantly between attempts.');
    }
  }
  
  return recommendations;
}