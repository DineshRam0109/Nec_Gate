// topic.controller.js - FIXED reorder method
import { catchAsync } from '../utils/catchAsync.js';
import { successResponse } from '../utils/responseFormatter.js';
import { AppError } from '../utils/appError.js';
import { pool } from '../config/db.js';
import { exportTopicFull } from '../utils/backup/exportContent.js';
import { sendZipBackup } from '../utils/backup/sendZip.js';

export const getTopicsBySubject = catchAsync(async (req, res, next) => {
  const subjectId = req.subject.subject_id;

  const [topics] = await pool.execute(`
    SELECT 
      t.topic_id,
      t.topic_name,
      t.display_order,
      COUNT(DISTINCT l.level_id) as level_count
    FROM topics t
    LEFT JOIN levels l ON t.topic_id = l.topic_id
    WHERE t.subject_id = ?
    GROUP BY t.topic_id
    ORDER BY t.display_order ASC
  `, [subjectId]);

  return successResponse(res, { topics }, 'Topics fetched successfully');
});

export const createTopic = catchAsync(async (req, res, next) => {
  const { topic_name } = req.body;
  const subjectId = req.subject.subject_id;
  const userId = req.user.userId;

  if (!topic_name?.trim()) {
    return next(new AppError('topic_name is required', 400));
  }

  // Get next display order
  const [orderResult] = await pool.execute(
    'SELECT COALESCE(MAX(display_order), 0) + 1 as next_order FROM topics WHERE subject_id = ?',
    [subjectId]
  );
  const displayOrder = orderResult[0].next_order;

  const [result] = await pool.execute(
    'INSERT INTO topics (subject_id, topic_name, display_order, created_by, updated_by) VALUES (?, ?, ?, ?, ?)',
    [subjectId, topic_name.trim(), displayOrder, userId, userId]
  );

  return successResponse(res, {
    topic_id: result.insertId,
    topic_name: topic_name.trim(),
    display_order: displayOrder
  }, 'Topic created successfully', 201);
});

export const updateTopicName = catchAsync(async (req, res, next) => {
  const { topic_name } = req.body;
  const topicId = req.topic.topic_id;
  const userId = req.user.userId;

  if (!topic_name?.trim()) {
    return next(new AppError('topic_name is required', 400));
  }

  await pool.execute(
    'UPDATE topics SET topic_name = ?, updated_by = ?, updated_at = NOW() WHERE topic_id = ?',
    [topic_name.trim(), userId, topicId]
  );

  return successResponse(res, {
    topic_id: topicId,
    topic_name: topic_name.trim()
  }, 'Topic updated successfully');
});

// âœ… FIXED: Reorder topics with proper error handling
export const reorderTopics = catchAsync(async (req, res, next) => {
  const { ordered_topic_ids } = req.body;
  const subjectId = req.subject.subject_id;
  const userId = req.user.userId;

  // Validate input
  if (!Array.isArray(ordered_topic_ids)) {
    return next(new AppError('ordered_topic_ids must be an array', 400));
  }

  if (ordered_topic_ids.length === 0) {
    return next(new AppError('ordered_topic_ids cannot be empty', 400));
  }

  // Validate all topic IDs exist in this subject
  const placeholders = ordered_topic_ids.map(() => '?').join(',');
  const [existingTopics] = await pool.execute(
    `SELECT topic_id FROM topics WHERE subject_id = ? AND topic_id IN (${placeholders})`,
    [subjectId, ...ordered_topic_ids]
  );

  if (existingTopics.length !== ordered_topic_ids.length) {
    return next(new AppError('Some topic IDs are invalid or do not belong to this subject', 400));
  }

  const conn = await pool.getConnection();
  await conn.beginTransaction();

  try {
    // Update display order for each topic
    for (let i = 0; i < ordered_topic_ids.length; i++) {
      await conn.execute(
        'UPDATE topics SET display_order = ?, updated_by = ?, updated_at = NOW() WHERE topic_id = ? AND subject_id = ?',
        [i + 1, userId, ordered_topic_ids[i], subjectId]
      );
    }

    await conn.commit();

    return successResponse(res, {
      reordered_count: ordered_topic_ids.length
    }, 'Topics reordered successfully');

  } catch (err) {
    await conn.rollback();
    console.error('Reorder error:', err);
    throw new AppError('Failed to reorder topics: ' + err.message, 500);
  } finally {
    conn.release();
  }
});

export const exportTopicBackup = catchAsync(async (req, res, next) => {
  const backup = await exportTopicFull(req.topic.topic_id);
  await sendZipBackup(res, backup, `TOPIC_${req.topic.topic_id}_${req.topic.topic_name.replace(/\s+/g, '_')}`);
});

export const deleteTopicWithBackup = catchAsync(async (req, res, next) => {
  const backup = await exportTopicFull(req.topic.topic_id);
  await sendZipBackup(res, backup, `DELETED_TOPIC_${req.topic.topic_id}`);

  res.on('finish', async () => {
    await pool.execute('DELETE FROM topics WHERE topic_id = ?', [req.topic.topic_id]);
    console.log(`Topic ${req.topic.topic_id} deleted`);
  });
});