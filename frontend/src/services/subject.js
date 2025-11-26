// ✅ subject.js - Subject & Topic Management

import { apiService } from './api.js';

// ==================== SUBJECTS ====================

export const getSubjects = async () => {
  const response = await apiService.request('/subjects');
  return response.data;
};

export const createSubject = async (subjectData) => {
  return apiService.request('/subjects', {
    method: 'POST',
    body: JSON.stringify(subjectData),
  });
};

export const updateSubjectName = async (subjectId, subjectName) => {
  return apiService.request(`/subjects/${subjectId}/name`, {
    method: 'PATCH',
    body: JSON.stringify({ subject_name: subjectName }),
  });
};

export const toggleSubjectLock = async (subjectId) => {
  const data = await apiService.request(`/subjects/${subjectId}/toggle-lock`, {
    method: 'PATCH',
  });
  return data.data;
};

export const exportSubjectBackup = async (subjectId) => {
  return apiService.request(`/subjects/${subjectId}/export`, {
    responseType: 'blob'
  });
};

export const deleteSubjectWithBackup = async (subjectId) => {
  const response = await apiService.request(`/subjects/${subjectId}`, {
    method: 'DELETE',
    responseType: 'blob'
  });
  return response;
};

// ==================== SUBJECT MEMBERS ====================

export const getSubjectMembers = async (subjectId) => {
  const data = await apiService.request(`/subjects/${subjectId}/members`);
  return data.data;
};

export const requestSubjectAccess = async (subjectId) => {
  return apiService.request(`/subjects/${subjectId}/request`, {
    method: 'POST',
  });
};

export const acceptSubjectRequest = async (subjectId, userId) => {
  return apiService.request(`/subjects/${subjectId}/accept`, {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
};

export const rejectSubjectRequest = async (subjectId, userId) => {
  return apiService.request(`/subjects/${subjectId}/reject`, {
    method: 'POST',
    body: JSON.stringify({ userId }),
  });
};

export const removeSubjectMember = async (subjectId, userId) => {
  return apiService.request(`/subjects/${subjectId}/members/${userId}`, {
    method: 'DELETE',
  });
};

export const leaveSubject = async (subjectId) => {
  return apiService.request(`/subjects/${subjectId}/leave`, {
    method: 'POST',
  });
};

// ==================== TOPICS ====================

export const getTopicsBySubject = async (subjectId) => {
  const response = await apiService.request(`/subjects/${subjectId}/topics`);
  return response.data;
};

export const createTopic = async (subjectId, topicData) => {
  return apiService.request(`/subjects/${subjectId}/topics`, {
    method: 'POST',
    body: JSON.stringify(topicData),
  });
};

export const updateTopicName = async (subjectId, topicId, topicName) => {
  return apiService.request(`/subjects/${subjectId}/topics/${topicId}/name`, {
    method: 'PATCH',
    body: JSON.stringify({ topic_name: topicName }),
  });
};

export const reorderTopics = async (subjectId, orderedTopicIds) => {
  if (!Array.isArray(orderedTopicIds) || orderedTopicIds.length === 0) {
    throw new Error('ordered_topic_ids array is required');
  }

  const response = await apiService.request(
    `/subjects/${subjectId}/topics/reorder`,
    {
      method: 'PATCH',
      body: JSON.stringify({ ordered_topic_ids: orderedTopicIds }),
    }
  );
  return response.data;
};

export const exportTopicBackup = async (subjectId, topicId) => {
  return apiService.request(`/subjects/${subjectId}/topics/${topicId}/export`, {
    responseType: 'blob'
  });
};

export const deleteTopicWithBackup = async (subjectId, topicId) => {
  const response = await apiService.request(`/subjects/${subjectId}/topics/${topicId}`, {
    method: 'DELETE',
    responseType: 'blob'
  });
  return response;
};