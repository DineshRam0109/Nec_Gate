import React, { useState } from 'react';
import { updateSubjectName } from '../../services/subject';

const SubjectRenameModal = ({ subject, onClose, onRename }) => {
  const [subjectName, setSubjectName] = useState(subject.subject_name);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!subjectName.trim()) {
      setError('Subject name is required');
      return;
    }

    if (subjectName.trim() === subject.subject_name) {
      setError('New name is same as current');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await updateSubjectName(subject.subject_id, subjectName.trim());
      onRename(); // Refresh the subject list
      onClose();
    } catch (err) {
      setError(err.message || 'Failed to rename subject');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-md">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">Rename Subject</h3>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
              {error}
            </div>
          )}

          <div>
            <label htmlFor="subjectName" className="block text-sm font-medium text-gray-700 mb-2">
              Subject Name *
            </label>
            <input
              id="subjectName"
              type="text"
              required
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Enter new subject name"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
            />
            <p className="text-xs text-gray-500 mt-1">Current: {subject.subject_name}</p>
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
              {loading ? 'Renaming...' : 'Rename Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default SubjectRenameModal;