// level.controller.js - COMPREHENSIVE FIX
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import { pool } from '../config/db.js';
import { exportLevelFull } from '../utils/backup/exportContent.js';
import { sendZipBackup } from '../utils/backup/sendZip.js';
import xlsx from 'xlsx';

// ✅ Get all levels for a topic
export const getLevelsByTopic = catchAsync(async (req, res, next) => {
  const topicId = req.topic.topic_id;
  const userId = req.user.userId;
  const role = req.user.role;

  // Get all levels for the topic
  const [levels] = await pool.execute(`
    SELECT 
      l.level_id,
      l.level_name,
      l.total_marks,
      l.threshold_percentage,
      l.display_order,
      l.locked,
      l.prerequisite_level_id,
      COUNT(DISTINCT lq.question_id) as question_count
    FROM levels l
    LEFT JOIN level_questions lq ON l.level_id = lq.level_id
    WHERE l.topic_id = ?
    GROUP BY l.level_id
    ORDER BY l.display_order ASC
  `, [topicId]);

  // For students, check which levels they can access based on completion
  if (role === 'Student') {
    // Get student's completed levels (passed attempts)
    const [completedLevels] = await pool.execute(`
      SELECT DISTINCT
        l.level_id,
        l.threshold_percentage,
        l.total_marks,
        MAX(pa.score) as best_score
      FROM levels l
      INNER JOIN practice_attempts pa ON l.level_id = pa.level_id
      WHERE l.topic_id = ? AND pa.student_id = ?
      GROUP BY l.level_id
      HAVING (MAX(pa.score) / l.total_marks * 100) >= l.threshold_percentage
    `, [topicId, userId]);

    const completedLevelIds = new Set(completedLevels.map(cl => cl.level_id));

    // Determine accessibility for each level
    const levelsWithAccess = levels.map((level, index) => {
      const isLocked = Boolean(level.locked);
      
      // First level is always accessible (unless manually locked by admin)
      if (index === 0) {
        return {
          ...level,
          isAccessible: !isLocked,
          isCompleted: completedLevelIds.has(level.level_id),
          lockReason: isLocked ? 'Locked by administrator' : null
        };
      }

      // For subsequent levels, check prerequisites
      const prerequisiteLevel = levels[index - 1];
      const prerequisiteCompleted = completedLevelIds.has(prerequisiteLevel.level_id);

      let isAccessible = false;
      let lockReason = null;

      if (isLocked) {
        lockReason = 'Locked by administrator';
      } else if (!prerequisiteCompleted) {
        lockReason = `Complete "${prerequisiteLevel.level_name}" first (${prerequisiteLevel.threshold_percentage}% required)`;
      } else {
        isAccessible = true;
      }

      return {
        ...level,
        isAccessible,
        isCompleted: completedLevelIds.has(level.level_id),
        lockReason,
        prerequisiteLevelName: prerequisiteLevel?.level_name
      };
    });

    return successResponse(res, { levels: levelsWithAccess }, 'Levels fetched successfully');
  }

  // For non-students (Admin, Staff, Dept Head), return all levels with basic info
  return successResponse(res, { 
    levels: levels.map(l => ({ 
      ...l, 
      isAccessible: true, 
      isCompleted: false,
      lockReason: null 
    })) 
  }, 'Levels fetched successfully');
});


// ✅ NEW: Get level questions WITH correct answers (for management)
export const getLevelQuestionsWithAnswers = catchAsync(async (req, res, next) => {
  const levelId = req.level.level_id;

  const [questions] = await pool.execute(`
    SELECT 
      q.question_id,
      q.question_type,
      q.question_text,
      q.option_a,
      q.option_b,
      q.option_c,
      q.option_d,
      q.correct_answer,
      q.marks,
      q.image_url,
      q.question_practice_order_no
    FROM level_questions lq
    JOIN questions q ON lq.question_id = q.question_id
    WHERE lq.level_id = ?
    ORDER BY q.question_practice_order_no ASC
  `, [levelId]);

  const formattedQuestions = questions.map(q => ({
    question_id: q.question_id,
    question_type: q.question_type,
    question_text: q.question_text,
    options: q.question_type !== 'NAT' 
      ? [q.option_a, q.option_b, q.option_c, q.option_d].filter(Boolean)
      : [],
    correct_answer: q.correct_answer,
    marks: Number(q.marks),
    image_url: q.image_url || null,
    question_practice_order_no: q.question_practice_order_no
  }));

  return successResponse(res, {
    level_id: Number(levelId),
    total_questions: formattedQuestions.length,
    questions: formattedQuestions
  }, 'Questions with answers fetched successfully');
});

