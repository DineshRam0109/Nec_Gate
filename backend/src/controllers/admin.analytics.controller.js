// src/controllers/admin.analytics.controller.js - FIXED VERSION
import { pool } from '../config/db.js';
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import exceljs from 'exceljs';

// ==================== ADMIN ANALYTICS DASHBOARD - FIXED ====================
export const getAdminDashboard = catchAsync(async (req, res, next) => {
  const { dept_ids, batch_years } = req.query;
  
  console.log('Dashboard request received:', { dept_ids, batch_years });

  // Get filter options first (departments and years)
  const [allDepts] = await pool.execute(`SELECT dept_id, dept_name, dept_code FROM departments ORDER BY dept_name`);
  const [allYears] = await pool.execute(`SELECT DISTINCT batch_year FROM students WHERE batch_year IS NOT NULL ORDER BY batch_year DESC`);

  // Parse arrays from query params
  const deptIds = dept_ids ? dept_ids.split(',').map(id => parseInt(id)).filter(id => !isNaN(id)) : [];
  const batchYears = batch_years ? batch_years.split(',').map(year => parseInt(year)).filter(year => !isNaN(year)) : [];

  // Build dynamic WHERE clause for student queries
  let whereClause = '1=1';
  let queryParams = [];
  
  const conditions = [];
  if (deptIds.length > 0) {
    const placeholders = deptIds.map(() => '?').join(',');
    conditions.push(`s.dept_id IN (${placeholders})`);
    queryParams.push(...deptIds);
  }
  if (batchYears.length > 0) {
    const placeholders = batchYears.map(() => '?').join(',');
    conditions.push(`s.batch_year IN (${placeholders})`);
    queryParams.push(...batchYears);
  }
  
  if (conditions.length > 0) {
    whereClause = conditions.join(' AND ');
  }

  // 1. Get overall stats
  let overallQuery = `
    SELECT 
      COUNT(DISTINCT s.student_id) as total_students,
      COALESCE(AVG(s.practice_score), 0) as avg_practice_score,
      COALESCE(AVG(s.test_score), 0) as avg_test_score,
      COUNT(DISTINCT s.dept_id) as total_departments
    FROM students s
  `;
  
  if (conditions.length > 0) {
    overallQuery += ` WHERE ${whereClause}`;
  }
  
  console.log('Overall query:', overallQuery);
  console.log('Query params:', queryParams);
  const [overallStats] = await pool.execute(overallQuery, queryParams);
  console.log('Overall stats:', overallStats[0]);

  // 2. Get department breakdown
  let deptQuery = `
    SELECT 
      d.dept_id,
      d.dept_name,
      d.dept_code,
      COUNT(DISTINCT s.student_id) as student_count,
      COALESCE(AVG(s.practice_score), 0) as avg_practice_score,
      COALESCE(AVG(s.test_score), 0) as avg_test_score
    FROM departments d
    LEFT JOIN students s ON d.dept_id = s.dept_id
  `;
  
  let deptParams = [];
  const deptConditions = [];
  
  if (deptIds.length > 0) {
    const placeholders = deptIds.map(() => '?').join(',');
    deptConditions.push(`d.dept_id IN (${placeholders})`);
    deptParams.push(...deptIds);
  }
  
  if (batchYears.length > 0) {
    const placeholders = batchYears.map(() => '?').join(',');
    deptConditions.push(`s.batch_year IN (${placeholders})`);
    deptParams.push(...batchYears);
  }
  
  if (deptConditions.length > 0) {
    deptQuery += ` WHERE ${deptConditions.join(' AND ')}`;
  }
  
  deptQuery += ` GROUP BY d.dept_id, d.dept_name, d.dept_code ORDER BY d.dept_name`;
  
  const [deptBreakdown] = await pool.execute(deptQuery, deptParams);
  console.log('Department breakdown count:', deptBreakdown.length);

  // 3. Get year breakdown
  let yearQuery = `
    SELECT 
      s.batch_year,
      COUNT(DISTINCT s.student_id) as student_count,
      COALESCE(AVG(s.practice_score), 0) as avg_practice_score,
      COALESCE(AVG(s.test_score), 0) as avg_test_score
    FROM students s
  `;
  
  let yearParams = [];
  if (conditions.length > 0) {
    yearQuery += ` WHERE ${whereClause}`;
    yearParams = [...queryParams];
  }
  
  yearQuery += ` GROUP BY s.batch_year ORDER BY s.batch_year DESC`;
  
  const [yearBreakdown] = await pool.execute(yearQuery, yearParams);

  // 4. Performance distribution
  let perfQuery = `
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
  `;
  
  if (conditions.length > 0) {
    perfQuery += ` WHERE ${whereClause}`;
  }
  
  perfQuery += ` GROUP BY score_range ORDER BY 
    CASE score_range
      WHEN '90-100' THEN 1
      WHEN '80-89' THEN 2
      WHEN '70-79' THEN 3
      WHEN '60-69' THEN 4
      WHEN '50-59' THEN 5
      WHEN 'Below 50' THEN 6
    END`;
  
  const [performanceDistribution] = await pool.execute(perfQuery, conditions.length > 0 ? queryParams : []);

  // 5. Top 10 students
  let topStudentsQuery = `
    SELECT 
      s.student_id,
      u.full_name,
      d.dept_name,
      d.dept_code,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
  `;
  
  if (conditions.length > 0) {
    topStudentsQuery += ` WHERE ${whereClause}`;
  }
  
  topStudentsQuery += ` ORDER BY overall_score DESC LIMIT 10`;
  
  const [topStudents] = await pool.execute(topStudentsQuery, conditions.length > 0 ? queryParams : []);

  // 6. Get monthly trends data (only if we have students)
  let monthlyTrends = [];
  if (overallStats[0]?.total_students > 0) {
    let monthlyTrendsQuery = `
      SELECT 
        DATE_FORMAT(pa.attempt_at, '%Y-%m') as month,
        COUNT(DISTINCT pa.student_id) as active_students,
        COUNT(pa.practice_id) as total_attempts,
        COALESCE(AVG(pa.score), 0) as avg_practice_score
      FROM practice_attempts pa
      JOIN students s ON pa.student_id = s.student_id
      WHERE pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 6 MONTH)
    `;
    
    let monthlyTrendsParams = [];
    if (conditions.length > 0) {
      monthlyTrendsQuery += ` AND ${whereClause}`;
      monthlyTrendsParams = [...queryParams];
    }
    
    monthlyTrendsQuery += ` GROUP BY DATE_FORMAT(pa.attempt_at, '%Y-%m') ORDER BY month`;
    
    const [monthlyTrendsResult] = await pool.execute(monthlyTrendsQuery, monthlyTrendsParams);
    monthlyTrends = monthlyTrendsResult;
  }

  // 7. Get year-wise breakdown for comparison
  let yearWiseQuery = `
    SELECT 
      s.batch_year,
      COUNT(DISTINCT s.student_id) as student_count,
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests,
      SUM(CASE WHEN COALESCE(s.practice_score, 0) >= 70 THEN 1 ELSE 0 END) as top_practice_students,
      SUM(CASE WHEN COALESCE(s.test_score, 0) >= 70 THEN 1 ELSE 0 END) as top_test_students
    FROM students s
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
  `;
  
  let yearWiseParams = [];
  if (conditions.length > 0) {
    yearWiseQuery += ` WHERE ${whereClause}`;
    yearWiseParams = [...queryParams];
  }
  
  yearWiseQuery += ` GROUP BY s.batch_year ORDER BY s.batch_year DESC`;
  
  const [yearWiseBreakdown] = await pool.execute(yearWiseQuery, yearWiseParams);

  // 8. Get subject performance data (only if we have attempts)
  let subjectPerformance = [];
  if (overallStats[0]?.total_students > 0) {
    let subjectPerfQuery = `
      SELECT 
        sj.subject_id,
        sj.subject_name,
        COUNT(DISTINCT pa.practice_id) as total_attempts,
        COALESCE(AVG(pa.score), 0) as avg_score,
        COALESCE(MAX(pa.score), 0) as max_score,
        COALESCE(MIN(pa.score), 0) as min_score,
        COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= 70 THEN pa.student_id END) as high_scorers,
        COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) < 50 THEN pa.student_id END) as low_scorers
      FROM subjects sj
      LEFT JOIN topics t ON sj.subject_id = t.subject_id
      LEFT JOIN levels l ON t.topic_id = l.topic_id
      LEFT JOIN practice_attempts pa ON l.level_id = pa.level_id
      LEFT JOIN students s ON pa.student_id = s.student_id
    `;
    
    let subjectPerfParams = [];
    if (conditions.length > 0) {
      subjectPerfQuery += ` WHERE ${whereClause}`;
      subjectPerfParams = [...queryParams];
    }
    
    subjectPerfQuery += ` GROUP BY sj.subject_id, sj.subject_name HAVING total_attempts > 0 ORDER BY avg_score DESC LIMIT 10`;
    
    const [subjectPerformanceResult] = await pool.execute(subjectPerfQuery, subjectPerfParams);
    subjectPerformance = subjectPerformanceResult;
  }

  // 9. Get tutor performance data (if available)
  let tutorPerformance = [];
  if (overallStats[0]?.total_students > 0) {
    let tutorPerfQuery = `
      SELECT 
        tutor.user_id as tutor_id,
        tutor.full_name as tutor_name,
        COUNT(DISTINCT s.student_id) as total_students,
        COALESCE(AVG(s.practice_score), 0) as avg_practice_score,
        COALESCE(AVG(s.test_score), 0) as avg_test_score,
        SUM(CASE WHEN COALESCE(s.practice_score, 0) >= 70 THEN 1 ELSE 0 END) as high_performing_students,
        SUM(CASE WHEN COALESCE(s.practice_score, 0) < 50 THEN 1 ELSE 0 END) as low_performing_students
      FROM students s
      LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
      WHERE tutor.user_id IS NOT NULL
    `;
    
    let tutorPerfParams = [];
    if (conditions.length > 0) {
      tutorPerfQuery += ` AND ${whereClause}`;
      tutorPerfParams = [...queryParams];
    }
    
    tutorPerfQuery += ` GROUP BY tutor.user_id, tutor.full_name ORDER BY avg_practice_score DESC LIMIT 8`;
    
    const [tutorPerformanceResult] = await pool.execute(tutorPerfQuery, tutorPerfParams);
    tutorPerformance = tutorPerformanceResult;
  }

  // 10. Activity analysis (based on practice attempts)
  let activityAnalysis = [
    { activity_level: 'Very Active', student_count: 0 },
    { activity_level: 'Active', student_count: 0 },
    { activity_level: 'Moderate', student_count: 0 },
    { activity_level: 'Inactive', student_count: 0 }
  ];
  
  if (overallStats[0]?.total_students > 0) {
    let activityQuery = `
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
            COALESCE(MAX(pa.attempt_at), '2000-01-01'),
            COALESCE(MAX(sta.first_attempt_start_time), '2000-01-01')
          ) as last_activity
        FROM students s
        LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
        LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id
    `;
      
    let activityParams = [];
    if (conditions.length > 0) {
      activityQuery += ` WHERE ${whereClause}`;
      activityParams = [...queryParams];
    }
      
    activityQuery += ` GROUP BY s.student_id ) activity_data
      GROUP BY activity_level
      ORDER BY FIELD(activity_level, 'Very Active', 'Active', 'Moderate', 'Inactive')`;
    
    const [activityResult] = await pool.execute(activityQuery, activityParams);
    if (activityResult.length > 0) {
      activityAnalysis = activityResult;
    }
  }

  console.log('Dashboard data fetched successfully:', {
    totalStudents: overallStats[0]?.total_students,
    deptCount: deptBreakdown.length,
    yearCount: yearBreakdown.length,
    topStudents: topStudents.length
  });

  return successResponse(res, {
    filters: {
      departments: allDepts,
      years: allYears,
      selected_depts: deptIds,
      selected_years: batchYears
    },
    overview: {
      total_students: overallStats[0]?.total_students || 0,
      avg_practice_score: parseFloat(overallStats[0]?.avg_practice_score || 0).toFixed(2),
      avg_test_score: parseFloat(overallStats[0]?.avg_test_score || 0).toFixed(2),
      total_departments: overallStats[0]?.total_departments || 0
    },
    breakdowns: {
      departments: deptBreakdown.map(d => ({
        ...d,
        avg_practice_score: parseFloat(d.avg_practice_score || 0).toFixed(2),
        avg_test_score: parseFloat(d.avg_test_score || 0).toFixed(2),
        student_count: parseInt(d.student_count) || 0
      })),
      years: yearBreakdown.map(y => ({
        ...y,
        avg_practice_score: parseFloat(y.avg_practice_score || 0).toFixed(2),
        avg_test_score: parseFloat(y.avg_test_score || 0).toFixed(2),
        student_count: parseInt(y.student_count) || 0
      }))
    },
    visualizations: {
      performance_distribution: performanceDistribution,
      activity_analysis: activityAnalysis,
      monthly_trends: monthlyTrends.map(mt => ({
        month: mt.month,
        active_students: mt.active_students || 0,
        total_attempts: mt.total_attempts || 0,
        avg_practice_score: parseFloat(mt.avg_practice_score || 0).toFixed(2)
      })),
      year_wise_breakdown: yearWiseBreakdown.map(yb => ({
        batch_year: yb.batch_year,
        student_count: yb.student_count || 0,
        total_practice_attempts: yb.total_practice_attempts || 0,
        total_tests: yb.total_tests || 0,
        top_practice_students: yb.top_practice_students || 0,
        top_test_students: yb.top_test_students || 0
      }))
    },
    performance_data: {
      top_performers: topStudents.map(s => ({
        ...s,
        practice_score: parseFloat(s.practice_score).toFixed(2),
        test_score: parseFloat(s.test_score).toFixed(2),
        overall_score: parseFloat(s.overall_score).toFixed(2)
      })),
      subject_performance: subjectPerformance.map(sp => ({
        subject_id: sp.subject_id,
        subject_name: sp.subject_name,
        total_attempts: sp.total_attempts || 0,
        avg_score: parseFloat(sp.avg_score || 0).toFixed(2),
        max_score: parseFloat(sp.max_score || 0).toFixed(2),
        min_score: parseFloat(sp.min_score || 0).toFixed(2),
        high_scorers: sp.high_scorers || 0,
        low_scorers: sp.low_scorers || 0
      })),
      tutor_performance: tutorPerformance.map(tp => ({
        tutor_id: tp.tutor_id,
        tutor_name: tp.tutor_name,
        total_students: tp.total_students || 0,
        avg_practice_score: parseFloat(tp.avg_practice_score || 0).toFixed(2),
        avg_test_score: parseFloat(tp.avg_test_score || 0).toFixed(2),
        high_performing_students: tp.high_performing_students || 0,
        low_performing_students: tp.low_performing_students || 0
      }))
    },
    top_students: topStudents.map(s => ({
      ...s,
      practice_score: parseFloat(s.practice_score).toFixed(2),
      test_score: parseFloat(s.test_score).toFixed(2),
      overall_score: parseFloat(s.overall_score).toFixed(2)
    }))
  }, 'Admin dashboard fetched successfully');
});

