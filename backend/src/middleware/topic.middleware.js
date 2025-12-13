// src/middleware/topic.middleware.js
import { AppError } from '../utils/appError.js';
import {pool} from '../config/db.js';

// Attach topic + validate it belongs to subject
export const attachTopic = async (req, res, next) => {
  const topicId = parseInt(req.params.topicId);
  if (!topicId) return next(new AppError('Topic ID is required', 400));

  const subjectId = req.subjectId; // from attachSubject

  const [rows] = await pool.execute(
    'SELECT topic_id, topic_name, display_order FROM topics WHERE topic_id = ? AND subject_id = ?',
    [topicId, subjectId]
  );

  if (!rows[0]) return next(new AppError('Topic not found or does not belong to this subject', 404));

  req.topic = rows[0];
  req.topicId = rows[0].topic_id;
  next();
};

