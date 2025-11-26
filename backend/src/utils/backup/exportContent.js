// src/utils/backup/exportContent.js
import ExcelJS from 'exceljs';
import { pool } from '../../config/db.js';

const addHeaderRow = (sheet, headers) => {
  const row = sheet.addRow(headers);
  row.font = { bold: true };
  row.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFE6E6E6' } };
  sheet.columns.forEach(c => c.width = 22);
};

// Keep your 3 functions exactly as you wrote — they are perfect
export const exportSubjectToExcel = async (subjectId) => {
  const workbook = new ExcelJS.Workbook();

  // SHEET 1: Subject Info + Access
  const sheet1 = workbook.addWorksheet('Subject Info');
  const [subject] = await pool.execute(`SELECT * FROM subjects WHERE subject_id = ?`, [subjectId]);
  const [accessIds] = await pool.execute(`
    SELECT u.user_id, u.full_name, u.email 
    FROM subject_access_ids sai
    JOIN users u ON sai.user_id = u.user_id
    WHERE sai.subject_id = ?
  `, [subjectId]);

  sheet1.addRow(['Subject ID', subject[0].subject_id]);
  sheet1.addRow(['Subject Name', subject[0].subject_name]);
  sheet1.addRow(['Locked', subject[0].locked ? 'Yes' : 'No']);
  sheet1.addRow([]);
  sheet1.addRow(['Access Granted To (IDs)']);
  addHeaderRow(sheet1, ['User ID', 'Full Name', 'Email', 'Role']);
  accessIds.forEach(a => sheet1.addRow([a.user_id, a.full_name, a.email]));

  // SHEET 2: Topics List
  const sheet2 = workbook.addWorksheet('Topics');
  addHeaderRow(sheet2, ['Topic ID', 'Topic Name', 'Display Order']);
  const [topics] = await pool.execute(`
    SELECT topic_id, topic_name, display_order 
    FROM topics WHERE subject_id = ? ORDER BY display_order
  `, [subjectId]);
  topics.forEach(t => sheet2.addRow([t.topic_id, t.topic_name, t.display_order || '']));

  // SHEET 3: Full Hierarchy (Your Exact Layout)
  const sheet3 = workbook.addWorksheet('Content');
  addHeaderRow(sheet3, [
    'Topic ID', 'Topic Name', 'Level ID', 'Level Name', 'Display Order', 
    'Threshold %', 'Total Marks', 'Question ID', 'Type', 'Order No', 
    'Question Text', 'A', 'B', 'C', 'D', 'Correct Answer', 'Marks', 'Image URL'
  ]);

  for (const topic of topics) {
    const [levels] = await pool.execute(`
      SELECT level_id, level_name, display_order, threshold_percentage, total_marks
      FROM levels WHERE topic_id = ? ORDER BY display_order
    `, [topic.topic_id]);

    for (const level of levels) {
      // Level Header Row
      sheet3.addRow([
        topic.topic_id,
        topic.topic_name,
        level.level_id,
        level.level_name,
        level.display_order,
        level.threshold_percentage || '',
        level.total_marks || '',
        '', '', '', '', '', '', '', '', '', '', '' // empty question fields
      ]);

      // Empty Spacer Row
      sheet3.addRow([]);

      // Questions for this level
      const [questions] = await pool.execute(`
        SELECT q.* FROM questions q
        JOIN level_questions lq ON q.question_id = lq.question_id
        WHERE lq.level_id = ?
        ORDER BY q.question_practice_order_no
      `, [level.level_id]);

      questions.forEach(q => {
        sheet3.addRow([
          '', '', '', '', '', '', '', // topic/level empty
          q.question_id,
          q.question_type,
          q.question_practice_order_no,
          q.question_text,
          q.option_a || '',
          q.option_b || '',
          q.option_c || '',
          q.option_d || '',
          q.correct_answer || '',
          q.marks,
          q.image_url || ''
        ]);
      });

      // Extra empty row before next level (optional)
      if (questions.length > 0) sheet3.addRow([]);
    }
  }

  return workbook;
};

