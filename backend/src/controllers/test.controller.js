// src/controllers/testController.js - UPDATED VERSION
import { pool } from '../config/db.js';
import { catchAsync } from '../utils/catchAsync.js';
import { AppError } from '../utils/appError.js';
import multer from 'multer';
import xlsx from 'xlsx';
import exceljs from 'exceljs';

const upload = multer({ limits: { fileSize: 10 * 1024 * 1024 } });

// ====================== CREATE TEST ======================
export const createTest = catchAsync(async (req, res, next) => {
  const { test_name, duration_minutes, start_time, end_time } = req.body;
  const creatorId = req.user.userId;

  if (!['Admin', 'Dept Head', 'Staff'].includes(req.user.role)) {
    return next(new AppError('Unauthorized to create test', 403));
  }

  if (!test_name || !duration_minutes || !start_time || !end_time) {
    return next(new AppError('All fields required', 400));
  }

  const startDate = new Date(start_time);
  const endDate = new Date(end_time);
  const durationMs = duration_minutes * 60 * 1000;
  const timeDiff = endDate - startDate;

  if (startDate >= endDate) {
    return next(new AppError('End time must be after start time', 400));
  }

  if (timeDiff < durationMs) {
    return next(new AppError(
      `Test window (${Math.floor(timeDiff / 60000)} min) must be at least equal to test duration (${duration_minutes} min)`,
      400
    ));
  }

  const [result] = await pool.execute(
    `INSERT INTO tests (title, duration_minutes, start_time, end_time, created_by)
     VALUES (?, ?, ?, ?, ?)`,
    [test_name, duration_minutes, start_time, end_time, creatorId]
  );

  res.status(201).json({
    status: 'success',
    data: { test_id: result.insertId, title: test_name }
  });
});

