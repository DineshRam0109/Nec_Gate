// ✅ practice.js - Levels, Questions, Practice & History

import { apiService } from './api.js';

// ==================== LEVELS ====================

export const getLevelsByTopic = async (subjectId, topicId) => {
  const response = await apiService.request(`/subjects/${subjectId}/topics/${topicId}/levels`);
  return response.data;
};

export const createLevelWithQuestions = async (subjectId, topicId, levelData) => {
  if (!levelData.level_name?.trim()) {
    throw new Error('Level name is required');
  }

  if (!Array.isArray(levelData.questions) || levelData.questions.length === 0) {
    throw new Error('At least one question is required');
  }

  console.log('🔹 Creating level with questions:', {
    subjectId,
    topicId,
    levelName: levelData.level_name,
    questionsCount: levelData.questions.length
  });

  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels`,
    {
      method: 'POST',
      body: JSON.stringify(levelData),
    }
  );
  
  return response.data;
};

export const reorderLevels = async (subjectId, topicId, orderedLevelIds) => {
  if (!Array.isArray(orderedLevelIds) || orderedLevelIds.length === 0) {
    throw new Error('ordered_level_ids array is required');
  }

  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/reorder`,
    {
      method: 'PATCH',
      body: JSON.stringify({ ordered_level_ids: orderedLevelIds }),
    }
  );
  return response.data;
};

export const updateLevelName = async (subjectId, topicId, levelId, levelName, thresholdPercentage) => {
  if (!levelName?.trim()) {
    throw new Error('Level name is required');
  }

  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/name`,
    {
      method: 'PATCH',
      body: JSON.stringify({ 
        level_name: levelName.trim(),
        threshold_percentage: thresholdPercentage || 60
      }),
    }
  );
  return response.data;
};

export const toggleLevelLock = async (subjectId, topicId, levelId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/toggle-lock`,
    {
      method: 'PATCH',
    }
  );
  return response.data;
};

export const exportLevelBackup = async (subjectId, topicId, levelId) => {
  return apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/export`,
    {
      responseType: 'blob'
    }
  );
};

export const deleteLevelWithBackup = async (subjectId, topicId, levelId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}`,
    {
      method: 'DELETE',
      responseType: 'blob'
    }
  );
  return response;
};

// ==================== QUESTIONS ====================

export const getLevelQuestions = async (subjectId, topicId, levelId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/practice/questions`
  );
  return response.data;
};

export const getLevelQuestionsWithAnswers = async (subjectId, topicId, levelId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/questions-with-answers`
  );
  return response.data;
};

export const updateLevelQuestions = async (subjectId, topicId, levelId, questions) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    throw new Error('Questions array is required');
  }

  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/questions`,
    {
      method: 'PATCH',
      body: JSON.stringify({ questions }),
    }
  );
  return response.data;
};

export const parseBulkQuestions = async (subjectId, topicId, file) => {
  const formData = new FormData();
  formData.append('file', file);

  const response = await fetch(`${apiService.baseURL}/subjects/${subjectId}/topics/${topicId}/levels/parse-bulk`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${localStorage.getItem('token')}`,
    },
    body: formData,
  });

  if (!response.ok) {
    const errorData = await response.json();
    throw new Error(errorData.message || 'Failed to parse file');
  }

  const result = await response.json();
  return result.data;
};

export const addQuestionToLevel = async (subjectId, topicId, levelId, questionData) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/questions`,
    {
      method: 'POST',
      body: JSON.stringify(questionData),
    }
  );
  return response.data;
};

export const deleteQuestionFromLevel = async (subjectId, topicId, levelId, questionId) => {
  return apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/questions/${questionId}`,
    { method: 'DELETE' }
  );
};

// ==================== PRACTICE & HISTORY ====================

export const submitPracticeAttempt = async (subjectId, topicId, levelId, answers) => {
  if (!levelId) {
    throw new Error('levelId is required');
  }
  
  if (!Array.isArray(answers) || answers.length === 0) {
    throw new Error('Cannot submit empty answers');
  }

  const invalidAnswers = answers.filter(a => 
    !a.question_id || 
    a.user_answer === undefined || 
    a.user_answer === null || 
    (typeof a.user_answer === 'string' && a.user_answer.trim() === '')
  );

  if (invalidAnswers.length > 0) {
    throw new Error(
      `${invalidAnswers.length} answer(s) are missing. Please answer all questions before submitting.`
    );
  }

  console.log('🚀 Submitting practice attempt:', {
    subjectId,
    topicId,
    levelId,
    answersCount: answers.length
  });

  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/practice/submit`,
    {
      method: 'POST',
      body: JSON.stringify({ 
        levelId: parseInt(levelId),
        answers: answers.map(a => ({
          question_id: parseInt(a.question_id),
          user_answer: String(a.user_answer).trim()
        }))
      }),
    }
  );
  
  console.log('✅ Practice submitted successfully');
  console.log(response.data);
  return response.data;
};

export const getStudentPracticeHistory = async (subjectId, topicId, levelId, studentId) => {
  console.log('📊 Fetching practice history:', { subjectId, topicId, levelId, studentId });
  
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/practice/history/${studentId}`
  );
  
  console.log('✅ Practice history received:', response.data);
  return response.data;
};

// ==================== PREREQUISITES ====================

export const setLevelPrerequisite = async (subjectId, topicId, levelId, prerequisiteLevelId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/${levelId}/prerequisite`,
    {
      method: 'PATCH',
      body: JSON.stringify({ 
        prerequisite_level_id: prerequisiteLevelId || null 
      }),
    }
  );
  return response.data;
};

export const autoSetupPrerequisites = async (subjectId, topicId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/topics/${topicId}/levels/auto-setup-prerequisites`,
    {
      method: 'POST',
    }
  );
  return response.data;
};

// ==================== ACCESS REQUESTS ====================

export const requestSubjectAccess = async (subjectId) => {
  const response = await apiService.request(
    `/subjects/${subjectId}/request`,
    {
      method: 'POST',
    }
  );
  return response.data;
};