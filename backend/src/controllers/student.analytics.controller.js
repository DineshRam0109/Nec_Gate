// src/controllers/student.analytics.controller.js - CORRECTED VERSION
import { pool } from '../config/db.js';
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import exceljs from 'exceljs';

// ==================== GET STUDENT ANALYTICS (For Student viewing their own data) ====================
export const getMyAnalytics = catchAsync(async (req, res, next) => {
  const studentId = req.user.userId;

  // 1. Basic student info with GLOBAL RANK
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
        WHEN MAX(GREATEST(pa.attempt_at, sta.first_attempt_start_time)) >= DATE_SUB(NOW(), INTERVAL 7 DAY) THEN 'Active'
        WHEN MAX(GREATEST(pa.attempt_at, sta.first_attempt_start_time)) >= DATE_SUB(NOW(), INTERVAL 30 DAY) THEN 'Moderate'
        ELSE 'Inactive'
      END as activity_status,
      tutor.full_name as tutor_name
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    LEFT JOIN users tutor ON s.tutor_id = tutor.user_id
    LEFT JOIN practice_attempts pa ON s.student_id = pa.student_id
    LEFT JOIN student_test_attempts sta ON s.student_id = sta.student_id 
      AND sta.status = 'completed'
    WHERE s.student_id = ?
    GROUP BY s.student_id, u.full_name, u.email, u.profile_image_url, 
             d.dept_name, s.batch_year, s.practice_score, s.test_score, tutor.full_name
  `, [studentId]);

  if (!studentInfo[0]) {
    return next(new AppError('Student not found', 404));
  }

  const student = studentInfo[0];

  // Get global rank
  const [rankInfo] = await pool.execute(`
    SELECT 
      COUNT(*) + 1 as global_rank,
      (SELECT COUNT(*) FROM students WHERE practice_score > 0 OR test_score > 0) as total_students
    FROM students
    WHERE (COALESCE(practice_score, 0) + COALESCE(test_score, 0)) > 
          (SELECT COALESCE(practice_score, 0) + COALESCE(test_score, 0) 
           FROM students WHERE student_id = ?)
  `, [studentId]);

  // 2. Subject-wise Analysis - ACTUAL INDIVIDUAL SCORES, NOT AVERAGES
  const [subjectAnalysis] = await pool.execute(`
    SELECT 
      sj.subject_id,
      sj.subject_name,
      COUNT(DISTINCT pa.practice_id) as practice_attempts,
      SUM(pa.score) as total_score_earned,
      SUM(l.total_marks) as total_possible_marks,
      COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN pa.practice_id END) as passed_attempts,
      COUNT(DISTINCT l.level_id) as levels_attempted,
      COUNT(DISTINCT CASE WHEN (pa.score / l.total_marks * 100) >= l.threshold_percentage 
            THEN l.level_id END) as levels_passed
    FROM subjects sj
    LEFT JOIN topics t ON sj.subject_id = t.subject_id
    LEFT JOIN levels l ON t.topic_id = l.topic_id
    LEFT JOIN practice_attempts pa ON l.level_id = pa.level_id AND pa.student_id = ?
    WHERE pa.student_id = ? AND pa.score IS NOT NULL
    GROUP BY sj.subject_id, sj.subject_name
    HAVING COUNT(DISTINCT pa.practice_id) > 0
    ORDER BY total_score_earned DESC
  `, [studentId, studentId]);

  // Get best and worst scores separately for each subject
  for (let subject of subjectAnalysis) {
    // Get best score
    const [bestScore] = await pool.execute(`
      SELECT pa.score, l.total_marks
      FROM practice_attempts pa
      JOIN levels l ON pa.level_id = l.level_id
      JOIN topics t ON l.topic_id = t.topic_id
      WHERE t.subject_id = ? AND pa.student_id = ?
      ORDER BY pa.score DESC
      LIMIT 1
    `, [subject.subject_id, studentId]);
    
    // Get worst score
    const [worstScore] = await pool.execute(`
      SELECT pa.score, l.total_marks
      FROM practice_attempts pa
      JOIN levels l ON pa.level_id = l.level_id
      JOIN topics t ON l.topic_id = t.topic_id
      WHERE t.subject_id = ? AND pa.student_id = ?
      ORDER BY pa.score ASC
      LIMIT 1
    `, [subject.subject_id, studentId]);
    
    subject.best_score = bestScore[0]?.score || 0;
    subject.best_score_total_marks = bestScore[0]?.total_marks || 0;
    subject.worst_score = worstScore[0]?.score || 0;
    subject.worst_score_total_marks = worstScore[0]?.total_marks || 0;
  }

  const sortedSubjects = [...subjectAnalysis].sort((a, b) => 
    (b.total_score_earned || 0) - (a.total_score_earned || 0)
  );

  const strongSubjects = sortedSubjects.filter(s => {
    const percentage = (s.total_score_earned / s.total_possible_marks) * 100;
    return percentage > 70;
  }).slice(0, 3);
  
  const weakSubjects = sortedSubjects.filter(s => {
    const percentage = (s.total_score_earned / s.total_possible_marks) * 100;
    return percentage < 50;
  }).slice(0, 3);

  // 3. Practice History - COMPLETE WITH ACTUAL SCORES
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
    LIMIT 100
  `, [studentId]);

  // 4. Test History - COMPLETE WITH ALL DETAILS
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

  // 5. Performance trend - Last 30 days WITH ACTUAL DAILY SCORES
  const [performanceTrend] = await pool.execute(`
    SELECT 
      DATE(pa.attempt_at) as date,
      COUNT(*) as daily_attempts,
      ROUND((SUM(pa.score) / SUM(l.total_marks)) * 100, 2) as daily_score,
      SUM(pa.score) as total_score,
      SUM(l.total_marks) as total_marks
    FROM practice_attempts pa
    JOIN levels l ON pa.level_id = l.level_id
    WHERE pa.student_id = ?
      AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 30 DAY)
    GROUP BY DATE(pa.attempt_at)
    ORDER BY date
  `, [studentId]);

  const trendData = performanceTrend.map(d => parseFloat(d.daily_score || 0));
  const trendDirection = calculateTrendDirection(trendData);

  // 6. Get all individual practice attempts for detailed charting
  const [individualScores] = await pool.execute(`
    SELECT 
      pa.practice_id,
      sj.subject_name,
      ROUND((pa.score / l.total_marks) * 100, 2) as score,
      pa.score as actual_score,
      l.total_marks,
      DATE_FORMAT(pa.attempt_at, '%Y-%m-%d %H:%i') as attempt_time
    FROM practice_attempts pa
    JOIN levels l ON pa.level_id = l.level_id
    JOIN topics t ON l.topic_id = t.topic_id
    JOIN subjects sj ON t.subject_id = sj.subject_id
    WHERE pa.student_id = ?
      AND pa.attempt_at >= DATE_SUB(NOW(), INTERVAL 90 DAY)
    ORDER BY pa.attempt_at DESC
    LIMIT 50
  `, [studentId]);

  const recommendations = generateRecommendations(student, subjectAnalysis, practiceHistory, testHistory);

  // Calculate actual last activity with proper formatting
  const lastActivityDate = student.last_activity_date && new Date(student.last_activity_date) > new Date('1970-01-02')
    ? formatLastActivity(student.last_activity_date)
    : 'No activity yet';

  return successResponse(res, {
    student_info: {
      student_id: student.student_id,
      full_name: student.full_name,
      email: student.email,
      profile_image_url: student.profile_image_url,
      dept_name: student.dept_name,
      batch_year: student.batch_year,
      practice_score: parseFloat(student.practice_score).toFixed(2),
      test_score: parseFloat(student.test_score).toFixed(2),
      overall_score: parseFloat(student.overall_score).toFixed(2),
      tutor_name: student.tutor_name || 'No Tutor Assigned'
    },
    subject_analysis: {
      all_subjects: subjectAnalysis.map(s => ({
        subject_id: s.subject_id,
        subject_name: s.subject_name,
        practice_attempts: s.practice_attempts,
        total_score_earned: s.total_score_earned,
        total_possible_marks: s.total_possible_marks,
        passed_attempts: s.passed_attempts,
        levels_attempted: s.levels_attempted,
        levels_passed: s.levels_passed,
        best_score: s.best_score || 0,
        best_score_total_marks: s.best_score_total_marks || 0,
        worst_score: s.worst_score || 0,
        worst_score_total_marks: s.worst_score_total_marks || 0
      })),
      strong_subjects: strongSubjects.map(s => ({
        subject_id: s.subject_id,
        subject_name: s.subject_name,
        total_score_earned: s.total_score_earned,
        total_possible_marks: s.total_possible_marks
      })),
      weak_subjects: weakSubjects.map(s => ({
        subject_id: s.subject_id,
        subject_name: s.subject_name,
        total_score_earned: s.total_score_earned,
        total_possible_marks: s.total_possible_marks
      }))
    },
    practice_history: {
      attempts: practiceHistory.map(p => ({
        practice_id: p.practice_id,
        subject_name: p.subject_name,
        topic_name: p.topic_name,
        level_name: p.level_name,
        score: parseFloat(p.score).toFixed(2),
        total_marks: p.total_marks,
        percentage: parseFloat(p.percentage || 0).toFixed(2),
        status: p.status,
        attempt_at: p.attempt_at
      })),
      total_attempts: practiceHistory.length,
      total_score: practiceHistory.reduce((sum, p) => sum + parseFloat(p.percentage), 0).toFixed(2),
      individual_scores: individualScores
    },
    test_history: {
      tests: testHistory.map(t => ({
        test_id: t.test_id,
        test_name: t.test_name,
        duration_minutes: t.duration_minutes,
        total_score: t.total_score ? parseFloat(t.total_score).toFixed(2) : 'N/A',
        correct_count: t.correct_count || 'N/A',
        wrong_count: t.wrong_count || 'N/A',
        accuracy: t.accuracy ? parseFloat(t.accuracy).toFixed(2) : 'N/A',
        global_rank: t.global_rank || 'N/A',
        total_participants: t.total_participants,
        attendance_status: t.attendance_status,
        first_attempt_start_time: t.first_attempt_start_time,
        time_remaining_sec: t.time_remaining_sec
      })),
      attended_count: testHistory.filter(t => t.attendance_status === 'attended').length,
      not_attended_count: testHistory.filter(t => t.attendance_status === 'not_attended').length,
      total_score: testHistory.filter(t => t.total_score)
        .reduce((sum, t) => sum + parseFloat(t.total_score), 0).toFixed(2)
    },
    performance_trend: {
      direction: trendDirection,
      daily_data: performanceTrend.map(d => ({
        date: d.date,
        score: parseFloat(d.daily_score || 0).toFixed(2),
        attempts: d.daily_attempts,
        total_score: d.total_score,
        total_marks: d.total_marks
      }))
    },
    quick_stats: {
      overall_score: parseFloat(student.overall_score).toFixed(2),
      activity_status: student.activity_status,
      last_activity: lastActivityDate,
      total_practice_attempts: student.total_practice_attempts,
      total_tests: student.total_tests,
      global_rank: rankInfo[0].global_rank,
      total_students: rankInfo[0].total_students
    },
    recommendations: recommendations
  }, 'Student analytics fetched successfully');
});

