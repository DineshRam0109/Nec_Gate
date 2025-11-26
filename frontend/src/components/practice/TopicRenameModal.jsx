import React, { useState } from 'react';
import { updateTopicName } from '../../services/subject';

const TopicRenameModal = ({ topic, subject, onClose, onRename }) => {
  const [topicName, setTopicName] = useState(topic.topic_name);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!topicName.trim()) {
      setError('Topic name is required');
      return;
    }

    if (topicName.trim() === topic.topic_name) {
      setError('New name must be different than old name');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await updateTopicName(subject.subject_id, topic.topic_id, topicName.trim());
      onRename(); // Refresh the topic list
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to rename topic');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Rename Topic</h3>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="topicName" className="block text-sm font-medium text-gray-700 mb-2">
              Topic Name *
            </label>
            <input
              id="topicName"
              type="text"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter new topic name"
              value={topicName}
              onChange={(e) => setTopicName(e.target.value)}
            />
            <p className="text-xs text-gray-500 mt-1">Current: {topic.topic_name}</p>
          </div>

          <div className="flex justify-end space-x-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Renaming...' : 'Rename Topic'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default TopicRenameModal;