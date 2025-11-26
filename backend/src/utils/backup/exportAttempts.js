// src/utils/backup/exportAttempts.js
import ExcelJS from 'exceljs';
import { pool } from '../../config/db.js';

export const exportAttemptsWorkbook = async (levelIds) => {
  const workbook = new ExcelJS.Workbook();

  if (!levelIds.length) {
    workbook.addWorksheet('No Data').addRow(['No practice attempts found']);
    return workbook;
  }

  const placeholders = levelIds.map(() => '?').join(',');
  const [rows] = await pool.execute(`
    SELECT pa.*, u.full_name, u.email, l.level_name,
           ROUND((pa.score / NULLIF(l.total_marks, 0)) * 100, 2) AS percentage
    FROM practice_attempts pa
    JOIN users u ON pa.student_id = u.user_id
    JOIN levels l ON pa.level_id = l.level_id
    WHERE pa.level_id IN (${placeholders})
    ORDER BY l.level_id, pa.attempt_at DESC
  `, levelIds);

  const grouped = rows.reduce((acc, row) => {
    acc[row.level_id] = acc[row.level_id] || [];
    acc[row.level_id].push(row);
    return acc;
  }, {});

  for (const [levelId, data] of Object.entries(grouped)) {
    const sheet = workbook.addWorksheet(`Level ${levelId} - ${data[0].level_name}`);
    sheet.addRow(['Student ID', 'Name', 'Email', 'Score', 'Total', '%', 'Attempted At']).font = { bold: true };
    data.forEach(r => sheet.addRow([
      r.student_id, r.full_name, r.email, r.score, r.total_marks || '-', r.percentage + '%' || '-', r.attempt_at
    ]));
  }

  return workbook;
};