// ====================== ASSIGN TEST ======================
export const assignTest = catchAsync(async (req, res, next) => {
  const { testId } = req.params;
  const { dept_ids = [], batch_years = [] } = req.body;

  if (!['Admin', 'Dept Head', 'Staff'].includes(req.user.role)) {
    return next(new AppError('Unauthorized', 403));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    await conn.execute(`DELETE FROM test_dept_assignment WHERE test_id = ?`, [testId]);
    await conn.execute(`DELETE FROM test_year_assignment WHERE test_id = ?`, [testId]);

    if (dept_ids.length > 0) {
      const values = dept_ids.map(id => [testId, id]);
      await conn.query(`INSERT INTO test_dept_assignment (test_id, dept_id) VALUES ?`, [values]);
    }

    if (batch_years.length > 0) {
      const values = batch_years.map(year => [testId, year]);
      await conn.query(`INSERT INTO test_year_assignment (test_id, academic_year) VALUES ?`, [values]);
    }

    await conn.commit();
    res.status(200).json({ status: 'success', message: 'Test assigned' });
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ====================== BULK UPLOAD ======================
export const uploadTestQuestionsBulk = [
  upload.single('file'),
  catchAsync(async (req, res, next) => {
    if (!req.file) return next(new AppError('No file uploaded', 400));

    const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json(sheet);

    const questions = rows.map(row => ({
      question_type: (row.TYPE || row.question_type || 'MCQ').toUpperCase(),
      question_text: row.QUESTION || row.question_text,
      option_a: row.A || row.option_a || '',
      option_b: row.B || row.option_b || '',
      option_c: row.C || row.option_c || '',
      option_d: row.D || row.option_d || '',
      correct_answer: String(row.CORRECT_ANSWER || row.correct_answer || row.ANSWER || ''),
      marks: parseFloat(row.MARKS || row.marks || 2),
      image_url: row.IMAGE_URL || row.image_url || null
    }));

    res.status(200).json({ status: 'success', data: { questions } });
  })
];

// ====================== ADD QUESTIONS ======================
export const addQuestionsToTest = catchAsync(async (req, res, next) => {
  const { testId } = req.params;
  const { questions = [] } = req.body;
  const userId = req.user.userId;

  if (questions.length === 0) return next(new AppError('No questions', 400));

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    const qValues = [];
    const linkValues = [];

    for (const q of questions) {
      const {
        question_type, question_text, option_a, option_b, option_c, option_d,
        correct_answer, marks = 2, image_url = null
      } = q;

      qValues.push([
        question_type, question_text,
        option_a || '', option_b || '', option_c || '', option_d || '',
        String(correct_answer), parseFloat(marks), image_url, userId, userId
      ]);
    }

    const [result] = await conn.query(
      `INSERT INTO questions 
       (question_type, question_text, option_a, option_b, option_c, option_d,
        correct_answer, marks, image_url, created_by, updated_by)
       VALUES ?`,
      [qValues]
    );

    const firstId = result.insertId;
    for (let i = 0; i < questions.length; i++) {
      linkValues.push([testId, firstId + i]);
    }

    await conn.query(`INSERT INTO test_questions (test_id, question_id) VALUES ?`, [linkValues]);

    await conn.commit();
    
    res.status(201).json({ 
      status: 'success', 
      message: `${questions.length} questions added to test ${testId}` 
    });
    
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ====================== GET MY TESTS (FIXED - NO DUPLICATES) ======================
export const getMyTests = catchAsync(async (req, res, next) => {
  const studentId = req.user.userId;

  // Get student info
  const [student] = await pool.execute(
    `SELECT dept_id, batch_year FROM students WHERE student_id = ?`, 
    [studentId]
  );
  
  if (!student[0]) return next(new AppError('Student not found', 404));

  const { dept_id, batch_year } = student[0];

  // FIXED QUERY - Uses subqueries to avoid duplicates
  const [tests] = await pool.query(`
    SELECT 
      t.test_id,
      t.title,
      t.duration_minutes,
      t.start_time,
      t.end_time,
      sta.total_score as score,
      sta.first_attempt_start_time as submitted_at,
      CASE WHEN sta.attempt_id IS NOT NULL THEN 1 ELSE 0 END as attended
    FROM tests t
    LEFT JOIN student_test_attempts sta 
      ON t.test_id = sta.test_id AND sta.student_id = ?
    WHERE (
      (
        NOT EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id)
        AND NOT EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id)
      )
      OR
      (
        (
          NOT EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id)
          OR EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id AND dept_id = ?)
        )
        AND
        (
          NOT EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id)
          OR EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id AND academic_year = ?)
        )
      )
    )
    ORDER BY t.start_time DESC
  `, [studentId, dept_id, batch_year]);

  const now = new Date();
  const upcoming = [], live = [], past = [];

  // Categorize tests
  tests.forEach(t => {
    const start = new Date(t.start_time);
    const end = new Date(t.end_time);

    if (now < start) {
      upcoming.push(t);
    } else if (now >= start && now <= end) {
      live.push(t);
    } else {
      past.push(t);
    }
  });

  res.status(200).json({ 
    status: 'success', 
    data: { upcoming, live, past } 
  });
});

// ====================== START TEST (FIXED TIMING LOGIC) ======================
export const startTest = catchAsync(async (req, res, next) => {
  const { testId } = req.params;
  const studentId = req.user.userId;

  // Check if already attempted
  const [attempt] = await pool.execute(
    `SELECT attempt_id FROM student_test_attempts WHERE test_id = ? AND student_id = ?`, 
    [testId, studentId]
  );
  
  if (attempt.length > 0) {
    return next(new AppError('You have already attempted this test', 400));
  }

  // Get test details
  const [test] = await pool.execute(
    `SELECT * FROM tests WHERE test_id = ?`, 
    [testId]
  );
  
  if (!test[0]) return next(new AppError('Test not found', 404));
  
  const now = new Date();
  const startTime = new Date(test[0].start_time);
  const endTime = new Date(test[0].end_time);

  // Validate timing - FIXED LOGIC
  if (now < startTime) {
    const minutesUntilStart = Math.ceil((startTime - now) / 60000);
    return next(new AppError(
      `Test has not started yet. It will begin in ${minutesUntilStart} minute(s)`,
      400
    ));
  }

  if (now > endTime) {
    return next(new AppError('Test window has closed', 400));
  }

  // Calculate actual time remaining (minimum of test duration and time until end)
  const timeUntilEnd = Math.floor((endTime - now) / 1000); // seconds
  const testDurationSeconds = test[0].duration_minutes * 60;
  const actualTimeRemaining = Math.min(timeUntilEnd, testDurationSeconds);

  // FIXED: Use correct ENUM value 'in_progress'
  await pool.execute(
    `INSERT INTO student_test_attempts (test_id, student_id, first_attempt_start_time, status, time_remaining_sec) 
     VALUES (?, ?, NOW(), 'in_progress', ?)`, 
    [testId, studentId, actualTimeRemaining]
  );

  // Get questions
  const [questions] = await pool.query(`
    SELECT q.* FROM questions q
    JOIN test_questions tq ON q.question_id = tq.question_id
    WHERE tq.test_id = ?
    ORDER BY tq.question_order, tq.question_id
  `, [testId]);

  res.status(200).json({ 
    status: 'success', 
    data: { 
      test: test[0], 
      questions,
      server_time: now.toISOString(),
      time_remaining: actualTimeRemaining
    } 
  });
});

// ====================== SUBMIT TEST ======================
export const submitTest = catchAsync(async (req, res, next) => {
  const { testId } = req.params;
  const { responses } = req.body;
  const studentId = req.user.userId;

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Check attempt exists
    const [attemptCheck] = await conn.execute(
      `SELECT attempt_id, status FROM student_test_attempts 
       WHERE test_id = ? AND student_id = ?`,
      [testId, studentId]
    );

    if (!attemptCheck[0]) {
      await conn.rollback();
      conn.release();
      return next(new AppError('Test attempt not found. Please start the test first.', 400));
    }

    if (attemptCheck[0].status === 'completed') {
      await conn.rollback();
      conn.release();
      return next(new AppError('Test already submitted', 400));
    }

    const attemptId = attemptCheck[0].attempt_id;

    // Get total questions
    const [totalQ] = await conn.execute(
      `SELECT COUNT(*) as total FROM test_questions WHERE test_id = ?`, 
      [testId]
    );
    
    const totalQuestions = totalQ[0].total;
    if (totalQuestions === 0) {
      await conn.rollback();
      conn.release();
      return next(new AppError('No questions in test', 400));
    }

    let correctCount = 0;
    let wrongCount = 0;
    let totalMarks = 0;
    let scoredMarks = 0;

    // Process each response
    for (const r of responses) {
      const { question_id, selected_options = [], nat_answer } = r;
      
      const [q] = await conn.execute(
        `SELECT * FROM questions WHERE question_id = ?`, 
        [question_id]
      );
      
      if (!q[0]) continue;

      const questionMarks = parseFloat(q[0].marks);
      totalMarks += questionMarks;
      let isCorrect = false;
      let marksAwarded = 0;

      const negativeMark = questionMarks / 3;

      if (q[0].question_type === 'MCQ') {
        const selectedAnswer = selected_options[0]?.trim().toUpperCase();
        const correctAnswer = q[0].correct_answer.trim().toUpperCase();
        isCorrect = selectedAnswer === correctAnswer;

        if (isCorrect) {
          marksAwarded = questionMarks;
          correctCount++;
        } else if (selectedAnswer) {
          marksAwarded = -negativeMark;
          wrongCount++;
        }
      } 
      else if (q[0].question_type === 'MSQ') {
        try {
          const correctAnswers = JSON.parse(q[0].correct_answer);
          const correct = correctAnswers.map(a => a.trim().toUpperCase()).sort();
          const selected = selected_options.map(a => a.trim().toUpperCase()).sort();
          isCorrect = JSON.stringify(selected) === JSON.stringify(correct);
        } catch {
          const correct = q[0].correct_answer.split(',').map(a => a.trim().toUpperCase()).sort();
          const selected = selected_options.map(a => a.trim().toUpperCase()).sort();
          isCorrect = JSON.stringify(selected) === JSON.stringify(correct);
        }

        if (isCorrect) {
          marksAwarded = questionMarks;
          correctCount++;
        } else if (selected_options.length > 0) {
          wrongCount++;
        }
      } 
      else if (q[0].question_type === 'NAT') {
        const studentAnswer = parseFloat(nat_answer);
        const correctAnswer = parseFloat(q[0].correct_answer);
        isCorrect = Math.abs(studentAnswer - correctAnswer) < 0.01;

        if (isCorrect) {
          marksAwarded = questionMarks;
          correctCount++;
        } else if (nat_answer !== null && nat_answer !== '') {
          wrongCount++;
        }
      }

      scoredMarks += marksAwarded;

      // FIXED: Use correct columns for student_test_responses table
      await conn.execute(
        `INSERT INTO student_test_responses 
         (attempt_id, question_id, selected_option_or_answer, is_correct, score)
         VALUES (?, ?, ?, ?, ?)`,
        [
          attemptId,
          question_id, 
          JSON.stringify(selected_options.length > 0 ? selected_options : nat_answer), 
          isCorrect ? 1 : 0,
          marksAwarded
        ]
      );
    }

    // Calculate final score
    const finalScore = totalMarks > 0 ? Math.max(0, (scoredMarks / totalMarks) * 100) : 0;
    const roundedScore = Math.round(finalScore * 100) / 100;

    // Update attempt
    await conn.execute(
      `UPDATE student_test_attempts 
       SET total_score = ?, 
           correct_count = ?,
           wrong_count = ?,
           status = 'completed',
           time_remaining_sec = 0
       WHERE attempt_id = ?`,
      [roundedScore, correctCount, wrongCount, attemptId]
    );

    // Update student cumulative score
    await conn.execute(
      `UPDATE students SET test_score = test_score + ? WHERE student_id = ?`, 
      [roundedScore, studentId]
    );

    await conn.commit();

    res.status(200).json({
      status: 'success',
      data: { 
        score: roundedScore, 
        correct: correctCount,
        wrong: wrongCount,
        total: totalQuestions, 
        percentage: `${roundedScore}%`,
        scored_marks: Math.round(scoredMarks * 100) / 100,
        total_marks: totalMarks
      }
    });
    
  } catch (err) {
    await conn.rollback();
    next(err);
  } finally {
    conn.release();
  }
});

// ====================== SEARCH TESTS (FIXED GROUP BY ERROR) ======================
export const searchTests = catchAsync(async (req, res, next) => {
  const { search_term, dept_id, batch_year } = req.query;

  let query = `
    SELECT DISTINCT 
      t.test_id,
      t.title,
      t.duration_minutes,
      t.start_time,
      t.end_time,
      t.created_at,
      (SELECT dept_name FROM departments WHERE dept_id = (
        SELECT dept_id FROM test_dept_assignment WHERE test_id = t.test_id LIMIT 1
      )) as dept_name,
      (SELECT academic_year FROM test_year_assignment WHERE test_id = t.test_id LIMIT 1) as batch,
      COUNT(DISTINCT sta.student_id) as total_attempts
    FROM tests t
    LEFT JOIN student_test_attempts sta ON t.test_id = sta.test_id
    WHERE 1=1
  `;

  const params = [];

  if (search_term) {
    query += ` AND (t.title LIKE ? OR t.test_id = ?)`;
    params.push(`%${search_term}%`, search_term);
  }

  if (dept_id) {
    query += ` AND EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id AND dept_id = ?)`;
    params.push(dept_id);
  }

  if (batch_year) {
    query += ` AND EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id AND academic_year = ?)`;
    params.push(batch_year);
  }

  query += ` GROUP BY t.test_id, t.title, t.duration_minutes, t.start_time, t.end_time, t.created_at 
             ORDER BY t.created_at DESC LIMIT 50`;

  const [tests] = await pool.query(query, params);

  res.status(200).json({
    status: 'success',
    count: tests.length,
    data: { tests }
  });
});

// ====================== LEADERBOARD ======================
export const getTestLeaderboard = catchAsync(async (req, res, next) => {
  const { testId } = req.params;
  const { type = 'overall', dept_id, batch_year } = req.query;

  let query = `
    SELECT 
      s.student_id, 
      u.full_name, 
      s.batch_year, 
      d.dept_name, 
      sta.total_score as score,
      sta.first_attempt_start_time as submitted_at
    FROM student_test_attempts sta
    JOIN students s ON sta.student_id = s.student_id
    JOIN users u ON s.student_id = u.user_id
    JOIN departments d ON s.dept_id = d.dept_id
    WHERE sta.test_id = ? AND sta.total_score IS NOT NULL AND sta.status = 'completed'
  `;

  const params = [testId];

  if (type === 'department' && dept_id) {
    query += ` AND s.dept_id = ?`;
    params.push(dept_id);
  }

  if (type === 'batch' && batch_year) {
    query += ` AND s.batch_year = ?`;
    params.push(batch_year);
  }

  query += ` ORDER BY sta.total_score DESC, sta.first_attempt_start_time ASC LIMIT 100`;

  const [rows] = await pool.query(query, params);

  const leaderboard = rows.map((row, index) => ({
    rank: index + 1,
    student_id: row.student_id,
    name: row.full_name,
    department: row.dept_name,
    batch_year: row.batch_year,
    score: parseFloat(row.score).toFixed(2),
    submitted_at: row.submitted_at
  }));

  res.status(200).json({
    status: 'success',
    data: { test_id: testId, type, count: leaderboard.length, leaderboard }
  });
});

// ====================== GLOBAL LEADERBOARD ======================
export const getGlobalTestLeaderboard = catchAsync(async (req, res, next) => {
  const { dept_id, batch_year, limit = 100 } = req.query;

  let query = `
    SELECT 
      s.student_id,
      u.full_name,
      d.dept_name,
      s.batch_year,
      s.test_score,
      RANK() OVER (ORDER BY s.test_score DESC, u.full_name ASC) as rank_position
    FROM students s
    JOIN users u ON s.student_id = u.user_id
    JOIN departments d ON s.dept_id = d.dept_id
    WHERE s.test_score > 0
  `;

  const params = [];

  if (dept_id) {
    query += ` AND s.dept_id = ?`;
    params.push(dept_id);
  }
  if (batch_year) {
    query += ` AND s.batch_year = ?`;
    params.push(batch_year);
  }

  query += ` ORDER BY s.test_score DESC, u.full_name ASC LIMIT ?`;
  params.push(parseInt(limit));

  const [rows] = await pool.query(query, params);

  const leaderboard = rows.map(row => ({
    rank: row.rank_position,
    student_id: row.student_id,
    name: row.full_name,
    department: row.dept_name,
    batch_year: row.batch_year,
    total_test_score: parseFloat(row.test_score).toFixed(2)
  }));

  res.status(200).json({
    status: 'success',
    filters: { dept_id, batch_year },
    total_students: leaderboard.length,
    data: { leaderboard }
  });
});

// ====================== EXPORT RESULTS ======================
export const exportTestResults = catchAsync(async (req, res, next) => {
  const { testId } = req.params;

  const [test] = await pool.execute(`SELECT title FROM tests WHERE test_id = ?`, [testId]);
  if (test.length === 0) return next(new AppError('Test not found', 404));

  const [results] = await pool.query(`
    SELECT 
      u.full_name, 
      s.student_id, 
      d.dept_name, 
      s.batch_year,
      sta.total_score as score, 
      sta.correct_count, 
      sta.wrong_count,
      sta.first_attempt_start_time as submitted_at
    FROM student_test_attempts sta
    JOIN students s ON sta.student_id = s.student_id
    JOIN users u ON s.student_id = u.user_id
    JOIN departments d ON s.dept_id = d.dept_id
    WHERE sta.test_id = ? AND sta.status = 'completed'
    ORDER BY sta.total_score DESC
  `, [testId]);

  const workbook = new exceljs.Workbook();
  const sheet = workbook.addWorksheet('Results');

  sheet.columns = [
    { header: 'Rank', key: 'rank', width: 8 },
    { header: 'Name', key: 'name', width: 25 },
    { header: 'Student ID', key: 'student_id', width: 15 },
    { header: 'Department', key: 'dept', width: 12 },
    { header: 'Batch Year', key: 'batch', width: 12 },
    { header: 'Score / 100', key: 'score', width: 15 },
    { header: 'Correct', key: 'correct', width: 10 },
    { header: 'Wrong', key: 'wrong', width: 10 },
    { header: 'Submitted At', key: 'time', width: 20 }
  ];

  results.forEach((row, i) => {
    sheet.addRow({
      rank: i + 1,
      name: row.full_name,
      student_id: row.student_id,
      dept: row.dept_name,
      batch: row.batch_year,
      score: parseFloat(row.score).toFixed(2),
      correct: row.correct_count || 0,
      wrong: row.wrong_count || 0,
      time: new Date(row.submitted_at).toLocaleString('en-IN')
    });
  });

  sheet.getRow(1).font = { bold: true };
  sheet.getRow(1).fill = {
    type: 'pattern',
    pattern: 'solid',
    fgColor: { argb: 'FFE6E6E6' }
  };

  res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
  res.setHeader('Content-Disposition', `attachment; filename="${test[0].title}_Results.xlsx"`);

  await workbook.xlsx.write(res);
  res.end();
});

// ====================== GET ALL TESTS (UPDATED FOR ALL ROLES) ======================
export const getAllTests = catchAsync(async (req, res, next) => {
  const userId = req.user.userId;
  const role = req.user.role;
  const { dept_id, batch_year, status } = req.query;

  let tests = [];

  if (role === 'Student') {
    const [student] = await pool.execute(
      `SELECT dept_id, batch_year FROM students WHERE student_id = ?`, 
      [userId]
    );
    
    if (!student[0]) return next(new AppError('Student not found', 404));

    const { dept_id: studentDept, batch_year: studentBatch } = student[0];

    const [rows] = await pool.query(`
      SELECT 
        t.test_id,
        t.title,
        t.duration_minutes,
        t.start_time,
        t.end_time,
        sta.total_score as score,
        sta.first_attempt_start_time as submitted_at,
        CASE WHEN sta.attempt_id IS NOT NULL THEN 1 ELSE 0 END as attended
      FROM tests t
      LEFT JOIN student_test_attempts sta 
        ON t.test_id = sta.test_id AND sta.student_id = ?
      WHERE (
        (
          NOT EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id)
          AND NOT EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id)
        )
        OR
        (
          (
            NOT EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id)
            OR EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id AND dept_id = ?)
          )
          AND
          (
            NOT EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id)
            OR EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id AND academic_year = ?)
          )
        )
      )
      ORDER BY t.start_time DESC
    `, [userId, studentDept, studentBatch]);

    tests = rows;
  } else {
    // For Admin, Staff, Dept Head - show all tests with filters
    let query = `
      SELECT DISTINCT 
        t.test_id,
        t.title,
        t.duration_minutes,
        t.start_time,
        t.end_time,
        t.created_at,
        (SELECT dept_name FROM departments WHERE dept_id = (
          SELECT dept_id FROM test_dept_assignment WHERE test_id = t.test_id LIMIT 1
        )) as dept_name,
        (SELECT academic_year FROM test_year_assignment WHERE test_id = t.test_id LIMIT 1) as batch_year,
        COUNT(DISTINCT sta.student_id) as total_attempts
      FROM tests t
      LEFT JOIN student_test_attempts sta ON t.test_id = sta.test_id
      WHERE 1=1
    `;
    const params = [];

    if (dept_id) {
      query += ` AND EXISTS (SELECT 1 FROM test_dept_assignment WHERE test_id = t.test_id AND dept_id = ?)`;
      params.push(dept_id);
    }

    if (batch_year) {
      query += ` AND EXISTS (SELECT 1 FROM test_year_assignment WHERE test_id = t.test_id AND academic_year = ?)`;
      params.push(batch_year);
    }

    query += ` GROUP BY t.test_id, t.title, t.duration_minutes, t.start_time, t.end_time, t.created_at 
               ORDER BY t.start_time DESC`;

    const [rows] = await pool.query(query, params);
    tests = rows;
  }

  const now = new Date();
  const upcoming = [], live = [], past = [];

  tests.forEach(t => {
    const start = new Date(t.start_time);
    const end = new Date(t.end_time);

    if (now < start) {
      upcoming.push({ ...t, status: 'upcoming' });
    } else if (now >= start && now <= end) {
      live.push({ ...t, status: 'live' });
    } else {
      past.push({ ...t, status: 'past' });
    }
  });

  let result = { upcoming, live, past };
  if (status) {
    result = { [status]: result[status] || [] };
  }

  res.status(200).json({ 
    status: 'success', 
    data: result 
  });
});