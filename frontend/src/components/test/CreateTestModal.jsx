import React, { useState, useEffect } from 'react';
import { createTest, assignTest, uploadTestQuestionsBulk, addQuestionsToTest } from '../../services/test';
import { getDepartments } from '../../services/department';
import { X, Plus, Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';

const CreateTestModal = ({ onTestCreated, onClose }) => {
  const [step, setStep] = useState(1);
  const [testId, setTestId] = useState(null);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Step 1: Basic Test Info
  const [testInfo, setTestInfo] = useState({
    test_name: '',
    duration_minutes: 60,
    start_time: '',
    end_time: ''
  });

  // Step 2: Assignment
  const [assignment, setAssignment] = useState({
    dept_ids: [],
    batch_years: []
  });

  // Step 3: Questions
  const [questionMethod, setQuestionMethod] = useState('manual');
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState({
    question_type: 'MCQ',
    question_text: '',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_answer: '',
    marks: 2,
    image_url: ''
  });

  useEffect(() => {
    fetchDepartments();
  }, []);

  const fetchDepartments = async () => {
    try {
      const data = await getDepartments();
      setDepartments(data.departments || []);
    } catch (error) {
      console.error('Error fetching departments:', error);
    }
  };

  // Step 1: Create Test
  const handleCreateTest = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await createTest(testInfo);
      setTestId(response.data.test_id);
      setStep(2);
    } catch (error) {
      alert('Error creating test: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 2: Assign Test
  const handleAssignTest = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      await assignTest(testId, assignment);
      setStep(3);
    } catch (error) {
      alert('Error assigning test: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Step 3: Add Questions (Manual)
  const handleAddQuestion = () => {
    if (!currentQuestion.question_text || !currentQuestion.correct_answer) {
      alert('Please fill in question text and correct answer');
      return;
    }

    if (currentQuestion.question_type !== 'NAT') {
      if (!currentQuestion.option_a || !currentQuestion.option_b) {
        alert('Please fill in at least options A and B');
        return;
      }
    }

    setQuestions([...questions, currentQuestion]);
    setCurrentQuestion({
      question_type: 'MCQ',
      question_text: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_answer: '',
      marks: 2,
      image_url: ''
    });
  };

  const handleRemoveQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  // Step 3: Bulk Upload
  const handleBulkUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    setLoading(true);
    try {
      const response = await uploadTestQuestionsBulk(file);
      setQuestions(response.data.questions);
      alert(`${response.data.questions.length} questions uploaded successfully`);
    } catch (error) {
      alert('Error uploading questions: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  // Final: Submit Questions to Test
  const handleSubmitQuestions = async () => {
    if (questions.length === 0) {
      alert('Please add at least one question');
      return;
    }

    setLoading(true);
    try {
      await addQuestionsToTest(testId, questions);
      alert('Test created successfully!');
      if (onTestCreated) onTestCreated();
      if (onClose) onClose();
      resetForm();
    } catch (error) {
      alert('Error adding questions: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setStep(1);
    setTestId(null);
    setTestInfo({
      test_name: '',
      duration_minutes: 60,
      start_time: '',
      end_time: ''
    });
    setAssignment({
      dept_ids: [],
      batch_years: []
    });
    setQuestions([]);
    setCurrentQuestion({
      question_type: 'MCQ',
      question_text: '',
      option_a: '',
      option_b: '',
      option_c: '',
      option_d: '',
      correct_answer: '',
      marks: 2,
      image_url: ''
    });
  };

  const handleDeptToggle = (deptId) => {
    setAssignment(prev => ({
      ...prev,
      dept_ids: prev.dept_ids.includes(deptId)
        ? prev.dept_ids.filter(id => id !== deptId)
        : [...prev.dept_ids, deptId]
    }));
  };

  const handleBatchYearToggle = (year) => {
    setAssignment(prev => ({
      ...prev,
      batch_years: prev.batch_years.includes(year)
        ? prev.batch_years.filter(y => y !== year)
        : [...prev.batch_years, year]
    }));
  };

  const currentYear = new Date().getFullYear();
  const batchYears = [currentYear - 3, currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  return (
    <div className="space-y-6">
      {/* Progress Steps */}
      <div className="flex items-center justify-between mb-8">
        <div className={`flex-1 ${step >= 1 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className="text-center">
            <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${
              step >= 1 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              1
            </div>
            <p className="mt-2 text-sm font-medium">Test Info</p>
          </div>
        </div>
        <div className="flex-1 border-t-2 border-gray-300"></div>
        <div className={`flex-1 ${step >= 2 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className="text-center">
            <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${
              step >= 2 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              2
            </div>
            <p className="mt-2 text-sm font-medium">Assignment</p>
          </div>
        </div>
        <div className="flex-1 border-t-2 border-gray-300"></div>
        <div className={`flex-1 ${step >= 3 ? 'text-blue-600' : 'text-gray-400'}`}>
          <div className="text-center">
            <div className={`w-10 h-10 mx-auto rounded-full flex items-center justify-center ${
              step >= 3 ? 'bg-blue-600 text-white' : 'bg-gray-300 text-gray-600'
            }`}>
              3
            </div>
            <p className="mt-2 text-sm font-medium">Questions</p>
          </div>
        </div>
      </div>

      {/* Step 1: Test Info */}
      {step === 1 && (
        <form onSubmit={handleCreateTest} className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Create Test</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Test Name *
            </label>
            <input
              type="text"
              required
              value={testInfo.test_name}
              onChange={(e) => setTestInfo({...testInfo, test_name: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Enter test name"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Duration (minutes) *
            </label>
            <input
              type="number"
              required
              min="1"
              value={testInfo.duration_minutes}
              onChange={(e) => setTestInfo({...testInfo, duration_minutes: parseInt(e.target.value)})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Start Time *
            </label>
            <input
              type="datetime-local"
              required
              value={testInfo.start_time}
              onChange={(e) => setTestInfo({...testInfo, start_time: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              End Time *
            </label>
            <input
              type="datetime-local"
              required
              value={testInfo.end_time}
              onChange={(e) => setTestInfo({...testInfo, end_time: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
          >
            {loading ? 'Creating...' : 'Next: Assign Test'}
          </button>
        </form>
      )}

      {/* Step 2: Assignment */}
      {step === 2 && (
        <form onSubmit={handleAssignTest} className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Assign Test</h3>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Departments (optional)
            </label>
            <div className="space-y-2 max-h-48 overflow-y-auto border border-gray-200 rounded-lg p-3">
              {departments.map(dept => (
                <label key={dept.dept_id} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={assignment.dept_ids.includes(dept.dept_id)}
                    onChange={() => handleDeptToggle(dept.dept_id)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span>{dept.dept_name} ({dept.dept_code})</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">Leave empty to assign to all departments</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Batch Years (optional)
            </label>
            <div className="space-y-2">
              {batchYears.map(year => (
                <label key={year} className="flex items-center space-x-2">
                  <input
                    type="checkbox"
                    checked={assignment.batch_years.includes(year)}
                    onChange={() => handleBatchYearToggle(year)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <span>{year}</span>
                </label>
              ))}
            </div>
            <p className="text-xs text-gray-500 mt-1">Leave empty to assign to all batches</p>
          </div>

          <div className="flex space-x-3">
            <button
              type="button"
              onClick={() => setStep(1)}
              className="flex-1 bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700"
            >
              Back
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Assigning...' : 'Next: Add Questions'}
            </button>
          </div>
        </form>
      )}

      {/* Step 3: Questions */}
      {step === 3 && (
        <div className="space-y-4">
          <h3 className="text-lg font-semibold text-gray-900">Add Questions</h3>

          <div className="flex space-x-4 mb-4">
            <button
              onClick={() => setQuestionMethod('manual')}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                questionMethod === 'manual'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Plus className="w-4 h-4 inline mr-2" />
              Manual Entry
            </button>
            <button
              onClick={() => setQuestionMethod('bulk')}
              className={`flex-1 px-4 py-2 rounded-lg font-medium transition-colors ${
                questionMethod === 'bulk'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              <Upload className="w-4 h-4 inline mr-2" />
              Bulk Upload
            </button>
          </div>

          {questionMethod === 'manual' && (
            <div className="space-y-4 border border-gray-200 rounded-lg p-4 bg-gray-50">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Question Type
                </label>
                <select
                  value={currentQuestion.question_type}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, question_type: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="MCQ">Multiple Choice (MCQ)</option>
                  <option value="MSQ">Multiple Select (MSQ)</option>
                  <option value="NAT">Numerical Answer (NAT)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Question Text *
                </label>
                <textarea
                  value={currentQuestion.question_text}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, question_text: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows="3"
                  placeholder="Enter your question..."
                />
              </div>

              {currentQuestion.question_type !== 'NAT' && (
                <>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Option A *</label>
                      <input
                        type="text"
                        value={currentQuestion.option_a}
                        onChange={(e) => setCurrentQuestion({...currentQuestion, option_a: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Option B *</label>
                      <input
                        type="text"
                        value={currentQuestion.option_b}
                        onChange={(e) => setCurrentQuestion({...currentQuestion, option_b: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Option C</label>
                      <input
                        type="text"
                        value={currentQuestion.option_c}
                        onChange={(e) => setCurrentQuestion({...currentQuestion, option_c: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Option D</label>
                      <input
                        type="text"
                        value={currentQuestion.option_d}
                        onChange={(e) => setCurrentQuestion({...currentQuestion, option_d: e.target.value})}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      />
                    </div>
                  </div>
                </>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Correct Answer * 
                  {currentQuestion.question_type === 'MSQ' && ' (comma-separated, e.g., A,C)'}
                  {currentQuestion.question_type === 'NAT' && ' (numerical value)'}
                </label>
                <input
                  type={currentQuestion.question_type === 'NAT' ? 'number' : 'text'}
                  step={currentQuestion.question_type === 'NAT' ? 'any' : undefined}
                  value={currentQuestion.correct_answer}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, correct_answer: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder={
                    currentQuestion.question_type === 'MCQ' ? 'A' : 
                    currentQuestion.question_type === 'MSQ' ? 'A,C' : 
                    '42.5'
                  }
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Marks
                </label>
                <input
                  type="number"
                  step="0.5"
                  min="0"
                  value={currentQuestion.marks}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, marks: parseFloat(e.target.value)})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Image URL (optional)</label>
                <input
                  type="url"
                  value={currentQuestion.image_url}
                  onChange={(e) => setCurrentQuestion({...currentQuestion, image_url: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="https://example.com/image.jpg"
                />
              </div>

              <button
                type="button"
                onClick={handleAddQuestion}
                className="w-full bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 font-medium"
              >
                <Plus className="w-4 h-4 inline mr-2" />
                Add Question
              </button>
            </div>
          )}

          {questionMethod === 'bulk' && (
            <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <FileSpreadsheet className="w-5 h-5 inline mr-2" />
                Upload Excel File
              </label>
              <input
                type="file"
                accept=".xlsx,.xls"
                onChange={handleBulkUpload}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 bg-white"
                disabled={loading}
              />
              <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-xs text-blue-800 font-medium mb-2">Excel Format Requirements:</p>
                <ul className="text-xs text-blue-700 space-y-1">
                  <li>• Columns: TYPE, QUESTION, A, B, C, D, CORRECT_ANSWER, MARKS (optional), IMAGE_URL (optional)</li>
                  <li>• TYPE: MCQ, MSQ, or NAT</li>
                  <li>• CORRECT_ANSWER: Single letter (MCQ), comma-separated (MSQ), or number (NAT)</li>
                </ul>
              </div>
            </div>
          )}

          {/* Questions List */}
          {questions.length > 0 && (
            <div className="mt-6">
              <h4 className="font-medium text-gray-900 mb-3">
                Added Questions ({questions.length})
              </h4>
              <div className="space-y-2 max-h-64 overflow-y-auto">
                {questions.map((q, index) => (
                  <div key={index} className="flex justify-between items-start p-3 bg-white border border-gray-200 rounded-lg">
                    <div className="flex-1">
                      <div className="flex items-center space-x-2 mb-1">
                        <span className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-blue-100 text-blue-800">
                          {q.question_type}
                        </span>
                        <span className="text-xs text-gray-500">{q.marks} marks</span>
                      </div>
                      <p className="text-sm text-gray-700 truncate">{q.question_text}</p>
                      <p className="text-xs text-gray-500 mt-1">Answer: {q.correct_answer}</p>
                    </div>
                    <button
                      onClick={() => handleRemoveQuestion(index)}
                      className="text-red-600 hover:text-red-800 ml-2"
                    >
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <div className="flex space-x-3 pt-4">
            <button
              type="button"
              onClick={() => setStep(2)}
              className="flex-1 bg-gray-600 text-white py-2 rounded-lg hover:bg-gray-700"
            >
              Back
            </button>
            <button
              onClick={handleSubmitQuestions}
              disabled={loading || questions.length === 0}
              className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 font-medium"
            >
              {loading ? 'Submitting...' : `Create Test (${questions.length} questions)`}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default CreateTestModal;