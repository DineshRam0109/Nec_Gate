import React, { useState } from 'react';
import { X, Plus, Save, AlertCircle } from 'lucide-react';

const ManualQuestionModal = ({ onClose, onSave, editingQuestion = null }) => {
  const [questionData, setQuestionData] = useState(editingQuestion || {
    question_text: '',
    question_type: 'MCQ',
    option_a: '',
    option_b: '',
    option_c: '',
    option_d: '',
    correct_answer: '',
    marks: 1,
    image_url: ''
  });

  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const validateForm = () => {
    const newErrors = {};

    if (!questionData.question_text.trim()) {
      newErrors.question_text = 'Question text is required';
    }

    if (!questionData.correct_answer.trim()) {
      newErrors.correct_answer = 'Correct answer is required';
    }

    if (!questionData.marks || questionData.marks <= 0) {
      newErrors.marks = 'Marks must be greater than 0';
    }

    if (questionData.question_type !== 'NAT') {
      if (!questionData.option_a.trim()) newErrors.option_a = 'Option A is required';
      if (!questionData.option_b.trim()) newErrors.option_b = 'Option B is required';
      if (!questionData.option_c.trim()) newErrors.option_c = 'Option C is required';
      if (!questionData.option_d.trim()) newErrors.option_d = 'Option D is required';
    }

    setErrors(newErrors);
    return Object.keys(newErrors).length === 0;
  };

  const handleSubmit = async () => {
    if (!validateForm()) {
      return;
    }

    setSaving(true);
    try {
      await onSave(questionData);
      onClose();
    } catch (error) {
      alert('Error saving question: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleChange = (field, value) => {
    setQuestionData(prev => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[field];
        return newErrors;
      });
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-3xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
          <h3 className="text-lg font-semibold text-gray-900">
            {editingQuestion ? 'Edit Question' : 'Add New Question'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Form */}
        <div className="p-6 space-y-6">
          {/* Question Type */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Question Type *
            </label>
            <select
              value={questionData.question_type}
              onChange={(e) => handleChange('question_type', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="MCQ">MCQ (Single Correct)</option>
              <option value="MSQ">MSQ (Multiple Correct)</option>
              <option value="NAT">NAT (Numerical Answer)</option>
            </select>
          </div>

          {/* Question Text */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Question Text *
            </label>
            <textarea
              value={questionData.question_text}
              onChange={(e) => handleChange('question_text', e.target.value)}
              className={`w-full px-3 py-2 border ${errors.question_text ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
              rows="4"
              placeholder="Enter your question here..."
            />
            {errors.question_text && (
              <p className="text-red-600 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.question_text}
              </p>
            )}
          </div>

          {/* Image URL (Optional) */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Image URL (Optional)
            </label>
            <input
              type="url"
              value={questionData.image_url}
              onChange={(e) => handleChange('image_url', e.target.value)}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="https://example.com/image.jpg"
            />
          </div>

          {/* Options (for MCQ/MSQ) */}
          {questionData.question_type !== 'NAT' && (
            <div className="space-y-4">
              <h4 className="font-medium text-gray-900">Options *</h4>
              
              {['option_a', 'option_b', 'option_c', 'option_d'].map((option, index) => (
                <div key={option}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Option {String.fromCharCode(65 + index)} *
                  </label>
                  <input
                    type="text"
                    value={questionData[option]}
                    onChange={(e) => handleChange(option, e.target.value)}
                    className={`w-full px-3 py-2 border ${errors[option] ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                    placeholder={`Enter option ${String.fromCharCode(65 + index)}`}
                  />
                  {errors[option] && (
                    <p className="text-red-600 text-sm mt-1 flex items-center">
                      <AlertCircle className="w-4 h-4 mr-1" />
                      {errors[option]}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Correct Answer */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Correct Answer *
            </label>
            {questionData.question_type === 'MCQ' && (
              <select
                value={questionData.correct_answer}
                onChange={(e) => handleChange('correct_answer', e.target.value)}
                className={`w-full px-3 py-2 border ${errors.correct_answer ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
              >
                <option value="">Select correct option</option>
                <option value="A">A</option>
                <option value="B">B</option>
                <option value="C">C</option>
                <option value="D">D</option>
              </select>
            )}
            {questionData.question_type === 'MSQ' && (
              <input
                type="text"
                value={questionData.correct_answer}
                onChange={(e) => handleChange('correct_answer', e.target.value)}
                className={`w-full px-3 py-2 border ${errors.correct_answer ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                placeholder="e.g., A,C or A,B,D (comma-separated)"
              />
            )}
            {questionData.question_type === 'NAT' && (
              <input
                type="number"
                step="any"
                value={questionData.correct_answer}
                onChange={(e) => handleChange('correct_answer', e.target.value)}
                className={`w-full px-3 py-2 border ${errors.correct_answer ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
                placeholder="Enter numerical answer"
              />
            )}
            {errors.correct_answer && (
              <p className="text-red-600 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.correct_answer}
              </p>
            )}
            <p className="text-xs text-gray-500 mt-1">
              {questionData.question_type === 'MCQ' && 'Select one option (A, B, C, or D)'}
              {questionData.question_type === 'MSQ' && 'Enter multiple answers separated by commas (e.g., A,C)'}
              {questionData.question_type === 'NAT' && 'Enter the numerical answer'}
            </p>
          </div>

          {/* Marks */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Marks *
            </label>
            <input
              type="number"
              step="0.5"
              min="0"
              value={questionData.marks}
              onChange={(e) => handleChange('marks', parseFloat(e.target.value))}
              className={`w-full px-3 py-2 border ${errors.marks ? 'border-red-500' : 'border-gray-300'} rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent`}
            />
            {errors.marks && (
              <p className="text-red-600 text-sm mt-1 flex items-center">
                <AlertCircle className="w-4 h-4 mr-1" />
                {errors.marks}
              </p>
            )}
          </div>

          {/* Action Buttons */}
          <div className="flex justify-end space-x-3 pt-6 border-t">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
              disabled={saving}
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={saving}
              className="px-6 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center space-x-2"
            >
              {saving ? (
                <>
                  <svg className="animate-spin h-4 w-4" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  <span>Saving...</span>
                </>
              ) : (
                <>
                  {editingQuestion ? <Save className="w-4 h-4" /> : <Plus className="w-4 h-4" />}
                  <span>{editingQuestion ? 'Update Question' : 'Add Question'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default ManualQuestionModal;