// ==================================================================
// 2. EXPORT SINGLE TOPIC (Your Exact Format)
// ==================================================================
export const exportTopicToExcel = async (topicId) => {
  const workbook = new ExcelJS.Workbook();

  // SHEET 1: Topic Info
  const sheet1 = workbook.addWorksheet('Topic Info');
  const [topic] = await pool.execute(`
    SELECT t.*, s.subject_name FROM topics t
    JOIN subjects s ON t.subject_id = s.subject_id
    WHERE t.topic_id = ?
  `, [topicId]);

  sheet1.addRow(['Topic ID', topic[0].topic_id]);
  sheet1.addRow(['Topic Name', topic[0].topic_name]);
  sheet1.addRow(['Display Order', topic[0].display_order || '']);
  sheet1.addRow(['Subject', topic[0].subject_name]);
  sheet1.addRow([]);

  // SHEET 2: Levels + Questions
  const sheet2 = workbook.addWorksheet('Content');
  addHeaderRow(sheet2, [
    'Level ID', 'Level Name', 'Display Order', 'Threshold %', 'Total Marks',
    'Question ID', 'Type', 'Order No', 'Question Text', 'A', 'B', 'C', 'D',
    'Correct Answer', 'Marks', 'Image URL'
  ]);

  const [levels] = await pool.execute(`
    SELECT level_id, level_name, display_order, threshold_percentage, total_marks
    FROM levels WHERE topic_id = ? ORDER BY display_order
  `, [topicId]);

  for (const level of levels) {
    sheet2.addRow([
      level.level_id, level.level_name, level.display_order,
      level.threshold_percentage || '', level.total_marks || '',
      '', '', '', '', '', '', '', '', '', '', ''
    ]);
    sheet2.addRow([]); // spacer

    const [questions] = await pool.execute(`
      SELECT q.* FROM questions q
      JOIN level_questions lq ON q.question_id = lq.question_id
      WHERE lq.level_id = ? ORDER BY q.question_practice_order_no
    `, [level.level_id]);

    questions.forEach(q => {
      sheet2.addRow([
        '', '', '', '', '',
        q.question_id, q.question_type, q.question_practice_order_no,
        q.question_text,
        q.option_a || '', q.option_b || '', q.option_c || '', q.option_d || '',
        q.correct_answer || '', q.marks, q.image_url || ''
      ]);
    });
    if (questions.length > 0) sheet2.addRow([]);
  }

  return workbook;
};

// ==================================================================
// 3. EXPORT SINGLE LEVEL (Your Exact Format)
// ==================================================================
export const exportLevelToExcel = async (levelId) => {
  const workbook = new ExcelJS.Workbook();

  // SHEET 1: Level Info
  const sheet1 = workbook.addWorksheet('Level Info');
  const [level] = await pool.execute(`
    SELECT l.*, t.topic_name, s.subject_name 
    FROM levels l
    JOIN topics t ON l.topic_id = t.topic_id
    JOIN subjects s ON t.subject_id = s.subject_id
    WHERE l.level_id = ?
  `, [levelId]);

  sheet1.addRow(['Level ID', level[0].level_id]);
  sheet1.addRow(['Level Name', level[0].level_name]);
  sheet1.addRow(['Display Order', level[0].display_order]);
  sheet1.addRow(['Threshold %', level[0].threshold_percentage || '']);
  sheet1.addRow(['Total Marks', level[0].total_marks || '']);
  sheet1.addRow(['Topic', level[0].topic_name]);
  sheet1.addRow(['Subject', level[0].subject_name]);
  sheet1.addRow([]);

  // SHEET 2: Questions
  const sheet2 = workbook.addWorksheet('Questions');
  addHeaderRow(sheet2, [
    'Question ID', 'Type', 'Order No', 'Question Text',
    'Option A', 'Option B', 'Option C', 'Option D',
    'Correct Answer', 'Marks', 'Image URL'
  ]);

  const [questions] = await pool.execute(`
    SELECT q.* FROM questions q
    JOIN level_questions lq ON q.question_id = lq.question_id
    WHERE lq.level_id = ? ORDER BY q.question_practice_order_no
  `, [levelId]);

  questions.forEach(q => {
    sheet2.addRow([
      q.question_id,
      q.question_type,
      q.question_practice_order_no,
      q.question_text,
      q.option_a || '',
      q.option_b || '',
      q.option_c || '',
      q.option_d || '',
      q.correct_answer || '',
      q.marks,
      q.image_url || ''
    ]);
  });

  return workbook;
};

// Full backup helpers (content + attempts)
export const exportSubjectFull = async (subjectId) => {
  const content = await exportSubjectToExcel(subjectId);
  const [levels] = await pool.execute(`
    SELECT l.level_id FROM levels l
    JOIN topics t ON l.topic_id = t.topic_id
    WHERE t.subject_id = ?
  `, [subjectId]);
  const levelIds = levels.map(l => l.level_id);
  const attempts = await import('./exportAttempts.js').then(m => m.exportAttemptsWorkbook(levelIds));
  return { content, attempts };
};

export const exportTopicFull = async (topicId) => {
  const content = await exportTopicToExcel(topicId);
  const [levels] = await pool.execute('SELECT level_id FROM levels WHERE topic_id = ?', [topicId]);
  const levelIds = levels.map(l => l.level_id);
  const attempts = await import('./exportAttempts.js').then(m => m.exportAttemptsWorkbook(levelIds));
  return { content, attempts };
};

export const exportLevelFull = async (levelId) => {
  const content = await exportLevelToExcel(levelId);
  const attempts = await import('./exportAttempts.js').then(m => m.exportAttemptsWorkbook([levelId]));
  return { content, attempts };
};