// ✅ Parse bulk questions from Excel (preview only)
export const parseBulkQuestions = catchAsync(async (req, res, next) => {
  if (!req.file) {
    return next(new AppError('Please upload an Excel file', 400));
  }

  const workbook = xlsx.read(req.file.buffer, { type: 'buffer' });
  const sheetName = workbook.SheetNames[0];
  const worksheet = workbook.Sheets[sheetName];
  const rawData = xlsx.utils.sheet_to_json(worksheet);

  if (rawData.length === 0) {
    return next(new AppError('Excel file is empty', 400));
  }

  const questions = [];
  const errors = [];

  rawData.forEach((row, index) => {
    const rowNum = index + 2;
    
    // Validate required fields
    if (!row.question_text?.trim()) {
      errors.push(`Row ${rowNum}: question_text is required`);
      return;
    }
    if (!row.question_type) {
      errors.push(`Row ${rowNum}: question_type is required`);
      return;
    }
    if (!['MCQ', 'MSQ', 'NAT'].includes(row.question_type)) {
      errors.push(`Row ${rowNum}: question_type must be MCQ, MSQ, or NAT`);
      return;
    }
    if (!row.correct_answer) {
      errors.push(`Row ${rowNum}: correct_answer is required`);
      return;
    }
    if (!row.marks || isNaN(row.marks)) {
      errors.push(`Row ${rowNum}: marks must be a number`);
      return;
    }

    // Validate options for MCQ/MSQ
    if (row.question_type !== 'NAT') {
      if (!row.option_a || !row.option_b || !row.option_c || !row.option_d) {
        errors.push(`Row ${rowNum}: All options (A, B, C, D) are required for ${row.question_type}`);
        return;
      }
    }

    questions.push({
      question_text: row.question_text.trim(),
      question_type: row.question_type,
      option_a: row.option_a || null,
      option_b: row.option_b || null,
      option_c: row.option_c || null,
      option_d: row.option_d || null,
      correct_answer: String(row.correct_answer).trim(),
      marks: parseFloat(row.marks),
      image_url: row.image_url || null,
      question_practice_order_no: row.question_practice_order_no || index + 1
    });
  });

  if (errors.length > 0) {
    return next(new AppError(`Validation errors:\n${errors.join('\n')}`, 400));
  }

  return successResponse(res, { questions }, 'Questions parsed successfully');
});

