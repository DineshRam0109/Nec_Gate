// src/middleware/level.middleware.js
import { AppError } from '../utils/appError.js';
import {pool} from '../config/db.js';

export const attachLevel = async (req, res, next) => {
  const levelId = parseInt(req.params.levelId);
  if (!levelId) return next(new AppError('Level ID is required', 400));

  const topicId = req.topicId; // from attachTopic

  const [rows] = await pool.execute(
    'SELECT level_id, level_name, threshold_percentage, total_marks FROM levels WHERE level_id = ? AND topic_id = ?',
    [levelId, topicId]
  );

  if (!rows[0]) return next(new AppError('Level not found or does not belong to this topic', 404));

  req.level = rows[0];
  req.levelId = rows[0].level_id;
  next();
};