// UPDATED practice.controller.js - Enhanced getStudentPracticeHistory

import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import {pool} from '../config/db.js';
import { evaluateAnswers } from '../utils/practiceEvaluator.js';



export const getStudentPracticeHistory = catchAsync(async (req, res, next) => {
  const { studentId, levelId } = req.params;
  const currentUserId = req.user.userId;
  const role = req.user.role;

  console.log('📊 Fetching practice history:', {
    requestedStudentId: studentId,
    levelId,
    currentUserId,
    currentUserRole: role
  });

  // ✅ FIXED: Proper authorization for all roles
  if (role === 'Student') {
    // Students can ONLY view their own history
    if (parseInt(currentUserId) !== parseInt(studentId)) {
      console.error('❌ Authorization failed: Student trying to view another student');
      return next(new AppError('You can only view your own practice history', 403));
    }
  } else if (!['Admin', 'Staff', 'Dept Head'].includes(role)) {
    console.error('❌ Authorization failed: Invalid role');
    return next(new AppError('Unauthorized access', 403));
  }

  console.log('✅ Authorization passed');

  // ✅ FIXED: Query without non-existent columns (removed s.roll_no, s.batch_year)
  const [studentInfo] = await pool.execute(`
    SELECT 
      u.user_id,
      u.full_name,
      u.email,
      u.role,
      s.student_id,
      d.dept_name,
      d.dept_code
    FROM users u
    LEFT JOIN students s ON u.user_id = s.student_id
    LEFT JOIN departments d ON s.dept_id = d.dept_id
    WHERE u.user_id = ?
  `, [studentId]);

  if (!studentInfo || studentInfo.length === 0) {
    console.error('❌ Student not found:', studentId);
    return next(new AppError('Student not found', 404));
  }

  const student = studentInfo[0];
  console.log('✅ Student found:', student.full_name);

  // ✅ Verify level exists and get details
  const [levelInfo] = await pool.execute(`
    SELECT 
      l.level_id,
      l.level_name,
      l.total_marks,
      l.threshold_percentage,
      t.topic_id,
      t.topic_name,
      s.subject_id,
      s.subject_name
    FROM levels l
    INNER JOIN topics t ON l.topic_id = t.topic_id
    INNER JOIN subjects s ON t.subject_id = s.subject_id
    WHERE l.level_id = ?
  `, [levelId]);

  if (!levelInfo || levelInfo.length === 0) {
    console.error('❌ Level not found:', levelId);
    return next(new AppError('Level not found', 404));
  }

  const level = levelInfo[0];
  console.log('✅ Level found:', level.level_name);

  // ✅ Fetch ALL practice attempts for this student and level
  const [attempts] = await pool.execute(`
    SELECT 
      pa.practice_id,
      pa.score,
      pa.attempt_at,
      l.total_marks,
      l.threshold_percentage
    FROM practice_attempts pa
    INNER JOIN levels l ON pa.level_id = l.level_id
    WHERE pa.student_id = ? AND pa.level_id = ?
    ORDER BY pa.attempt_at DESC
  `, [studentId, levelId]);

  console.log(`✅ Found ${attempts.length} practice attempts`);

  // ✅ Calculate statistics with safe defaults
  const totalMarks = parseFloat(level.total_marks) || 100;
  const thresholdPercentage = parseFloat(level.threshold_percentage) || 60;
  
  let bestScore = 0;
  let passedAttempts = 0;
  let failedAttempts = 0;

  if (attempts.length > 0) {
    bestScore = Math.max(...attempts.map(a => parseFloat(a.score) || 0));
    
    passedAttempts = attempts.filter(a => {
      const score = parseFloat(a.score) || 0;
      const marks = parseFloat(a.total_marks) || totalMarks;
      const percentage = (score / marks) * 100;
      return percentage >= thresholdPercentage;
    }).length;
    
    failedAttempts = attempts.length - passedAttempts;
  }

  const bestPercentage = totalMarks > 0 ? (bestScore / totalMarks) * 100 : 0;

  // ✅ FIXED: Simplified student info without non-existent fields
  const response = {
    // Complete student information (without roll_no and batch_year)
    student: {
      student_id: student.user_id,
      full_name: student.full_name || 'Unknown User',
      email: student.email || 'No email',
      role: student.role || 'Student',
      dept_name: student.dept_name || 'N/A',
      dept_code: student.dept_code || 'N/A'
    },
    
    // Level information
    level_id: parseInt(levelId),
    level_name: level.level_name,
    topic_id: level.topic_id,
    topic_name: level.topic_name,
    subject_id: level.subject_id,
    subject_name: level.subject_name,
    
    // Statistics
    total_marks: totalMarks,
    threshold_percentage: thresholdPercentage,
    total_attempts: attempts.length,
    passed_attempts: passedAttempts,
    failed_attempts: failedAttempts,
    best_score: parseFloat(bestScore.toFixed(2)),
    best_percentage: parseFloat(bestPercentage.toFixed(2)),
    
    // Detailed attempts
    attempts: attempts.map(a => {
      const score = parseFloat(a.score) || 0;
      const marks = parseFloat(a.total_marks) || totalMarks;
      const percentage = marks > 0 ? (score / marks) * 100 : 0;
      const passed = percentage >= thresholdPercentage;
      
      return {
        practice_id: a.practice_id,
        score: parseFloat(score.toFixed(2)),
        total_marks: marks,
        percentage: parseFloat(percentage.toFixed(2)),
        passed: passed,
        attempt_at: a.attempt_at
      };
    })
  };

  console.log('✅ Sending response with', response.attempts.length, 'attempts');

  return successResponse(res, response, 'Practice history retrieved successfully');
});