// ✅ Create level with bulk questions
export const createLevelWithQuestions = catchAsync(async (req, res, next) => {
  const { level_name, threshold_percentage = 60, questions } = req.body;
  const topicId = req.topic.topic_id;
  const userId = req.user.userId;

  if (!level_name?.trim()) {
    return next(new AppError('level_name is required', 400));
  }

  if (!Array.isArray(questions) || questions.length === 0) {
    return next(new AppError('At least one question is required', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Get next display_order
    const [orderResult] = await conn.execute(
      'SELECT COALESCE(MAX(display_order), 0) + 1 as next_order FROM levels WHERE topic_id = ?',
      [topicId]
    );
    const displayOrder = orderResult[0].next_order;

    // Calculate total marks
    const totalMarks = questions.reduce((sum, q) => sum + parseFloat(q.marks), 0);

    // Create level
    const [levelResult] = await conn.execute(`
      INSERT INTO levels 
      (topic_id, level_name, total_marks, threshold_percentage, display_order, created_by, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `, [topicId, level_name.trim(), totalMarks, threshold_percentage, displayOrder, userId, userId]);

    const levelId = levelResult.insertId;

    // Set prerequisite to previous level
    if (displayOrder > 1) {
      const [prevLevel] = await conn.execute(
        'SELECT level_id FROM levels WHERE topic_id = ? AND display_order = ?',
        [topicId, displayOrder - 1]
      );
      if (prevLevel[0]) {
        await conn.execute(
          'UPDATE levels SET prerequisite_level_id = ? WHERE level_id = ?',
          [prevLevel[0].level_id, levelId]
        );
      }
    }

    // Insert questions
    for (let i = 0; i < questions.length; i++) {
      const q = questions[i];
      
      const [qResult] = await conn.execute(`
        INSERT INTO questions 
        (question_text, question_type, option_a, option_b, option_c, option_d, 
         correct_answer, marks, image_url, purpose, question_practice_order_no, created_by, updated_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Practice', ?, ?, ?)
      `, [
        q.question_text,
        q.question_type,
        q.option_a,
        q.option_b,
        q.option_c,
        q.option_d,
        q.correct_answer,
        q.marks,
        q.image_url,
        q.question_practice_order_no || i + 1,
        userId,
        userId
      ]);

      const questionId = qResult.insertId;

      await conn.execute(
        'INSERT INTO level_questions (level_id, question_id) VALUES (?, ?)',
        [levelId, questionId]
      );
    }

    await conn.commit();

    return successResponse(res, {
      level_id: levelId,
      level_name: level_name.trim(),
      total_questions: questions.length,
      total_marks: totalMarks
    }, 'Level created successfully', 201);

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// ✅ NEW: Add single question to level
export const addQuestionToLevel = catchAsync(async (req, res, next) => {
  const levelId = req.level.level_id;
  const userId = req.user.userId;
  const {
    question_text,
    question_type,
    option_a,
    option_b,
    option_c,
    option_d,
    correct_answer,
    marks,
    image_url
  } = req.body;

  // Validation
  if (!question_text?.trim()) {
    return next(new AppError('question_text is required', 400));
  }
  if (!['MCQ', 'MSQ', 'NAT'].includes(question_type)) {
    return next(new AppError('question_type must be MCQ, MSQ, or NAT', 400));
  }
  if (!correct_answer) {
    return next(new AppError('correct_answer is required', 400));
  }
  if (!marks || isNaN(marks)) {
    return next(new AppError('marks must be a valid number', 400));
  }

  if (question_type !== 'NAT') {
    if (!option_a || !option_b || !option_c || !option_d) {
      return next(new AppError('All options are required for MCQ/MSQ', 400));
    }
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Get next order number
    const [orderResult] = await conn.execute(
      'SELECT COALESCE(MAX(q.question_practice_order_no), 0) + 1 as next_order FROM level_questions lq JOIN questions q ON lq.question_id = q.question_id WHERE lq.level_id = ?',
      [levelId]
    );
    const orderNo = orderResult[0].next_order;

    // Insert question
    const [qResult] = await conn.execute(`
      INSERT INTO questions 
      (question_text, question_type, option_a, option_b, option_c, option_d, 
       correct_answer, marks, image_url, purpose, question_practice_order_no, created_by, updated_by)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'Practice', ?, ?, ?)
    `, [
      question_text.trim(),
      question_type,
      option_a || null,
      option_b || null,
      option_c || null,
      option_d || null,
      String(correct_answer).trim(),
      parseFloat(marks),
      image_url || null,
      orderNo,
      userId,
      userId
    ]);

    const questionId = qResult.insertId;

    // Link to level
    await conn.execute(
      'INSERT INTO level_questions (level_id, question_id) VALUES (?, ?)',
      [levelId, questionId]
    );

    // Update level total_marks
    await conn.execute(
      'UPDATE levels SET total_marks = total_marks + ?, updated_by = ?, updated_at = NOW() WHERE level_id = ?',
      [parseFloat(marks), userId, levelId]
    );

    await conn.commit();

    return successResponse(res, {
      question_id: questionId,
      message: 'Question added successfully'
    }, 'Question added', 201);

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// ✅ NEW: Delete question from level
export const deleteQuestionFromLevel = catchAsync(async (req, res, next) => {
  const levelId = req.level.level_id;
  const { questionId } = req.params;
  const userId = req.user.userId;

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Check if question exists in this level
    const [linkCheck] = await conn.execute(
      'SELECT 1 FROM level_questions WHERE level_id = ? AND question_id = ?',
      [levelId, questionId]
    );

    if (!linkCheck[0]) {
      return next(new AppError('Question not found in this level', 404));
    }

    // Get question marks
    const [qData] = await conn.execute(
      'SELECT marks FROM questions WHERE question_id = ?',
      [questionId]
    );

    // Delete link
    await conn.execute(
      'DELETE FROM level_questions WHERE level_id = ? AND question_id = ?',
      [levelId, questionId]
    );

    // Delete question
    await conn.execute(
      'DELETE FROM questions WHERE question_id = ?',
      [questionId]
    );

    // Update level total_marks
    await conn.execute(
      'UPDATE levels SET total_marks = total_marks - ?, updated_by = ?, updated_at = NOW() WHERE level_id = ?',
      [parseFloat(qData[0].marks), userId, levelId]
    );

    await conn.commit();

    return successResponse(res, null, 'Question deleted successfully');

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// ✅ Update level questions (existing questions only)
export const updateLevelQuestions = catchAsync(async (req, res, next) => {
  const { questions } = req.body;
  const levelId = req.level.level_id;
  const userId = req.user.userId;

  if (!Array.isArray(questions) || questions.length === 0) {
    return next(new AppError('questions array is required', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    let totalMarks = 0;

    for (const q of questions) {
      if (!q.question_id) {
        throw new AppError('Each question must have question_id', 400);
      }

      await conn.execute(`
        UPDATE questions 
        SET question_text = ?,
            option_a = ?,
            option_b = ?,
            option_c = ?,
            option_d = ?,
            correct_answer = ?,
            marks = ?,
            image_url = ?,
            updated_by = ?,
            updated_at = NOW()
        WHERE question_id = ?
      `, [
        q.question_text,
        q.option_a || null,
        q.option_b || null,
        q.option_c || null,
        q.option_d || null,
        q.correct_answer,
        q.marks,
        q.image_url || null,
        userId,
        q.question_id
      ]);

      totalMarks += parseFloat(q.marks);
    }

    await conn.execute(
      'UPDATE levels SET total_marks = ?, updated_by = ?, updated_at = NOW() WHERE level_id = ?',
      [totalMarks, userId, levelId]
    );

    await conn.commit();

    return successResponse(res, {
      updated_count: questions.length,
      total_marks: totalMarks
    }, 'Questions updated successfully');

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// ✅ Update level name and threshold
export const updateLevelName = catchAsync(async (req, res, next) => {
  const { level_name, threshold_percentage } = req.body;
  const levelId = req.level.level_id;
  const userId = req.user.userId;

  if (!level_name?.trim()) {
    return next(new AppError('level_name is required', 400));
  }

  await pool.execute(
    'UPDATE levels SET level_name = ?, threshold_percentage = ?, updated_by = ?, updated_at = NOW() WHERE level_id = ?',
    [level_name.trim(), threshold_percentage || 60, userId, levelId]
  );

  return successResponse(res, {
    level_id: levelId,
    level_name: level_name.trim(),
    threshold_percentage: threshold_percentage || 60
  }, 'Level updated successfully');
});

// ✅ Toggle level lock
export const toggleLevelLock = catchAsync(async (req, res, next) => {
  const levelId = req.level.level_id;
  const userId = req.user.userId;

  const [rows] = await pool.execute(
    'SELECT locked FROM levels WHERE level_id = ? FOR UPDATE',
    [levelId]
  );

  const newLocked = rows[0].locked === 1 ? 0 : 1;

  await pool.execute(
    'UPDATE levels SET locked = ?, updated_by = ?, updated_at = NOW() WHERE level_id = ?',
    [newLocked, userId, levelId]
  );

  return successResponse(res, {
    level_id: levelId,
    isLocked: Boolean(newLocked)
  }, newLocked ? 'Level locked' : 'Level unlocked');
});

// ✅ Reorder levels
export const reorderLevels = catchAsync(async (req, res, next) => {
  const { ordered_level_ids } = req.body;
  const topicId = req.topic.topic_id;
  const userId = req.user.userId;

  if (!Array.isArray(ordered_level_ids) || ordered_level_ids.length === 0) {
    return next(new AppError('ordered_level_ids array is required', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    for (let i = 0; i < ordered_level_ids.length; i++) {
      await conn.execute(
        'UPDATE levels SET display_order = ?, updated_by = ?, updated_at = NOW() WHERE level_id = ? AND topic_id = ?',
        [i + 1, userId, ordered_level_ids[i], topicId]
      );
    }

    await conn.commit();

    return successResponse(res, { reordered_count: ordered_level_ids.length }, 'Levels reordered successfully');

  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
});

// ✅ Export level backup
export const exportLevelBackup = catchAsync(async (req, res, next) => {
  const backup = await exportLevelFull(req.level.level_id);
  await sendZipBackup(res, backup, `LEVEL_${req.level.level_id}_${req.level.level_name.replace(/\s+/g, '_')}`);
});

// ✅ Delete level with backup
export const deleteLevelWithBackup = catchAsync(async (req, res, next) => {
  const backup = await exportLevelFull(req.level.level_id);
  await sendZipBackup(res, backup, `DELETED_LEVEL_${req.level.level_id}`);

  res.on('finish', async () => {
    await pool.execute('DELETE FROM levels WHERE level_id = ?', [req.level.level_id]);
    console.log(`Level ${req.level.level_id} deleted`);
  });
});