// ==================== EXPORT STUDENT REPORT ====================
export const exportMyReport = catchAsync(async (req, res, next) => {
  const studentId = req.user.userId;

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

  // Get subject-wise performance WITH ACTUAL SCORES
  const [subjects] = await pool.execute(`
    SELECT 
      sj.subject_name,
      COUNT(DISTINCT pa.practice_id) as attempts,
      SUM(pa.score) as total_earned,
      SUM(l.total_marks) as total_possible,
      MAX(pa.score) as best_score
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
    { header: 'Subject', key: 'subject', width: 30 },
    { header: 'Attempts', key: 'attempts', width: 15 },
    { header: 'Actual Score', key: 'actual_score', width: 15 },
    { header: 'Best Score', key: 'best_score', width: 15 },
    { header: 'Score Earned', key: 'earned', width: 15 },
    { header: 'Total Possible', key: 'possible', width: 15 }
  ];

  subjects.forEach(sub => {
    subjectSheet.addRow({
      subject: sub.subject_name,
      attempts: sub.attempts,
      actual_score: sub.total_earned,
      best_score: sub.best_score,
      earned: sub.total_earned,
      possible: sub.total_possible
    });
  });

  // Test History Sheet
  const testSheet = workbook.addWorksheet('Test History');
  testSheet.columns = [
    { header: 'Test Name', key: 'test_name', width: 35 },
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
  res.setHeader('Content-Disposition', `attachment; filename="My_Report_${studentId}_${Date.now()}.xlsx"`);

  // Write to response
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

function formatLastActivity(dateString) {
  const date = new Date(dateString);
  const now = new Date();
  const diffMs = now - date;
  const diffMins = Math.floor(diffMs / 60000);
  const diffHours = Math.floor(diffMs / 3600000);
  const diffDays = Math.floor(diffMs / 86400000);

  if (diffMins < 1) return 'Just now';
  if (diffMins < 60) return `${diffMins} minute${diffMins > 1 ? 's' : ''} ago`;
  if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
  if (diffDays < 7) return `${diffDays} day${diffDays > 1 ? 's' : ''} ago`;
  
  return date.toLocaleDateString('en-US', { 
    year: 'numeric', 
    month: 'long', 
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
}

function generateRecommendations(student, subjects, practiceHistory, testHistory) {
  const recommendations = [];
  
  const overallScore = (parseFloat(student.practice_score) + parseFloat(student.test_score)) / 2;
  
  if (overallScore < 60) {
    recommendations.push('Overall performance needs improvement. Focus on consistent daily practice.');
  }
  
  const weakSubjects = subjects.filter(s => {
    const percentage = (s.total_score_earned / s.total_possible_marks) * 100;
    return percentage < 50;
  });
  
  if (weakSubjects.length > 0) {
    recommendations.push(`Focus on improving ${weakSubjects.map(s => s.subject_name).join(', ')} - these subjects need more attention.`);
  }
  
  if (student.total_practice_attempts < 10) {
    recommendations.push('Increase practice frequency. Aim for at least 10 attempts per week to see improvement.');
  }
  
  const notAttendedTests = testHistory.filter(t => t.attendance_status === 'not_attended').length;
  if (notAttendedTests > 0) {
    recommendations.push(`You have missed ${notAttendedTests} test${notAttendedTests > 1 ? 's' : ''}. Try to attend all scheduled tests to track your progress.`);
  }
  
  const practiceScores = practiceHistory.map(p => parseFloat(p.percentage));
  if (practiceScores.length > 5) {
    const scoreVariance = Math.max(...practiceScores) - Math.min(...practiceScores);
    if (scoreVariance > 30) {
      recommendations.push('Work on consistency. Your scores vary significantly between attempts - focus on maintaining steady performance.');
    }
  }
  
  if (recommendations.length === 0) {
    recommendations.push('Excellent work! Keep up the great performance and continue practicing regularly.');
  }
  
  return recommendations;
}