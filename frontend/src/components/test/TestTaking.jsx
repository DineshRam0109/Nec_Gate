import React, { useState, useEffect } from 'react';
import { startTest, submitTest } from '../../services/test';

const TestTaking = ({ test, onComplete, onBack }) => {
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(test.duration_minutes * 60);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    initializeTest();
  }, [test]);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft(prev => {
        if (prev <= 1) {
          handleAutoSubmit();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const initializeTest = async () => {
    try {
      const data = await startTest(test.test_id);
      setQuestions(data.questions);
      // Initialize answers object
      const initialAnswers = {};
      data.questions.forEach(q => {
        initialAnswers[q.question_id] = q.question_type === 'MSQ' ? [] : '';
      });
      setAnswers(initialAnswers);
    } catch (error) {
      alert('Error starting test: ' + error.message);
      onBack();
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

  const handleAutoSubmit = async () => {
    await handleSubmit();
  };

  const handleSubmit = async () => {
    const responses = Object.entries(answers).map(([question_id, answer]) => ({
      question_id: parseInt(question_id),
      selected_options: Array.isArray(answer) ? answer : [answer],
      nat_answer: Array.isArray(answer) ? null : answer
    }));

    try {
      await submitTest(test.test_id, responses);
      onComplete();
    } catch (error) {
      alert('Error submitting test: ' + error.message);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const question = questions[currentQuestion];

  return (
    <div className="space-y-6">
      {/* Test Header */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">{test.test_name}</h2>
            <p className="text-gray-600">Question {currentQuestion + 1} of {questions.length}</p>
          </div>
          <div className="text-right">
            <div className={`text-2xl font-bold ${
              timeLeft < 300 ? 'text-red-600' : 'text-gray-900'
            }`}>
              {formatTime(timeLeft)}
            </div>
            <p className="text-sm text-gray-500">Time Remaining</p>
          </div>
        </div>
      </div>

      {/* Question */}
      {question && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex justify-between items-start mb-6">
            <h3 className="text-lg font-semibold text-gray-900">
              Question {currentQuestion + 1}
            </h3>
            <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
              {question.question_type}
            </span>
          </div>

          <p className="text-gray-700 mb-6 text-lg">{question.question_text}</p>

          {question.image_url && (
            <img 
              src={question.image_url} 
              alt="Question" 
              className="max-w-md h-auto rounded-lg mb-6"
            />
          )}

          <div className="space-y-3">
            {question.question_type === 'MCQ' && question.options.map((option, index) => (
              <label key={index} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="radio"
                  name={`question-${question.question_id}`}
                  value={String.fromCharCode(65 + index)}
                  checked={answers[question.question_id] === String.fromCharCode(65 + index)}
                  onChange={(e) => handleAnswerChange(question.question_id, e.target.value, 'MCQ')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span className="text-gray-700">{option}</span>
              </label>
            ))}

            {question.question_type === 'MSQ' && question.options.map((option, index) => (
              <label key={index} className="flex items-center space-x-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer">
                <input
                  type="checkbox"
                  value={String.fromCharCode(65 + index)}
                  checked={(answers[question.question_id] || []).includes(String.fromCharCode(65 + index))}
                  onChange={(e) => handleAnswerChange(question.question_id, e.target.value, 'MSQ')}
                  className="text-blue-600 focus:ring-blue-500"
                />
                <span className="text-gray-700">{option}</span>
              </label>
            ))}

            {question.question_type === 'NAT' && (
              <input
                type="number"
                step="any"
                value={answers[question.question_id] || ''}
                onChange={(e) => handleAnswerChange(question.question_id, e.target.value, 'NAT')}
                className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-lg"
                placeholder="Enter your answer"
              />
            )}
          </div>
        </div>
      )}

      {/* Navigation */}
      <div className="flex justify-between">
        <button
          onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
          disabled={currentQuestion === 0}
          className="bg-gray-600 text-white px-6 py-3 rounded-lg hover:bg-gray-700 disabled:opacity-50"
        >
          Previous
        </button>

        {currentQuestion === questions.length - 1 ? (
          <button
            onClick={handleSubmit}
            className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700"
          >
            Submit Test
          </button>
        ) : (
          <button
            onClick={() => setCurrentQuestion(prev => Math.min(questions.length - 1, prev + 1))}
            className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700"
          >
            Next Question
          </button>
        )}
      </div>

      {/* Question Progress */}
      <div className="bg-white rounded-lg shadow p-6">
        <h4 className="font-medium text-gray-900 mb-3">Question Progress</h4>
        <div className="grid grid-cols-10 gap-2">
          {questions.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentQuestion(index)}
              className={`w-8 h-8 rounded text-sm font-medium ${
                currentQuestion === index
                  ? 'bg-blue-600 text-white'
                  : answers[questions[index].question_id] &&
                    (Array.isArray(answers[questions[index].question_id]) 
                      ? answers[questions[index].question_id].length > 0
                      : answers[questions[index].question_id] !== '')
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-600'
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TestTaking;
