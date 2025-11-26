import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { getLevelQuestions, submitPracticeAttempt } from '../../services/practice';
import { CheckCircle, XCircle, Award, Target, TrendingUp, Users, BarChart, Edit } from 'lucide-react';
import StudentHistoryViewer from './StudentHistoryViewer';
import LevelManagement from './LevelManagement';

const PracticeQuestions = ({ subject, topic, level, onBack }) => {
  const { user } = useContext(AuthContext);
  const [questions, setQuestions] = useState([]);
  const [answers, setAnswers] = useState({});
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [showStudentHistory, setShowStudentHistory] = useState(false);
  const [showManagement, setShowManagement] = useState(false);

  const isStudent = user.role === 'Student';
  const isMember = subject.canEdit;
  const canManage = ['Admin', 'Staff', 'Dept Head'].includes(user.role) && isMember;

  useEffect(() => {
    if (subject && topic && level) {
      fetchQuestions();
    } else {
      setError('Missing required data: subject, topic, or level');
      setLoading(false);
    }
  }, [subject, topic, level]);

  const fetchQuestions = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!subject?.subject_id || !topic?.topic_id || !level?.level_id) {
        throw new Error('Invalid subject, topic, or level data');
      }

      const data = await getLevelQuestions(subject.subject_id, topic.topic_id, level.level_id);
      
      if (!data?.questions || data.questions.length === 0) {
        throw new Error('No questions available for this level');
      }

      setQuestions(data.questions);
      
      const initialAnswers = {};
      data.questions.forEach(q => {
        initialAnswers[q.question_id] = q.question_type === 'MSQ' ? [] : '';
      });
      setAnswers(initialAnswers);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setError(error.message || 'Failed to load questions');
    } finally {
      setLoading(false);
    }
  };

  const handleAnswerChange = (questionId, value, questionType) => {
    setAnswers(prev => {
      if (questionType === 'MSQ') {
        const currentAnswers = prev[questionId] || [];
        if (currentAnswers.includes(value)) {
          return {
            ...prev,
            [questionId]: currentAnswers.filter(v => v !== value)
          };
        } else {
          return {
            ...prev,
            [questionId]: [...currentAnswers, value]
          };
        }
      } else {
        return {
          ...prev,
          [questionId]: value
        };
      }
    });
  };

  const handleSubmit = async () => {
    if (!subject?.subject_id || !topic?.topic_id || !level?.level_id) {
      alert('Error: Missing required data');
      return;
    }

    setSubmitting(true);
    try {
      const answersArray = Object.entries(answers).map(([question_id, answer]) => {
        const question = questions.find(q => q.question_id === parseInt(question_id));
        
        if (!question) {
          console.warn(`Question ${question_id} not found`);
          return null;
        }

        if (question.question_type === 'MSQ') {
          return {
            question_id: parseInt(question_id),
            user_answer: Array.isArray(answer) && answer.length > 0 ? answer.sort().join(',') : ''
          };
        } else if (question.question_type === 'NAT') {
          return {
            question_id: parseInt(question_id),
            user_answer: answer ? String(answer).trim() : '0'
          };
        } else {
          return {
            question_id: parseInt(question_id),
            user_answer: answer ? String(answer).trim() : ''
          };
        }
      }).filter(Boolean);

      const result = await submitPracticeAttempt(
        subject.subject_id,
        topic.topic_id,
        level.level_id,
        answersArray
      );
      setResult(result);
    } catch (error) {
      console.error('Error submitting practice:', error);
      alert('Error submitting practice: ' + error.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-20">
        <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-500 border-t-transparent mb-4"></div>
        <p className="text-gray-600 font-medium">Loading questions...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="bg-red-50 border-2 border-red-200 rounded-2xl p-8 text-center">
        <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
        <h3 className="text-xl font-bold text-gray-900 mb-2">Error Loading Questions</h3>
        <p className="text-gray-600 mb-6">{error}</p>
        <button onClick={onBack} className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium">
          ← Back to Levels
        </button>
      </div>
    );
  }

  if (result) {
  const passed = result.percentage >= (level.threshold_percentage || 60);
  const levelUnlocked = result.level_unlocked; // ✅ NEW: Check if next level unlocked

  return (
    <div className="space-y-6">
      <button onClick={onBack} className="text-blue-600 hover:text-blue-800 font-medium flex items-center space-x-2">
        <span>←</span> <span>Back to Levels</span>
      </button>

      <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
        <div className={`px-6 py-8 text-white ${passed ? 'bg-gradient-to-r from-green-500 to-emerald-600' : 'bg-gradient-to-r from-orange-500 to-red-600'}`}>
          <div className="text-center">
            {passed ? (
              <CheckCircle className="w-20 h-20 mx-auto mb-4" />
            ) : (
              <Target className="w-20 h-20 mx-auto mb-4" />
            )}
            <h2 className="text-3xl font-bold mb-2">
              {passed ? 'Congratulations! 🎉' : 'Keep Practicing! 💪'}
            </h2>
            <p className="text-lg opacity-90">
              {passed ? 'You passed this level!' : `You need ${level.threshold_percentage}% to pass`}
            </p>
            {!isStudent && result.attempt_saved === false && (
              <p className="text-sm mt-2 bg-white/20 px-4 py-2 rounded-lg inline-block">
                ℹ️ Evaluation Mode - Not saved to database
              </p>
            )}
          </div>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <ResultCard icon={<Award />} label="Score" value={result.score} color="blue" />
            <ResultCard icon={<TrendingUp />} label="Percentage" value={`${result.percentage}%`} color="green" />
            <ResultCard icon={<CheckCircle />} label="Correct" value={`${result.correct_answers}/${result.total_questions}`} color="purple" />
            <ResultCard icon={<Target />} label="Total Marks" value={result.total_marks} color="yellow" />
          </div>

          {/* ✅ NEW: Level Unlocked Notification */}
          {passed && levelUnlocked && (
            <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-300 rounded-xl p-6 mb-6 animate-pulse">
              <div className="flex items-center space-x-4">
                <div className="bg-green-600 rounded-full p-3 flex-shrink-0">
                  <svg className="w-8 h-8 text-white" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 11V7a4 4 0 118 0m-4 8v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2z" />
                  </svg>
                </div>
                <div className="flex-1">
                  <h3 className="text-lg font-bold text-green-900 mb-1">
                    🎉 New Level Unlocked!
                  </h3>
                  <p className="text-green-800">
                    You've unlocked: <strong>{levelUnlocked.level_name}</strong>
                  </p>
                  <p className="text-sm text-green-700 mt-1">
                    Keep up the great work! Continue to the next challenge.
                  </p>
                </div>
                <button
                  onClick={onBack}
                  className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 font-medium transition-all transform hover:scale-105 shadow-lg"
                >
                  View Next Level →
                </button>
              </div>
            </div>
          )}

          {!passed && (
            <div className="bg-yellow-50 border-2 border-yellow-200 rounded-xl p-4 mb-4">
              <p className="text-yellow-800 font-medium text-center">
                Required: {level.threshold_percentage}% • Your Score: {result.percentage}%
              </p>
            </div>
          )}

          {result.evaluation && result.evaluation.length > 0 && (
            <div className="mt-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Detailed Results</h3>
              <div className="space-y-3">
                {result.evaluation.map((item, idx) => (
                  <div key={idx} className={`p-4 rounded-lg border-2 ${item.is_correct ? 'bg-green-50 border-green-200' : 'bg-red-50 border-red-200'}`}>
                    <div className="flex justify-between items-start mb-2">
                      <span className="font-medium text-gray-900">Question {idx + 1}</span>
                      <span className={`font-bold ${item.is_correct ? 'text-green-600' : 'text-red-600'}`}>
                        {item.marks_obtained} / {item.max_marks} marks
                      </span>
                    </div>
                    <div className="text-sm space-y-1">
                      <p className="text-gray-700">Your answer: <span className="font-medium">{item.user_answer || 'Not answered'}</span></p>
                      <p className="text-gray-700">Correct answer: <span className="font-medium text-green-700">{item.correct_answer}</span></p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

  // ✅ ENHANCED: Show Management Options for Staff/Admin
  if (showStudentHistory) {
    return (
      <StudentHistoryViewer
        subject={subject}
        topic={topic}
        level={level}
        onClose={() => setShowStudentHistory(false)}
      />
    );
  }

  if (showManagement) {
    return (
      <LevelManagement
        level={level}
        topic={topic}
        subject={subject}
        user={user}
        onBack={() => setShowManagement(false)}
        onUpdate={() => {
          setShowManagement(false);
          fetchQuestions();
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      {/* Header with Role-Based Actions */}
      <div className="flex items-center justify-between bg-white rounded-xl shadow p-4">
        <button onClick={onBack} className="text-blue-600 hover:text-blue-800 font-medium flex items-center space-x-2">
          <span>←</span> <span>Back to Levels</span>
        </button>
        <h2 className="text-xl font-bold text-gray-900">{level.level_name}</h2>
        <div className="flex items-center space-x-2">
          <div className="text-sm text-gray-600">
            {questions.length} Questions
          </div>
          
          {/* ✅ NEW: Role-Based Action Buttons */}
          {!isStudent && (
            <div className="flex items-center space-x-2 ml-4">
              {canManage && (
                <>
                  <button
                    onClick={() => setShowStudentHistory(true)}
                    className="flex items-center space-x-2 bg-purple-600 text-white px-3 py-2 rounded-lg hover:bg-purple-700 text-sm font-medium"
                    title="View Student History"
                  >
                    <BarChart className="w-4 h-4" />
                    <span>Student History</span>
                  </button>
                  
                  <button
                    onClick={() => setShowManagement(true)}
                    className="flex items-center space-x-2 bg-gray-600 text-white px-3 py-2 rounded-lg hover:bg-gray-700 text-sm font-medium"
                    title="Manage Level"
                  >
                    <Edit className="w-4 h-4" />
                    <span>Manage</span>
                  </button>
                </>
              )}
              
              {!isMember && (
                <div className="text-xs text-gray-500 bg-gray-100 px-3 py-2 rounded-lg">
                  👁️ Read-Only Mode
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* ✅ ENHANCED: Mode Indicator for Non-Students */}
      {!isStudent && (
        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
          <div className="flex items-center space-x-3">
            <div className="bg-blue-600 rounded-full p-2">
              <Target className="w-5 h-5 text-white" />
            </div>
            <div>
              <p className="font-semibold text-blue-900">
                {canManage ? '⚙️ Management Mode' : '👁️ Preview Mode'}
              </p>
              <p className="text-sm text-blue-700">
                {canManage 
                  ? 'Your submission will not be saved. Use this to test questions or manage the level.'
                  : 'You are viewing questions in read-only mode. Your submission will not be saved.'
                }
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Questions List */}
      <div className="space-y-6">
        {questions.map((question, index) => (
          <QuestionCard
            key={question.question_id}
            question={question}
            index={index}
            answer={answers[question.question_id]}
            onAnswerChange={handleAnswerChange}
            readOnly={!isMember && !isStudent}
          />
        ))}
      </div>

      {/* Submit Button */}
      <div className="flex justify-center sticky bottom-4">
        <button
          onClick={handleSubmit}
          disabled={submitting}
          className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-12 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed shadow-lg font-bold text-lg transition-all transform hover:scale-105"
        >
          {submitting ? 'Submitting...' : isStudent ? 'Submit Practice' : 'Test Evaluation'}
        </button>
      </div>
    </div>
  );
};

const QuestionCard = ({ question, index, answer, onAnswerChange, readOnly }) => (
  <div className={`bg-white rounded-xl shadow-md p-6 border-2 transition-all ${
    readOnly ? 'border-gray-200' : 'border-gray-100 hover:border-blue-200'
  }`}>
    <div className="flex items-start justify-between mb-4">
      <div className="flex-1">
        <div className="flex items-center space-x-3 mb-3">
          <span className="bg-blue-100 text-blue-700 font-bold px-3 py-1 rounded-full text-sm">
            Q{index + 1}
          </span>
          <span className="bg-gray-100 text-gray-700 font-medium px-3 py-1 rounded-full text-xs">
            {question.question_type}
          </span>
          <span className="bg-green-100 text-green-700 font-medium px-3 py-1 rounded-full text-xs">
            {question.marks} marks
          </span>
          {readOnly && (
            <span className="bg-gray-200 text-gray-600 font-medium px-3 py-1 rounded-full text-xs">
              👁️ Read-Only
            </span>
          )}
        </div>
        <p className="text-gray-900 text-lg font-medium">{question.question_text}</p>
      </div>
    </div>

    {question.image_url && (
      <img src={question.image_url} alt="Question" className="max-w-full h-auto rounded-lg mb-4 border" />
    )}

    <div className="space-y-3 mt-4">
      {question.question_type === 'MCQ' && question.options.map((option, optIndex) => (
        <label key={optIndex} className={`flex items-center space-x-3 p-3 rounded-lg transition-all border-2 ${
          readOnly 
            ? 'border-gray-200 cursor-not-allowed' 
            : 'cursor-pointer hover:bg-blue-50 border-transparent hover:border-blue-200'
        }`}>
          <input
            type="radio"
            name={`question-${question.question_id}`}
            value={String.fromCharCode(65 + optIndex)}
            checked={answer === String.fromCharCode(65 + optIndex)}
            onChange={(e) => !readOnly && onAnswerChange(question.question_id, e.target.value, 'MCQ')}
            disabled={readOnly}
            className="w-5 h-5 text-blue-600 focus:ring-blue-500"
          />
          <span className="font-medium text-gray-700">{String.fromCharCode(65 + optIndex)}.</span>
          <span className="text-gray-900">{option}</span>
        </label>
      ))}

      {question.question_type === 'MSQ' && question.options.map((option, optIndex) => (
        <label key={optIndex} className={`flex items-center space-x-3 p-3 rounded-lg transition-all border-2 ${
          readOnly 
            ? 'border-gray-200 cursor-not-allowed' 
            : 'cursor-pointer hover:bg-blue-50 border-transparent hover:border-blue-200'
        }`}>
          <input
            type="checkbox"
            value={String.fromCharCode(65 + optIndex)}
            checked={(answer || []).includes(String.fromCharCode(65 + optIndex))}
            onChange={(e) => !readOnly && onAnswerChange(question.question_id, e.target.value, 'MSQ')}
            disabled={readOnly}
            className="w-5 h-5 text-blue-600 focus:ring-blue-500 rounded"
          />
          <span className="font-medium text-gray-700">{String.fromCharCode(65 + optIndex)}.</span>
          <span className="text-gray-900">{option}</span>
        </label>
      ))}

      {question.question_type === 'NAT' && (
        <input
          type="number"
          step="any"
          value={answer || ''}
          onChange={(e) => !readOnly && onAnswerChange(question.question_id, e.target.value, 'NAT')}
          disabled={readOnly}
          className="w-full px-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-lg disabled:bg-gray-100 disabled:cursor-not-allowed"
          placeholder={readOnly ? "Answer hidden in read-only mode" : "Enter your numerical answer"}
        />
      )}
    </div>
  </div>
);

const ResultCard = ({ icon, label, value, color }) => {
  const colors = {
    blue: 'bg-blue-50 border-blue-200 text-blue-600',
    green: 'bg-green-50 border-green-200 text-green-600',
    purple: 'bg-purple-50 border-purple-200 text-purple-600',
    yellow: 'bg-yellow-50 border-yellow-200 text-yellow-600'
  };

  return (
    <div className={`${colors[color]} border-2 rounded-xl p-4 text-center`}>
      <div className="flex justify-center mb-2">{icon}</div>
      <p className="text-2xl font-bold mb-1">{value}</p>
      <p className="text-sm opacity-75">{label}</p>
    </div>
  );
};

export default PracticeQuestions;