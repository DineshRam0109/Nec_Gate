import React, { useState } from 'react';
import { updateLevelName } from '../../services/practice';

const LevelRenameModal = ({ subject, topic, level, onClose, onRename }) => {
  const [newName, setNewName] = useState(level.level_name);
  const [threshold, setThreshold] = useState(level.threshold_percentage || 60);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!newName.trim()) {
      setError('Level name is required');
      return;
    }
    
    if (newName === level.level_name && threshold === level.threshold_percentage) {
      setError('No changes detected');
      return;
    }

    if (threshold < 0 || threshold > 100) {
      setError('Threshold percentage must be between 0 and 100');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await updateLevelName(subject.subject_id, topic.topic_id, level.level_id, newName, threshold);
      onRename();
      onClose();
    } catch (error) {
      setError(error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Update Level</h3>
        </div>

        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4">
              {error}
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Current Level Name
              </label>
              <p className="text-gray-600 bg-gray-50 p-2 rounded-lg">{level.level_name}</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                New Level Name *
              </label>
              <input
                type="text"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter new level name"
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Threshold Percentage *
              </label>
              <input
                type="number"
                min="0"
                max="100"
                value={threshold}
                onChange={(e) => setThreshold(parseInt(e.target.value))}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Enter threshold percentage"
                required
              />
              <p className="text-xs text-gray-500 mt-1">
                Minimum percentage required to pass this level
              </p>
            </div>
          </div>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading || !newName.trim() || (newName === level.level_name && threshold === level.threshold_percentage)}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
            >
              {loading ? 'Updating...' : 'Update Level'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default LevelRenameModal;