export const submitPracticeAttempt = catchAsync(async (req, res, next) => {
  const { levelId, answers } = req.body;
  const userId = req.user.userId;
  const role = req.user.role;

  if (!levelId) {
    return next(new AppError('levelId is required', 400));
  }
  
  if (!Array.isArray(answers) || answers.length === 0) {
    return next(new AppError('answers must be a non-empty array', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Get level information
    const [levelCheck] = await conn.execute(`
      SELECT 
        l.level_id, 
        l.level_name, 
        l.total_marks, 
        l.threshold_percentage,
        l.topic_id,
        l.display_order
      FROM levels l
      WHERE l.level_id = ?
    `, [levelId]);

    if (!levelCheck[0]) {
      throw new AppError('Level not found', 404);
    }

    const levelData = levelCheck[0];

    // Get questions with correct answers
    const [questions] = await conn.execute(`
      SELECT 
        q.question_id, 
        q.question_type, 
        q.correct_answer, 
        q.marks
      FROM level_questions lq
      JOIN questions q ON lq.question_id = q.question_id
      WHERE lq.level_id = ? AND q.purpose IN ('Practice', 'Both')
      ORDER BY q.question_practice_order_no ASC
    `, [levelId]);

    if (questions.length === 0) {
      throw new AppError('No questions available for practice', 404);
    }

    // Evaluate answers
    const result = evaluateAnswers(questions, answers);
    console.log("P",result);
    let practiceId = null;
    let levelUnlocked = null;
    
    // Save attempts only for Students
    if (role === 'Student') {
      const [bestRow] = await conn.execute(`
          SELECT COALESCE(MAX(score), 0) AS best_score
          FROM practice_attempts
          WHERE student_id = ? AND level_id = ?
        `, [userId, levelId]);

      const [insertResult] = await conn.execute(
        'INSERT INTO practice_attempts (student_id, level_id, score, attempt_at) VALUES (?, ?, ?, NOW())',
        [userId, levelId, result.totalScore]
      );
      practiceId = insertResult.insertId;

      // ✅ Check if this unlocks next level
      const percentage = result.percentage;
      const passed = percentage >= levelData.threshold_percentage;

      if (passed) {
        // Find next level in same topic
        const [nextLevel] = await conn.execute(`
          SELECT 
            l.level_id, 
            l.level_name,
            l.locked,
            l.display_order
          FROM levels l
          WHERE l.topic_id = ? 
            AND l.display_order = ?
          LIMIT 1
        `, [levelData.topic_id, levelData.display_order + 1]);
        
        const bestScore = Number(bestRow[0].best_score);
        const currentScore=Number(result.totalScore);
        console.log("..",bestScore,currentScore);
        if (currentScore > bestScore) {
            const diff = currentScore - bestScore;

            await conn.execute(`
              UPDATE students
              SET practice_score = practice_score + ?
              WHERE student_id = ?
            `, [diff, userId]);

            // Optional: you can also store the best score somewhere else if you want a quick read later
            // await conn.execute(UPDATE students SET best_practice_score = ? WHERE student_id = ?, [currentScore, studentId]);
          }

        if (nextLevel[0]) {
          const nextLevelData = nextLevel[0];
          
          // Only unlock if it's not manually locked by admin
          if (!nextLevelData.locked) {
            levelUnlocked = {
              level_id: nextLevelData.level_id,
              level_name: nextLevelData.level_name,
              display_order: nextLevelData.display_order
            };
          }
        }
      }
    }

    await conn.commit();

    const responseMessage = role === 'Student' 
      ? 'Practice submitted successfully!' 
      : 'Evaluation complete (preview mode)';

    const responseData = {
      practice_id: practiceId,
      level_id: Number(levelId),
      level_name: levelData.level_name,
      score: result.totalScore,
      percentage: result.percentage,
      correct_answers: result.correctCount,
      total_questions: questions.length,
      total_marks: result.totalMarks,
      threshold_percentage: levelData.threshold_percentage,
      threshold_marks: (levelData.threshold_percentage / 100) * result.totalMarks,
      passed: result.totalScore >= ((levelData.threshold_percentage / 100) * result.totalMarks),
      attempt_saved: role === 'Student',
      evaluation: result.evaluation
    };

    if (levelUnlocked) {
      responseData.level_unlocked = levelUnlocked;
    }

    return successResponse(res, responseData, responseMessage);
    
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// Keep existing getLevelQuestions function unchanged
export const getLevelQuestions = catchAsync(async (req, res, next) => {
  const { levelId } = req.params;

  const [questions] = await pool.execute(`
    SELECT 
      q.question_id, 
      q.question_type, 
      q.question_text,
      q.option_a, 
      q.option_b, 
      q.option_c, 
      q.option_d,
      q.marks, 
      q.image_url
    FROM level_questions lq
    JOIN questions q ON lq.question_id = q.question_id
    WHERE lq.level_id = ? AND q.purpose IN ('Practice', 'Both')
    ORDER BY q.question_practice_order_no ASC
  `, [levelId]);

  if (questions.length === 0) {
    return next(new AppError('No practice questions found', 404));
  }

  // ✅ Don't send correct_answer to frontend for practice
  return successResponse(res, {
    level_id: Number(levelId),
    total_questions: questions.length,
    questions: questions.map(q => ({
      question_id: q.question_id,
      question_type: q.question_type,
      question_text: q.question_text,
      options: q.question_type !== 'NAT' 
        ? [q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean)
        : [],
      marks: Number(q.marks),
      image_url: q.image_url || null
      // ✅ IMPORTANT: Don't send correct_answer here
    }))
  });
});