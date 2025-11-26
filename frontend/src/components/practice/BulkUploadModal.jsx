import React, { useState } from 'react';
import { parseBulkQuestions, createLevelWithQuestions } from '../../services/practice';

const BulkUploadModal = ({ subject, topic, onClose, onSuccess }) => {
  const [file, setFile] = useState(null);
  const [levelName, setLevelName] = useState('');
  const [thresholdPercentage, setThresholdPercentage] = useState(60);
  const [parsedQuestions, setParsedQuestions] = useState(null);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState(1); // 1: Upload, 2: Review, 3: Create

  const handleFileUpload = async (e) => {
    const selectedFile = e.target.files[0];
    if (!selectedFile) return;

    setLoading(true);
    try {
      const data = await parseBulkQuestions(selectedFile);
      setParsedQuestions(data);
      setFile(selectedFile);
      setStep(2);
    } catch (error) {
      alert('Error parsing file: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateLevel = async () => {
    if (!levelName.trim()) {
      alert('Please enter a level name');
      return;
    }

    setLoading(true);
    try {
      await createLevelWithQuestions(subject.subject_id, topic.topic_id, {
        level_name: levelName,
        threshold_percentage: thresholdPercentage,
        questions: parsedQuestions.questions
      });
      onSuccess();
      onClose();
    } catch (error) {
      alert('Error creating level: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Bulk Upload Questions - {topic.topic_name}
          </h3>
        </div>

        <div className="p-6">
          {step === 1 && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Excel File
                </label>
                <input
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileUpload}
                  className="w-full border border-gray-300 rounded-lg p-2"
                  disabled={loading}
                />
                <p className="text-sm text-gray-500 mt-1">
                  Supported formats: .xlsx, .xls
                </p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <h4 className="font-medium text-yellow-800 mb-2">Excel Format Requirements:</h4>
                <ul className="text-sm text-yellow-700 list-disc list-inside space-y-1">
                  <li>Required columns: QUESTION, ANSWER, TYPE (or QUESTION_TYPE)</li>
                  <li>Optional columns: OPTION_A, OPTION_B, OPTION_C, OPTION_D, MARKS, IMAGE_URL, PURPOSE</li>
                  <li>Alternative column names: A, B, C, D for options; MARK for MARKS; IMG for IMAGE_URL</li>
                  <li>Question types: MCQ, MSQ, NAT</li>
                </ul>
              </div>
            </div>
          )}

          {step === 2 && parsedQuestions && (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Level Name *
                </label>
                <input
                  type="text"
                  value={levelName}
                  onChange={(e) => setLevelName(e.target.value)}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter level name"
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
                  value={thresholdPercentage}
                  onChange={(e) => setThresholdPercentage(parseInt(e.target.value))}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter threshold percentage (e.g., 60)"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Minimum percentage required to pass this level (default: 60%)
                </p>
              </div>

              <div>
                <h4 className="font-medium text-gray-900 mb-2">
                  Parsed Questions ({parsedQuestions.total})
                </h4>
                <div className="border rounded-lg overflow-hidden">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">#</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Question</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Answer</th>
                        <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Marks</th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {parsedQuestions.questions.slice(0, 10).map((q, index) => (
                        <tr key={index}>
                          <td className="px-4 py-2 text-sm">{index + 1}</td>
                          <td className="px-4 py-2 text-sm">
                            <span className={`inline-flex items-center px-2 py-1 rounded-full text-xs ${
                              q.question_type === 'MCQ' ? 'bg-blue-100 text-blue-800' :
                              q.question_type === 'MSQ' ? 'bg-green-100 text-green-800' :
                              'bg-purple-100 text-purple-800'
                            }`}>
                              {q.question_type}
                            </span>
                          </td>
                          <td className="px-4 py-2 text-sm">{q.question_text.substring(0, 50)}...</td>
                          <td className="px-4 py-2 text-sm font-mono">{q.correct_answer}</td>
                          <td className="px-4 py-2 text-sm">{q.marks}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  {parsedQuestions.total > 10 && (
                    <div className="px-4 py-2 bg-gray-50 text-sm text-gray-500">
                      ... and {parsedQuestions.total - 10} more questions
                    </div>
                  )}
                </div>
              </div>

              <div className="flex justify-end space-x-3">
                <button
                  onClick={() => setStep(1)}
                  className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
                >
                  Back
                </button>
                <button
                  onClick={handleCreateLevel}
                  disabled={loading || !levelName.trim()}
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Creating...' : 'Create Level'}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default BulkUploadModal;