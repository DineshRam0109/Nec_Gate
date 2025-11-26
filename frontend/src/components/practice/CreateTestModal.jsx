import React, { useState } from 'react';
import { createTest, assignTest, uploadTestQuestionsBulk, addQuestionsToTest } from '../../services/test';
import { downloadBlob } from '../../utils/exportUtils';

const CreateTestModal = ({ onTestCreated }) => {
  const [step, setStep] = useState(1);
  const [testData, setTestData] = useState({
    test_name: '',
    duration_minutes: 60,
    start_time: '',
    end_time: ''
  });
  const [assignmentData, setAssignmentData] = useState({
    dept_ids: [],
    batch_years: []
  });
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(false);
  const [createdTestId, setCreatedTestId] = useState(null);

  const handleCreateTest = async () => {
    setLoading(true);
    try {
      const result = await createTest(testData);
      setCreatedTestId(result.data.test_id);
      setStep(2);
    } catch (error) {
      alert('Error creating test: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAssignTest = async () => {
    setLoading(true);
    try {
      await assignTest(createdTestId, assignmentData);
      setStep(3);
    } catch (error) {
      alert('Error assigning test: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkUpload = async (file) => {
    setLoading(true);
    try {
      const data = await uploadTestQuestionsBulk(file);
      setQuestions(data.questions);
    } catch (error) {
      alert('Error uploading questions: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestions = async () => {
    setLoading(true);
    try {
      await addQuestionsToTest(createdTestId, questions);
      onTestCreated();
      alert('Test created successfully!');
    } catch (error) {
      alert('Error adding questions: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Step 1: Basic Test Info */}
      {step === 1 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Create New Test</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Test Name *</label>
              <input
                type="text"
                value={testData.test_name}
                onChange={(e) => setTestData({...testData, test_name: e.target.value})}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Duration (minutes) *</label>
              <input
                type="number"
                value={testData.duration_minutes}
                onChange={(e) => setTestData({...testData, duration_minutes: parseInt(e.target.value)})}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700">Start Time *</label>
                <input
                  type="datetime-local"
                  value={testData.start_time}
                  onChange={(e) => setTestData({...testData, start_time: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700">End Time *</label>
                <input
                  type="datetime-local"
                  value={testData.end_time}
                  onChange={(e) => setTestData({...testData, end_time: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
            <button
              onClick={handleCreateTest}
              disabled={loading || !testData.test_name || !testData.start_time || !testData.end_time}
              className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Creating...' : 'Create Test'}
            </button>
          </div>
        </div>
      )}

      {/* Step 2: Assign Test */}
      {step === 2 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Assign Test</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700">Department IDs (comma-separated)</label>
              <input
                type="text"
                value={assignmentData.dept_ids.join(',')}
                onChange={(e) => setAssignmentData({...assignmentData, dept_ids: e.target.value.split(',').map(id => id.trim())})}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                placeholder="1, 2, 3"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700">Batch Years (comma-separated)</label>
              <input
                type="text"
                value={assignmentData.batch_years.join(',')}
                onChange={(e) => setAssignmentData({...assignmentData, batch_years: e.target.value.split(',').map(year => year.trim())})}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                placeholder="2024, 2025"
              />
            </div>
            <div className="flex space-x-3">
              <button
                onClick={() => setStep(1)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={handleAssignTest}
                disabled={loading}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Assigning...' : 'Assign Test'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Step 3: Add Questions */}
      {step === 3 && (
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-lg font-medium text-gray-900 mb-4">Add Questions</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Bulk Upload Questions (Excel)
              </label>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={(e) => handleBulkUpload(e.target.files[0])}
                className="w-full border border-gray-300 rounded-lg p-2"
              />
            </div>
            
            {questions.length > 0 && (
              <div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Parsed Questions ({questions.length})
                </h4>
                <div className="border rounded-lg p-4 max-h-60 overflow-y-auto">
                  {questions.map((q, index) => (
                    <div key={index} className="border-b py-2 last:border-b-0">
                      <p className="font-medium">{q.question_text}</p>
                      <p className="text-sm text-gray-600">Answer: {q.correct_answer}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="flex space-x-3">
              <button
                onClick={() => setStep(2)}
                className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              >
                Back
              </button>
              <button
                onClick={handleAddQuestions}
                disabled={loading || questions.length === 0}
                className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Adding Questions...' : 'Complete Test Creation'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateTestModal;