// ==================== ADMIN STUDENT LIST - COMPLETELY FIXED ====================
export const getAdminStudents = catchAsync(async (req, res, next) => {
  const { 
    dept_ids, 
    batch_years, 
    search_term = '', 
    page = 1, 
    limit = 20,
    dept_id,
    batch_year,
    min_score,
    max_score,
    activity_status,
    tutor_id
  } = req.query;
  
  console.log('Students request:', { 
    dept_ids, 
    batch_years, 
    search_term, 
    page, 
    limit,
    dept_id,
    batch_year,
    min_score,
    max_score,
    activity_status,
    tutor_id
  });

  const pageNum = Number(page) || 1;
  const limitNum = Number(limit) || 20;
  const offset = (pageNum - 1) * limitNum;

  // Build main query with all filters
  let query = `
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      COALESCE(d.dept_name, 'Not Assigned') as dept_name,
      COALESCE(d.dept_code, 'N/A') as dept_code,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score,
      tutor.full_name as tutor_name,
      tutor.user_id as tutor_id
    FROM users u
    INNER JOIN students s ON u.user_id = s.student_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
    WHERE u.role = 'Student'
  `;
  
  let params = [];
  
  // DEPARTMENT FILTER LOGIC:
  // If specific dept_id is provided (from student list filter), use ONLY that
  // Otherwise, use dept_ids (from main dashboard filter)
  if (dept_id && !isNaN(dept_id)) {
    query += ` AND s.dept_id = ?`;
    params.push(Number(dept_id));
  } else if (dept_ids) {
    const deptIdsArray = dept_ids.split(',').map(id => Number(id)).filter(id => !isNaN(id));
    if (deptIdsArray.length > 0) {
      query += ` AND s.dept_id IN (${deptIdsArray.map(() => '?').join(',')})`;
      params.push(...deptIdsArray);
    }
  }
  
  // BATCH YEAR FILTER LOGIC:
  // If specific batch_year is provided (from student list filter), use ONLY that
  // Otherwise, use batch_years (from main dashboard filter)
  if (batch_year && !isNaN(batch_year)) {
    query += ` AND s.batch_year = ?`;
    params.push(Number(batch_year));
  } else if (batch_years) {
    const batchYearsArray = batch_years.split(',').map(year => Number(year)).filter(year => !isNaN(year));
    if (batchYearsArray.length > 0) {
      query += ` AND s.batch_year IN (${batchYearsArray.map(() => '?').join(',')})`;
      params.push(...batchYearsArray);
    }
  }
  
  // Tutor filter - show only students assigned to this tutor
  if (tutor_id && !isNaN(tutor_id)) {
    query += ` AND s.tutor_id = ?`;
    params.push(Number(tutor_id));
  }
  
  // Overall score range filter (based on overall score = (practice + test) / 2)
  if (min_score && !isNaN(min_score)) {
    query += ` AND ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) >= ?`;
    params.push(Number(min_score));
  }
  
  if (max_score && !isNaN(max_score)) {
    query += ` AND ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) <= ?`;
    params.push(Number(max_score));
  }
  
  // Search term filter
  if (search_term && search_term.trim() !== '') {
    query += ` AND (u.full_name LIKE ? OR u.email LIKE ?)`;
    params.push(`%${search_term}%`, `%${search_term}%`);
  }
  
  // Activity status filter based on last activity
  if (activity_status && activity_status !== '') {
    if (activity_status === 'active') {
      // Active: Last activity within 7 days
      query += ` AND (
        EXISTS (
          SELECT 1 FROM practice_attempts pa 
          WHERE pa.student_id = s.student_id 
          AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        ) OR EXISTS (
          SELECT 1 FROM student_test_attempts sta 
          WHERE sta.student_id = s.student_id 
          AND sta.status = 'completed'
          AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        )
      )`;
    } else if (activity_status === 'moderate') {
      // Moderate: Last activity within 30 days but not in last 7 days
      query += ` AND (
        (EXISTS (
          SELECT 1 FROM practice_attempts pa 
          WHERE pa.student_id = s.student_id 
          AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        ) OR EXISTS (
          SELECT 1 FROM student_test_attempts sta 
          WHERE sta.student_id = s.student_id 
          AND sta.status = 'completed'
          AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        ))
        AND NOT (
          EXISTS (
            SELECT 1 FROM practice_attempts pa 
            WHERE pa.student_id = s.student_id 
            AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
          ) OR EXISTS (
            SELECT 1 FROM student_test_attempts sta 
            WHERE sta.student_id = s.student_id 
            AND sta.status = 'completed'
            AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 7 DAY)
          )
        )
      )`;
    } else if (activity_status === 'inactive') {
      // Inactive: No activity in last 30 days
      query += ` AND NOT (
        EXISTS (
          SELECT 1 FROM practice_attempts pa 
          WHERE pa.student_id = s.student_id 
          AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        ) OR EXISTS (
          SELECT 1 FROM student_test_attempts sta 
          WHERE sta.student_id = s.student_id 
          AND sta.status = 'completed'
          AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        )
      )`;
    }
  }
  
  // Use string interpolation for LIMIT/OFFSET (not parameterized)
  query += ` ORDER BY overall_score DESC, u.full_name ASC LIMIT ${limitNum} OFFSET ${offset}`;
  
  console.log('Main query:', query);
  console.log('Main query params:', params);
  
  const [students] = await pool.execute(query, params);
  
  // Count query with same filters
  let countQuery = `
    SELECT COUNT(*) as total
    FROM users u
    INNER JOIN students s ON u.user_id = s.student_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
    WHERE u.role = 'Student'
  `;
  
  let countParams = [];
  
  // Apply same filter logic to count query
  if (dept_id && !isNaN(dept_id)) {
    countQuery += ` AND s.dept_id = ?`;
    countParams.push(Number(dept_id));
  } else if (dept_ids) {
    const deptIdsArray = dept_ids.split(',').map(id => Number(id)).filter(id => !isNaN(id));
    if (deptIdsArray.length > 0) {
      countQuery += ` AND s.dept_id IN (${deptIdsArray.map(() => '?').join(',')})`;
      countParams.push(...deptIdsArray);
    }
  }
  
  if (batch_year && !isNaN(batch_year)) {
    countQuery += ` AND s.batch_year = ?`;
    countParams.push(Number(batch_year));
  } else if (batch_years) {
    const batchYearsArray = batch_years.split(',').map(year => Number(year)).filter(year => !isNaN(year));
    if (batchYearsArray.length > 0) {
      countQuery += ` AND s.batch_year IN (${batchYearsArray.map(() => '?').join(',')})`;
      countParams.push(...batchYearsArray);
    }
  }
  
  if (tutor_id && !isNaN(tutor_id)) {
    countQuery += ` AND s.tutor_id = ?`;
    countParams.push(Number(tutor_id));
  }
  
  if (min_score && !isNaN(min_score)) {
    countQuery += ` AND ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) >= ?`;
    countParams.push(Number(min_score));
  }
  
  if (max_score && !isNaN(max_score)) {
    countQuery += ` AND ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) <= ?`;
    countParams.push(Number(max_score));
  }
  
  if (search_term && search_term.trim() !== '') {
    countQuery += ` AND (u.full_name LIKE ? OR u.email LIKE ?)`;
    countParams.push(`%${search_term}%`, `%${search_term}%`);
  }
  
  // Activity status filter for count query
  if (activity_status && activity_status !== '') {
    if (activity_status === 'active') {
      countQuery += ` AND (
        EXISTS (
          SELECT 1 FROM practice_attempts pa 
          WHERE pa.student_id = s.student_id 
          AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        ) OR EXISTS (
          SELECT 1 FROM student_test_attempts sta 
          WHERE sta.student_id = s.student_id 
          AND sta.status = 'completed'
          AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 7 DAY)
        )
      )`;
    } else if (activity_status === 'moderate') {
      countQuery += ` AND (
        (EXISTS (
          SELECT 1 FROM practice_attempts pa 
          WHERE pa.student_id = s.student_id 
          AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        ) OR EXISTS (
          SELECT 1 FROM student_test_attempts sta 
          WHERE sta.student_id = s.student_id 
          AND sta.status = 'completed'
          AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        ))
        AND NOT (
          EXISTS (
            SELECT 1 FROM practice_attempts pa 
            WHERE pa.student_id = s.student_id 
            AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
          ) OR EXISTS (
            SELECT 1 FROM student_test_attempts sta 
            WHERE sta.student_id = s.student_id 
            AND sta.status = 'completed'
            AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 7 DAY)
          )
        )
      )`;
    } else if (activity_status === 'inactive') {
      countQuery += ` AND NOT (
        EXISTS (
          SELECT 1 FROM practice_attempts pa 
          WHERE pa.student_id = s.student_id 
          AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        ) OR EXISTS (
          SELECT 1 FROM student_test_attempts sta 
          WHERE sta.student_id = s.student_id 
          AND sta.status = 'completed'
          AND sta.first_attempt_start_time >= DATE_SUB(NOW(), INTERVAL 30 DAY)
        )
      )`;
    }
  }
  
  const [countResult] = await pool.execute(countQuery, countParams);
  const total = countResult[0]?.total || 0;

  // Get activity data for the filtered students
  const studentIds = students.map(s => s.student_id);
  let activityData = [];
  
  if (studentIds.length > 0) {
    const placeholders = studentIds.map(() => '?').join(',');
    
    // Get activity data with improved performance
    const [activities] = await pool.execute(`
      SELECT 
        student_id,
        total_practice_attempts,
        total_tests,
        last_activity
      FROM (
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
          END as last_activity
        FROM students s
        LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
        LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id AND sta.status = 'completed'
        WHERE s.student_id IN (${placeholders})
        GROUP BY s.student_id
      ) activity_data
    `, studentIds);
    
    activityData = activities;
  }

  // Format students with proper last activity date and time
  const formattedStudents = students.map(student => {
    const activity = activityData.find(a => a.student_id === student.student_id);
    
    let lastActivity = null;
    let lastActivityDate = 'No activity';
    let lastActivityTime = '';
    let activityStatus = 'inactive';
    
    if (activity?.last_activity) {
      lastActivity = activity.last_activity;
      const activityDate = new Date(activity.last_activity);
      lastActivityDate = activityDate.toLocaleDateString();
      lastActivityTime = activityDate.toLocaleTimeString([], { 
        hour: '2-digit', 
        minute: '2-digit',
        hour12: true 
      });
      
      // Calculate activity status
      const daysDiff = Math.floor((new Date() - activityDate) / (1000 * 60 * 60 * 24));
      if (daysDiff <= 7) activityStatus = 'active';
      else if (daysDiff <= 30) activityStatus = 'moderate';
      else activityStatus = 'inactive';
    }

    return {
      student_id: student.student_id,
      full_name: student.full_name || `Student ${student.student_id}`,
      email: student.email || 'No email',
      dept_name: student.dept_name,
      dept_code: student.dept_code,
      batch_year: student.batch_year || 'N/A',
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: parseFloat(student.overall_score).toFixed(2),
      tutor_name: student.tutor_name || 'Not assigned',
      tutor_id: student.tutor_id || null,
      total_practice_attempts: activity?.total_practice_attempts || 0,
      total_tests: activity?.total_tests || 0,
      last_activity: lastActivity,
      last_activity_date: lastActivityDate,
      last_activity_time: lastActivityTime,
      activity_status: activityStatus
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

export const getTutorsList = catchAsync(async (req, res, next) => {
  const { dept_ids, batch_years, dept_id, batch_year } = req.query;
  
  console.log('=== TUTORS LIST REQUEST ===');
  console.log('Raw query params:', { dept_ids, batch_years, dept_id, batch_year });
  
  let query = `
    SELECT DISTINCT
      u.user_id as tutor_id,
      u.full_name as tutor_name,
      u.email as tutor_email,
      COUNT(DISTINCT s.student_id) as total_students,
      GROUP_CONCAT(DISTINCT d.dept_name SEPARATOR ', ') as departments,
      GROUP_CONCAT(DISTINCT s.batch_year ORDER BY s.batch_year SEPARATOR ', ') as batch_years
    FROM users u
    INNER JOIN students s ON u.user_id = s.tutor_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    WHERE u.role = 'Tutor'
  `;
  
  let params = [];
  
  // PRIORITY LOGIC: Use specific filters first, then fall back to main dashboard filters
  
  // Department filter logic
  let deptFilterApplied = false;
  if (dept_id && dept_id.trim() !== '') {
    // Specific department from student list filter
    const deptIdNum = Number(dept_id.trim());
    if (!isNaN(deptIdNum) && deptIdNum > 0) {
      query += ` AND s.dept_id = ?`;
      params.push(deptIdNum);
      deptFilterApplied = true;
      console.log('Using specific dept_id:', deptIdNum);
    }
  } else if (dept_ids && dept_ids.trim() !== '') {
    // Multiple departments from main dashboard
    const deptIdsArray = dept_ids.split(',')
      .map(id => id.trim())
      .map(id => Number(id))
      .filter(id => !isNaN(id) && id > 0);
    
    console.log('Parsed dept_ids:', deptIdsArray);
    
    if (deptIdsArray.length > 0) {
      const placeholders = deptIdsArray.map(() => '?').join(',');
      query += ` AND s.dept_id IN (${placeholders})`;
      params.push(...deptIdsArray);
      deptFilterApplied = true;
    }
  }
  
  // Batch year filter logic
  let batchFilterApplied = false;
  if (batch_year && batch_year.trim() !== '') {
    // Specific batch from student list filter
    const batchYearNum = Number(batch_year.trim());
    if (!isNaN(batchYearNum) && batchYearNum > 0) {
      query += ` AND s.batch_year = ?`;
      params.push(batchYearNum);
      batchFilterApplied = true;
      console.log('Using specific batch_year:', batchYearNum);
    }
  } else if (batch_years && batch_years.trim() !== '') {
    // Multiple years from main dashboard
    const batchYearsArray = batch_years.split(',')
      .map(year => year.trim())
      .map(year => Number(year))
      .filter(year => !isNaN(year) && year > 0);
    
    console.log('Parsed batch_years:', batchYearsArray);
    
    if (batchYearsArray.length > 0) {
      const placeholders = batchYearsArray.map(() => '?').join(',');
      query += ` AND s.batch_year IN (${placeholders})`;
      params.push(...batchYearsArray);
      batchFilterApplied = true;
    }
  }
  
  query += ` 
    GROUP BY u.user_id, u.full_name, u.email 
    HAVING COUNT(DISTINCT s.student_id) > 0 
    ORDER BY u.full_name
  `;
  
  console.log('Final query:', query);
  console.log('Query params:', params);
  console.log('Filters applied:', { deptFilterApplied, batchFilterApplied });
  
  const [tutors] = await pool.execute(query, params);
  
  console.log(`Found ${tutors.length} tutors matching filters`);
  if (tutors.length > 0) {
    console.log('Sample tutor:', tutors[0]);
  }
  
  return successResponse(res, {
    tutors: tutors.map(t => ({
      tutor_id: t.tutor_id,
      tutor_name: t.tutor_name,
      tutor_email: t.tutor_email,
      total_students: t.total_students,
      departments: t.departments,
      batch_years: t.batch_years
    })),
    filters_applied: {
      dept_id: dept_id || null,
      dept_ids: dept_ids || null,
      batch_year: batch_year || null,
      batch_years: batch_years || null
    }
  }, 'Tutors list fetched successfully');
});

// ==================== ADMIN STUDENT DETAILS - FIXED ====================
export const getAdminStudentDetails = catchAsync(async (req, res, next) => {
  const { studentId } = req.params;
  
  console.log('Student details request for:', studentId);

  // 1. Get basic student info with global rank
  const [studentInfo] = await pool.execute(`
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      u.phone_number,
      u.profile_image_url,
      COALESCE(d.dept_name, 'Not Assigned') as dept_name,
      COALESCE(d.dept_code, 'N/A') as dept_code,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score,
      tutor.full_name as tutor_name,
      tutor.email as tutor_email,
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
    WHERE s.student_id = ?
  `, [studentId]);

  if (!studentInfo || studentInfo.length === 0) {
    return next(new AppError('Student not found', 404));
  }

  const student = studentInfo[0];

  // 2. Get activity stats
  const [activityStats] = await pool.execute(`
    SELECT 
      COUNT(DISTINCT pa.practice_id) as total_practice_attempts,
      COUNT(DISTINCT sta.attempt_id) as total_tests,
      CASE 
        WHEN MAX(pa.attempt_at) IS NULL AND MAX(sta.first_attempt_start_time) IS NULL THEN NULL
        WHEN MAX(pa.attempt_at) IS NULL THEN MAX(sta.first_attempt_start_time)
        WHEN MAX(sta.first_attempt_start_time) IS NULL THEN MAX(pa.attempt_at)
        WHEN MAX(pa.attempt_at) > MAX(sta.first_attempt_start_time) THEN MAX(pa.attempt_at)
        ELSE MAX(sta.first_attempt_start_time)
      END as last_activity_date,
      CASE 
        WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 7 DAY) 
          OR MAX(sta.first_attempt_start_time) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 'Active'
        WHEN MAX(pa.attempt_at) >= DATE_SUB(NOW(), INTERVAL 30 DAY) 
          OR MAX(sta.first_attempt_start_time) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'Moderate'
        ELSE 'Inactive'
      END as activity_status
    FROM students s
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id AND sta.status = 'completed'
    WHERE s.student_id = ?
  `, [studentId]);

  const activity = activityStats[0];

  // 3. Get subject analysis (same as dept head)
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

  // Identify strong and weak subjects
  const sortedSubjects = [...subjectAnalysis].sort((a, b) => 
    (b.avg_practice_score || 0) - (a.avg_practice_score || 0)
  );
  const strongSubjects = sortedSubjects.filter(s => s.avg_practice_score >= 70).slice(0, 3);
  const weakSubjects = sortedSubjects.filter(s => s.avg_practice_score < 50).slice(0, 3);

  // 4. Get practice history (last 50 attempts)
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

  // 5. Get test history (attended and not attended)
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

  // 6. Get performance trend (last 30 days)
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

  // Calculate trend direction
  const trendData = performanceTrend.map(d => parseFloat(d.avg_daily_score || 0));
  const trendDirection = calculateTrendDirection(trendData);

  // Generate recommendations
  const recommendations = generateRecommendations(student, subjectAnalysis, practiceHistory, testHistory);

  // Format response
  return successResponse(res, {
    student_info: {
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      phone_number: student.phone_number,
      profile_image_url: student.profile_image_url,
      dept_name: student.dept_name,
      dept_code: student.dept_code,
      batch_year: student.batch_year,
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: parseFloat(student.overall_score).toFixed(2),
      tutor_name: student.tutor_name || 'Not assigned',
      tutor_email: student.tutor_email || '',
      total_practice_attempts: activity?.total_practice_attempts || 0,
      total_tests: activity?.total_tests || 0,
      last_activity_date: activity?.last_activity_date || null,
      activity_status: activity?.activity_status || 'Inactive',
      dept_rank: student.dept_rank || 'N/A'
    },
    subject_analysis: {
      all_subjects: subjectAnalysis.map(s => ({
        subject_id: s.subject_id,
        subject_name: s.subject_name,
        practice_attempts: s.practice_attempts,
        avg_practice_score: parseFloat(s.avg_practice_score || 0).toFixed(2),
        max_percentage: parseFloat(s.max_percentage || 0).toFixed(2),
        best_score: s.best_score_total ? `${s.best_score}/${s.best_score_total}` : 'N/A',
        worst_score: parseFloat(s.worst_score || 0).toFixed(2),
        levels_attempted: s.levels_attempted || 0,
        levels_passed: s.levels_passed || 0,
        passed_attempts: s.passed_attempts || 0
      })),
      strong_subjects: strongSubjects,
      weak_subjects: weakSubjects
    },
    practice_history: {
      attempts: practiceHistory.map(p => ({
        practice_id: p.practice_id,
        attempt_at: p.attempt_at,
        subject_name: p.subject_name,
        topic_name: p.topic_name,
        level_name: p.level_name,
        total_marks: p.total_marks,
        score: parseFloat(p.score).toFixed(1),
        percentage: parseFloat(p.percentage || 0).toFixed(1),
        status: p.status
      })),
      total_attempts: practiceHistory.length
    },
    test_history: {
      tests: testHistory.map(t => ({
        test_id: t.test_id,
        test_name: t.test_name,
        first_attempt_start_time: t.first_attempt_start_time,
        total_score: t.total_score ? parseFloat(t.total_score).toFixed(2) : 'N/A',
        correct_count: t.correct_count || 'N/A',
        wrong_count: t.wrong_count || 'N/A',
        duration_minutes: t.duration_minutes,
        time_taken_minutes: t.time_taken_minutes ? parseFloat(t.time_taken_minutes).toFixed(2) : 'N/A',
        accuracy: t.accuracy ? parseFloat(t.accuracy).toFixed(2) : 'N/A',
        time_utilization_percent: t.time_utilization_percent ? parseFloat(t.time_utilization_percent).toFixed(2) : 'N/A',
        total_participants: t.total_participants || 0,
        global_rank: t.global_rank || 'N/A',
        attendance_status: t.attendance_status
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
      dept_rank: student.dept_rank || 'N/A'
    },
    recommendations: recommendations
  }, 'Student details fetched successfully');
});

// Helper function to calculate trend direction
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

// Helper function to generate recommendations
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

// ==================== EXPORT ADMIN REPORT - COMPLETE ====================
export const exportAdminReport = catchAsync(async (req, res, next) => {
  const { dept_ids, batch_years } = req.query;
  
  console.log('Export request:', { dept_ids, batch_years });

  // Simple query for export
  let query = `
    SELECT 
      s.student_id,
      u.full_name,
      u.email,
      COALESCE(d.dept_name, 'Not Assigned') as dept_name,
      COALESCE(d.dept_code, 'N/A') as dept_code,
      s.batch_year,
      COALESCE(s.practice_score, 0) as practice_score,
      COALESCE(s.test_score, 0) as test_score,
      ROUND((COALESCE(s.practice_score, 0) + COALESCE(s.test_score, 0)) / 2, 2) as overall_score
    FROM users u
    INNER JOIN students s ON u.user_id = s.student_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    WHERE u.role = 'Student'
  `;
  
  let params = [];
  
  if (dept_ids) {
    const deptIds = dept_ids.split(',').map(id => Number(id)).filter(id => !isNaN(id));
    if (deptIds.length > 0) {
      query += ` AND s.dept_id IN (${deptIds.map(() => '?').join(',')})`;
      params.push(...deptIds);
    }
  }
  
  if (batch_years) {
    const batchYears = batch_years.split(',').map(year => Number(year)).filter(year => !isNaN(year));
    if (batchYears.length > 0) {
      query += ` AND s.batch_year IN (${batchYears.map(() => '?').join(',')})`;
      params.push(...batchYears);
    }
  }
  
  query += ` ORDER BY d.dept_name, s.batch_year, u.full_name`;
  
  console.log('Export query:', query);
  console.log('Export params:', params);
  
  const [students] = await pool.execute(query, params);
  console.log(`Exporting ${students.length} students`);

  // Create Excel workbook
  const workbook = new exceljs.Workbook();
  const sheet = workbook.addWorksheet('Students Report');
  
  sheet.columns = [
    { header: 'Student ID', key: 'student_id', width: 15 },
    { header: 'Name', key: 'full_name', width: 25 },
    { header: 'Email', key: 'email', width: 30 },
    { header: 'Department', key: 'dept_name', width: 20 },
    { header: 'Dept Code', key: 'dept_code', width: 10 },
    { header: 'Batch Year', key: 'batch_year', width: 10 },
    { header: 'Practice Score %', key: 'practice_score', width: 15 },
    { header: 'Test Score %', key: 'test_score', width: 15 },
    { header: 'Overall Score %', key: 'overall_score', width: 15 }
  ];

  students.forEach(student => {
    sheet.addRow({
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      dept_name: student.dept_name,
      dept_code: student.dept_code,
      batch_year: student.batch_year,
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: parseFloat(student.overall_score).toFixed(2)
    });
  });

  // Style header
  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE6E6E6' }
  };

  // Add summary row
  if (students.length > 0) {
    const summaryRow = sheet.rowCount + 2;
    sheet.getCell(`A${summaryRow}`).value = 'Summary Statistics';
    sheet.getCell(`A${summaryRow}`).font = { bold: true };
    
    sheet.getCell(`A${summaryRow + 1}`).value = 'Total Students:';
    sheet.getCell(`B${summaryRow + 1}`).value = students.length;
    
    const avgPractice = students.reduce((sum, s) => sum + parseFloat(s.practice_score), 0) / students.length;
    const avgTest = students.reduce((sum, s) => sum + parseFloat(s.test_score), 0) / students.length;
    const avgOverall = students.reduce((sum, s) => sum + parseFloat(s.overall_score), 0) / students.length;
    
    sheet.getCell(`A${summaryRow + 2}`).value = 'Average Practice Score:';
    sheet.getCell(`B${summaryRow + 2}`).value = avgPractice.toFixed(2) + '%';
    
    sheet.getCell(`A${summaryRow + 3}`).value = 'Average Test Score:';
    sheet.getCell(`B${summaryRow + 3}`).value = avgTest.toFixed(2) + '%';
    
    sheet.getCell(`A${summaryRow + 4}`).value = 'Average Overall Score:';
    sheet.getCell(`B${summaryRow + 4}`).value = avgOverall.toFixed(2) + '%';
  }

  // Set response headers
  const filename = `Admin_Students_Report_${new Date().toISOString().split('T')[0]}.xlsx`;
  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);

  // Write to response
  await workbook.xlsx.write(res);
  res.end();
});