import React, { useState, useEffect } from 'react';
import { createSubject } from '../../services/subject';
import { getDepartments } from '../../services/department';
import { CheckCircle, X, BookOpen, Layers, FileQuestion, ArrowRight, AlertTriangle } from 'lucide-react';

const CreateSubjectModal = ({ onClose, onCreate, onNavigateToSubject }) => {
  const [subjectName, setSubjectName] = useState('');
  const [subImageUrl, setSubImageUrl] = useState('');
  const [departments, setDepartments] = useState([]);
  const [selectedDeptIds, setSelectedDeptIds] = useState([]);
  const [loading, setLoading] = useState(false);
  const [loadingDepts, setLoadingDepts] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [createdSubject, setCreatedSubject] = useState(null);

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      setLoadingDepts(true);
      const data = await getDepartments();
      setDepartments(data.departments || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
      setDepartments([]);
    } finally {
      setLoadingDepts(false);
    }
  };

  const toggleDepartment = (deptId) => {
    setSelectedDeptIds(prev => 
      prev.includes(deptId) 
        ? prev.filter(id => id !== deptId)
        : [...prev, deptId]
    );
  };

  const selectAllDepts = () => {
    if (selectedDeptIds.length === departments.length) {
      setSelectedDeptIds([]);
    } else {
      setSelectedDeptIds(departments.map(d => d.dept_id));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (!subjectName.trim()) {
      setError('Subject name is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const result = await createSubject({
        subject_name: subjectName.trim(),
        sub_image_url: subImageUrl.trim() || null,
        dept_ids: selectedDeptIds
      });
      
      const newSubject = result.data;
      console.log('✅ Subject created successfully:', newSubject);
      
      // ✅ FIXED: Create properly structured subject object with guaranteed edit access
      // The backend automatically grants access to the creator, so canEdit is always true
      const structuredSubject = {
        subject_id: newSubject.subject_id,
        subject_name: subjectName.trim(),
        sub_image_url: subImageUrl.trim() || null,
        canEdit: true, // Creator always has edit access
        canRecord: false,
        isLocked: false
      };
      
      setCreatedSubject(structuredSubject);
      setSuccess(true);
      
      // Notify parent component
      if (onCreate) {
        onCreate(structuredSubject);
      }
      
    } catch (err) {
      console.error('❌ Error creating subject:', err);
      setError(err.message || 'Failed to create subject');
    } finally {
      setLoading(false);
    }
  };

  // ✅ FIXED: Enhanced navigation handler with better error handling
  const handleProceedToManage = () => {
    if (!createdSubject) {
      console.error('❌ No subject data available');
      setError('Subject data is missing. Please try again.');
      return;
    }

    console.log('🔀 Attempting navigation to subject:', createdSubject);
    
    if (!onNavigateToSubject) {
      console.warn('⚠️ Navigation handler not provided, closing modal');
      // If no navigation handler, just close and let parent handle refresh
      onClose();
      // Force refresh to show new subject
      if (window.location.pathname.includes('/subjects')) {
        window.location.reload();
      }
      return;
    }

    try {
      console.log('📍 Navigating to subject management...');
      onNavigateToSubject(createdSubject);
      onClose();
    } catch (error) {
      console.error('❌ Navigation error:', error);
      setError('Failed to navigate. Closing modal - please find your subject in the list.');
      // Close after 2 seconds to let user see the error
      setTimeout(() => {
        onClose();
        if (window.location.pathname.includes('/subjects')) {
          window.location.reload();
        }
      }, 2000);
    }
  };

  const handleFinish = () => {
    onClose();
    // Force refresh to show the new subject in the list
    if (window.location.pathname.includes('/subjects')) {
      window.location.reload();
    }
  };

  if (success && createdSubject) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
          <div className="px-6 py-6 border-b border-gray-200 bg-gradient-to-r from-green-50 to-emerald-50">
            <div className="flex items-center space-x-4">
              <div className="flex-shrink-0">
                <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
                  <CheckCircle className="w-10 h-10 text-green-600" />
                </div>
              </div>
              <div className="flex-1">
                <h3 className="text-3xl font-bold text-gray-900 mb-1">Subject Created Successfully! 🎉</h3>
                <p className="text-gray-600 text-lg">"{createdSubject.subject_name}"</p>
              </div>
            </div>
          </div>

          <div className="p-6 space-y-6">
            {selectedDeptIds.length > 0 && (
              <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
                <div className="flex items-start space-x-3">
                  <CheckCircle className="w-5 h-5 text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="font-semibold text-blue-900">
                      Assigned to {selectedDeptIds.length} department{selectedDeptIds.length !== 1 ? 's' : ''}
                    </p>
                    <p className="text-sm text-blue-700 mt-1">
                      Department heads have been automatically granted access
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="bg-gradient-to-br from-indigo-50 to-purple-50 border-2 border-indigo-200 rounded-xl p-6">
              <h4 className="font-bold text-indigo-900 text-lg mb-4 flex items-center space-x-2">
                <BookOpen className="w-5 h-5" />
                <span>Complete Your Subject Setup</span>
              </h4>
              
              <div className="space-y-4">
                <div className="flex items-start space-x-4 bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex-shrink-0 w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    1
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 flex items-center space-x-2 mb-1">
                      <BookOpen className="w-4 h-4 text-indigo-600" />
                      <span>Add Topics</span>
                    </p>
                    <p className="text-sm text-gray-600">
                      Organize your subject into topics (e.g., Arrays, Sorting, Graphs)
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex-shrink-0 w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    2
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 flex items-center space-x-2 mb-1">
                      <Layers className="w-4 h-4 text-indigo-600" />
                      <span>Create Levels</span>
                    </p>
                    <p className="text-sm text-gray-600">
                      Add difficulty levels (Easy: 60%, Medium: 70%, Hard: 80%)
                    </p>
                  </div>
                </div>

                <div className="flex items-start space-x-4 bg-white rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex-shrink-0 w-10 h-10 bg-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg">
                    3
                  </div>
                  <div className="flex-1">
                    <p className="font-semibold text-gray-900 flex items-center space-x-2 mb-1">
                      <FileQuestion className="w-4 h-4 text-indigo-600" />
                      <span>Upload Questions</span>
                    </p>
                    <p className="text-sm text-gray-600">
                      Bulk upload questions via Excel file for each level
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4">
              <div className="flex items-start space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="font-semibold text-yellow-900">Important</p>
                  <p className="text-sm text-yellow-800 mt-1">
                    Students won't be able to practice until you add topics, levels, and questions.
                    Complete the setup now to make this subject available for practice.
                  </p>
                </div>
              </div>
            </div>

            {error && (
              <div className="bg-red-50 border-2 border-red-200 rounded-xl p-4">
                <div className="flex items-start space-x-3">
                  <AlertTriangle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                  <p className="text-sm text-red-800">{error}</p>
                </div>
              </div>
            )}

            <div className="flex flex-col space-y-3 pt-4">
              <button
                onClick={handleProceedToManage}
                disabled={!createdSubject}
                className="w-full px-6 py-4 text-lg font-semibold text-white bg-gradient-to-r from-indigo-600 to-purple-600 hover:from-indigo-700 hover:to-purple-700 rounded-xl transition-all transform hover:scale-[1.02] shadow-lg flex items-center justify-center space-x-3 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <span>Add Topics & Levels Now</span>
                <ArrowRight className="w-5 h-5" />
              </button>
              
              <button
                onClick={handleFinish}
                className="w-full px-6 py-3 text-base font-medium text-gray-700 bg-white border-2 border-gray-300 rounded-xl hover:bg-gray-50 transition-colors"
              >
                I'll Do It Later
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center p-4 z-50 overflow-y-auto">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl my-8">
        <div className="px-6 py-5 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-indigo-50">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Create New Subject</h3>
              <p className="text-sm text-gray-600 mt-1">Configure subject details and department access</p>
            </div>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
              <X className="w-6 h-6" />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-lg flex items-center space-x-2">
              <AlertTriangle className="w-5 h-5 flex-shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label htmlFor="subjectName" className="block text-sm font-semibold text-gray-700 mb-2">
              Subject Name *
            </label>
            <input
              id="subjectName"
              type="text"
              required
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              placeholder="e.g., Data Structures, Physics, Mathematics"
              value={subjectName}
              onChange={(e) => setSubjectName(e.target.value)}
              disabled={loading}
            />
          </div>

          <div>
            <label htmlFor="subImageUrl" className="block text-sm font-semibold text-gray-700 mb-2">
              Subject Image URL (Optional)
            </label>
            <input
              id="subImageUrl"
              type="url"
              className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
              placeholder="https://example.com/image.jpg"
              value={subImageUrl}
              onChange={(e) => setSubImageUrl(e.target.value)}
              disabled={loading}
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-3">
              <label className="block text-sm font-semibold text-gray-700">
                Assign to Departments (Optional)
              </label>
              <button
                type="button"
                onClick={selectAllDepts}
                className="text-xs text-blue-600 hover:text-blue-800 font-medium transition-colors"
                disabled={loadingDepts}
              >
                {selectedDeptIds.length === departments.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            {loadingDepts ? (
              <div className="border-2 border-gray-300 rounded-lg p-6 text-center">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto mb-2"></div>
                <p className="text-sm text-gray-600">Loading departments...</p>
              </div>
            ) : departments.length === 0 ? (
              <div className="border-2 border-gray-300 rounded-lg p-6 text-center">
                <p className="text-sm text-gray-600">No departments found</p>
              </div>
            ) : (
              <div className="border-2 border-gray-300 rounded-lg max-h-64 overflow-y-auto">
                {departments.map((dept) => (
                  <label
                    key={dept.dept_id}
                    className="flex items-center space-x-3 p-4 hover:bg-blue-50 cursor-pointer border-b last:border-b-0 transition-colors"
                  >
                    <input
                      type="checkbox"
                      checked={selectedDeptIds.includes(dept.dept_id)}
                      onChange={() => toggleDepartment(dept.dept_id)}
                      className="w-5 h-5 text-blue-600 focus:ring-blue-500 rounded transition-all"
                      disabled={loading}
                    />
                    <div className="flex-1">
                      <p className="font-semibold text-gray-900">{dept.dept_name}</p>
                      <p className="text-xs text-gray-500">Code: {dept.dept_code}</p>
                    </div>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t-2 border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-3 text-sm font-medium text-gray-700 bg-white border-2 border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-8 py-3 text-sm font-semibold text-white bg-gradient-to-r from-blue-600 to-indigo-600 rounded-lg hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-all transform hover:scale-105 shadow-lg"
            >
              {loading ? 'Creating...' : 'Create Subject'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default CreateSubjectModal;