import React, { useState } from 'react';
import { Upload, X, AlertCircle, CheckCircle, FileText, Plus, Trash2 } from 'lucide-react';
import { parseBulkQuestions, createLevelWithQuestions } from '../../services/practice';

const CreateLevelModal = ({ subjectId, topicId, onClose, onCreate }) => {
  const [step, setStep] = useState(1); // 1: Basic Info, 2: Questions Method, 3: Upload/Manual, 4: Review
  const [levelName, setLevelName] = useState('');
  const [thresholdPercentage, setThresholdPercentage] = useState(60);
  const [questionMethod, setQuestionMethod] = useState(null); // 'upload' or 'manual'
  const [file, setFile] = useState(null);
  const [questions, setQuestions] = useState([]);
  const [manualQuestion, setManualQuestion] = useState({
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
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [parseError, setParseError] = useState('');

  const handleFileChange = (e) => {
    const selectedFile = e.target.files[0];
    if (selectedFile) {
      if (!selectedFile.name.match(/\.(xlsx|xls)$/)) {
        setParseError('Please upload an Excel file (.xlsx or .xls)');
        setFile(null);
        return;
      }
      setFile(selectedFile);
      setParseError('');
    }
  };

  const handleParseFile = async () => {
    if (!file) {
      setParseError('Please select a file first');
      return;
    }

    setLoading(true);
    setParseError('');

    try {
      const parsedData = await parseBulkQuestions(subjectId, topicId, file);
      
      if (!parsedData.questions || parsedData.questions.length === 0) {
        throw new Error('No questions found in file');
      }

      setQuestions(parsedData.questions);
      setStep(4); // Go to review
    } catch (error) {
      setParseError(error.message || 'Failed to parse file. Please check the format.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddManualQuestion = () => {
    // Validate manual question
    if (!manualQuestion.question_text.trim()) {
      setError('Question text is required');
      return;
    }
    if (!manualQuestion.correct_answer.trim()) {
      setError('Correct answer is required');
      return;
    }
    if (manualQuestion.question_type !== 'NAT') {
      if (!manualQuestion.option_a || !manualQuestion.option_b || 
          !manualQuestion.option_c || !manualQuestion.option_d) {
        setError('All options are required for MCQ/MSQ');
        return;
      }
    }

    setQuestions([...questions, { ...manualQuestion }]);
    
    // Reset form
    setManualQuestion({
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
    setError('');
  };

  const handleRemoveQuestion = (index) => {
    setQuestions(questions.filter((_, i) => i !== index));
  };

  const handleCreateLevel = async () => {
    if (!levelName.trim()) {
      setError('Level name is required');
      return;
    }

    if (questions.length === 0) {
      setError('At least one question is required');
      return;
    }

    setLoading(true);
    setError('');

    try {
      await createLevelWithQuestions(subjectId, topicId, {
        level_name: levelName.trim(),
        threshold_percentage: thresholdPercentage,
        questions: questions
      });

      alert('Level created successfully!');
      onCreate();
      onClose();
    } catch (error) {
      setError(error.message || 'Failed to create level');
    } finally {
      setLoading(false);
    }
  };

  const totalMarks = questions.reduce((sum, q) => sum + (parseFloat(q.marks) || 0), 0);

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Create New Level</h3>
            <p className="text-sm text-gray-500">Step {Math.min(step, 4)} of 4</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg mb-4 flex items-start">
              <AlertCircle className="w-5 h-5 mr-2 flex-shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Step 1: Basic Info */}
          {step === 1 && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Level Name *
                </label>
                <input
                  type="text"
                  value={levelName}
                  onChange={(e) => setLevelName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="e.g., Easy, Medium, Hard, Level 1"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Pass Threshold (%) *
                </label>
                <input
                  type="number"
                  min="0"
                  max="100"
                  value={thresholdPercentage}
                  onChange={(e) => setThresholdPercentage(parseInt(e.target.value) || 0)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>
          )}

          {/* Step 2: Choose Question Method */}
          {step === 2 && (
            <div className="space-y-6">
              <h4 className="text-lg font-semibold text-gray-900 mb-4">
                How would you like to add questions?
              </h4>
              
              <div className="grid grid-cols-2 gap-4">
                <button
                  onClick={() => { setQuestionMethod('upload'); setStep(3); }}
                  className="p-6 border-2 border-gray-300 rounded-xl hover:border-blue-500 hover:bg-blue-50 transition-all text-center"
                >
                  <Upload className="w-12 h-12 text-blue-600 mx-auto mb-3" />
                  <h5 className="font-semibold text-gray-900 mb-2">Upload Excel File</h5>
                  <p className="text-sm text-gray-600">Bulk upload questions from a spreadsheet</p>
                </button>

                <button
                  onClick={() => { setQuestionMethod('manual'); setStep(3); }}
                  className="p-6 border-2 border-gray-300 rounded-xl hover:border-green-500 hover:bg-green-50 transition-all text-center"
                >
                  <Plus className="w-12 h-12 text-green-600 mx-auto mb-3" />
                  <h5 className="font-semibold text-gray-900 mb-2">Add Manually</h5>
                  <p className="text-sm text-gray-600">Create questions one by one</p>
                </button>
              </div>
            </div>
          )}

          {/* Step 3: Upload or Manual Entry */}
          {step === 3 && questionMethod === 'upload' && (
            <div className="space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Questions (Excel File) *
                </label>
                <div className="border-2 border-dashed border-gray-300 rounded-lg p-8 text-center hover:border-blue-400 transition-colors">
                  <Upload className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <input
                    type="file"
                    accept=".xlsx,.xls"
                    onChange={handleFileChange}
                    className="hidden"
                    id="fileInput"
                  />
                  <label htmlFor="fileInput" className="cursor-pointer">
                    <span className="text-blue-600 hover:text-blue-700 font-medium">
                      Click to upload
                    </span>
                  </label>
                </div>

                {file && (
                  <div className="mt-4 bg-gray-50 border border-gray-200 rounded-lg p-4 flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      <FileText className="w-8 h-8 text-blue-600" />
                      <div>
                        <p className="font-medium text-gray-900">{file.name}</p>
                        <p className="text-xs text-gray-500">{(file.size / 1024).toFixed(2)} KB</p>
                      </div>
                    </div>
                    <button onClick={() => setFile(null)} className="text-red-600">
                      <X className="w-5 h-5" />
                    </button>
                  </div>
                )}

                {parseError && (
                  <div className="mt-4 bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg">
                    {parseError}
                  </div>
                )}
              </div>

              <button
                onClick={handleParseFile}
                disabled={!file || loading}
                className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Parsing...' : 'Parse Questions'}
              </button>
            </div>
          )}

          {step === 3 && questionMethod === 'manual' && (
            <div className="space-y-6">
              <div className="bg-gray-50 rounded-xl p-4 border-2 border-gray-200">
                <h4 className="font-semibold text-gray-900 mb-4">Add Question</h4>
                
                <div className="space-y-4">
                  <select
                    value={manualQuestion.question_type}
                    onChange={(e) => setManualQuestion({...manualQuestion, question_type: e.target.value})}
                    className="w-full px-3 py-2 border rounded-lg"
                  >
                    <option value="MCQ">MCQ</option>
                    <option value="MSQ">MSQ</option>
                    <option value="NAT">NAT</option>
                  </select>

                  <textarea
                    value={manualQuestion.question_text}
                    onChange={(e) => setManualQuestion({...manualQuestion, question_text: e.target.value})}
                    className="w-full px-3 py-2 border rounded-lg"
                    placeholder="Question text"
                    rows="3"
                  />

                  {manualQuestion.question_type !== 'NAT' && (
                    <div className="grid grid-cols-2 gap-3">
                      {['option_a', 'option_b', 'option_c', 'option_d'].map((opt, idx) => (
                        <input
                          key={opt}
                          type="text"
                          value={manualQuestion[opt]}
                          onChange={(e) => setManualQuestion({...manualQuestion, [opt]: e.target.value})}
                          className="px-3 py-2 border rounded-lg"
                          placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                        />
                      ))}
                    </div>
                  )}

                  <div className="grid grid-cols-2 gap-3">
                    <input
                      type="text"
                      value={manualQuestion.correct_answer}
                      onChange={(e) => setManualQuestion({...manualQuestion, correct_answer: e.target.value})}
                      className="px-3 py-2 border rounded-lg"
                      placeholder="Correct answer"
                    />
                    <input
                      type="number"
                      step="0.5"
                      value={manualQuestion.marks}
                      onChange={(e) => setManualQuestion({...manualQuestion, marks: parseFloat(e.target.value)})}
                      className="px-3 py-2 border rounded-lg"
                      placeholder="Marks"
                    />
                  </div>

                  <button
                    onClick={handleAddManualQuestion}
                    className="w-full bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 flex items-center justify-center space-x-2"
                  >
                    <Plus className="w-4 h-4" />
                    <span>Add Question</span>
                  </button>
                </div>
              </div>

              {/* Question List */}
              {questions.length > 0 && (
                <div className="space-y-2">
                  <h4 className="font-semibold text-gray-900">Added Questions ({questions.length})</h4>
                  {questions.map((q, idx) => (
                    <div key={idx} className="bg-white border rounded-lg p-3 flex justify-between items-start">
                      <div className="flex-1">
                        <p className="text-sm font-medium text-gray-900">Q{idx + 1}: {q.question_text}</p>
                        <p className="text-xs text-gray-500 mt-1">{q.question_type} • {q.marks} marks</p>
                      </div>
                      <button onClick={() => handleRemoveQuestion(idx)} className="text-red-600 ml-2">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {questions.length > 0 && (
                <button
                  onClick={() => setStep(4)}
                  className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700"
                >
                  Continue to Review
                </button>
              )}
            </div>
          )}

          {/* Step 4: Review */}
          {step === 4 && (
            <div className="space-y-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <CheckCircle className="w-5 h-5 text-green-600 mb-2" />
                <p className="text-green-900 font-medium">Ready to create level with {questions.length} questions</p>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-blue-600">{questions.length}</p>
                  <p className="text-sm text-blue-800">Questions</p>
                </div>
                <div className="bg-purple-50 border border-purple-200 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-purple-600">{totalMarks}</p>
                  <p className="text-sm text-purple-800">Total Marks</p>
                </div>
                <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
                  <p className="text-2xl font-bold text-green-600">{thresholdPercentage}%</p>
                  <p className="text-sm text-green-800">Pass Threshold</p>
                </div>
              </div>

              <button
                onClick={handleCreateLevel}
                disabled={loading}
                className="w-full bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50 font-semibold"
              >
                {loading ? 'Creating Level...' : 'Create Level'}
              </button>
            </div>
          )}

          {/* Navigation */}
          <div className="flex justify-between mt-8 pt-6 border-t">
            <button
              onClick={() => step > 1 ? setStep(step - 1) : onClose()}
              className="px-4 py-2 border rounded-lg hover:bg-gray-50"
            >
              {step === 1 ? 'Cancel' : 'Back'}
            </button>

            {step === 1 && (
              <button
                onClick={() => setStep(2)}
                disabled={!levelName.trim()}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Next
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default CreateLevelModal;