import React, { useState, useEffect, useRef } from 'react';
import { AlertCircle, Camera, Maximize, X } from 'lucide-react';

const TestTaking = ({ test, onComplete, onBack, startTestFn, submitTestFn }) => {
  const [questions, setQuestions] = useState([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [answers, setAnswers] = useState({});
  const [timeLeft, setTimeLeft] = useState(test.duration_minutes * 60);
  const [loading, setLoading] = useState(false);
  
  // Proctoring states
  const [cameraActive, setCameraActive] = useState(false);
  const [fullscreenActive, setFullscreenActive] = useState(false);
  const [warnings, setWarnings] = useState([]);
  const [proctoringReady, setProctoringReady] = useState(false);
  const [showSetup, setShowSetup] = useState(true);
  const [setupError, setSetupError] = useState(null);
  
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const visibilityWarningCountRef = useRef(0);

  // Setup camera
  const setupCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { width: 320, height: 240 }, 
        audio: false 
      });
      streamRef.current = stream;
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      
      setCameraActive(true);
      return { success: true };
    } catch (error) {
      console.error('Camera access error:', error);
      return { 
        success: false, 
        error: 'Camera access is required. Please enable camera permissions in your browser settings and refresh the page.' 
      };
    }
  };

  // Enter fullscreen
  const enterFullscreen = async () => {
    try {
      const elem = document.documentElement;
      if (elem.requestFullscreen) {
        await elem.requestFullscreen();
      } else if (elem.webkitRequestFullscreen) {
        await elem.webkitRequestFullscreen();
      } else if (elem.msRequestFullscreen) {
        await elem.msRequestFullscreen();
      }
      setFullscreenActive(true);
      return { success: true };
    } catch (error) {
      console.error('Fullscreen error:', error);
      return { 
        success: false, 
        error: 'Fullscreen mode is required. Please allow fullscreen access when prompted.' 
      };
    }
  };

  // Handle Start Test button click
  const handleStartTest = async () => {
    setSetupError(null);
    setLoading(true);

    try {
      // Step 1: Setup camera
      const cameraResult = await setupCamera();
      if (!cameraResult.success) {
        setSetupError(cameraResult.error);
        setLoading(false);
        return;
      }

      // Small delay to ensure camera is ready
      await new Promise(resolve => setTimeout(resolve, 500));

      // Step 2: Enter fullscreen
      const fullscreenResult = await enterFullscreen();
      if (!fullscreenResult.success) {
        if (streamRef.current) {
          streamRef.current.getTracks().forEach(track => track.stop());
          setCameraActive(false);
        }
        setSetupError(fullscreenResult.error);
        setLoading(false);
        return;
      }

      // Step 3: Initialize test
      const data = await startTestFn(test.test_id);
      
      if (!data || !data.questions) {
        throw new Error('Failed to load test questions');
      }

      setQuestions(data.questions);
      
      const initialAnswers = {};
      data.questions.forEach(q => {
        if (q.question_type === 'MSQ') {
          initialAnswers[q.question_id] = [];
        } else {
          initialAnswers[q.question_id] = '';
        }
      });
      setAnswers(initialAnswers);
      
      // Set time remaining from server response
      if (data.time_remaining) {
        setTimeLeft(data.time_remaining);
      }
      
      setProctoringReady(true);
      setShowSetup(false);
      setLoading(false);
    } catch (error) {
      console.error('Test start error:', error);
      
      // Cleanup on error
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
        setCameraActive(false);
      }
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
      
      setSetupError('Error starting test: ' + error.message);
      setLoading(false);
    }
  };

  // Monitor visibility changes
  useEffect(() => {
    const handleVisibilityChange = () => {
      if (document.hidden && proctoringReady) {
        visibilityWarningCountRef.current += 1;
        const warningMsg = `Warning ${visibilityWarningCountRef.current}: Tab switched at ${new Date().toLocaleTimeString()}`;
        setWarnings(prev => [...prev, warningMsg]);
        
        if (visibilityWarningCountRef.current >= 3) {
          alert('Multiple tab switches detected. Your test will be auto-submitted.');
          handleAutoSubmit();
        }
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [proctoringReady]);

  // Monitor fullscreen exit
  useEffect(() => {
    const handleFullscreenChange = () => {
      const isFullscreen = !!(document.fullscreenElement || 
                             document.webkitFullscreenElement || 
                             document.msFullscreenElement);
      
      if (!isFullscreen && proctoringReady) {
        const warningMsg = `Warning: Exited fullscreen at ${new Date().toLocaleTimeString()}`;
        setWarnings(prev => [...prev, warningMsg]);
      }
      
      setFullscreenActive(isFullscreen);
    };

    document.addEventListener('fullscreenchange', handleFullscreenChange);
    document.addEventListener('webkitfullscreenchange', handleFullscreenChange);
    document.addEventListener('msfullscreenchange', handleFullscreenChange);
    
    return () => {
      document.removeEventListener('fullscreenchange', handleFullscreenChange);
      document.removeEventListener('webkitfullscreenchange', handleFullscreenChange);
      document.removeEventListener('msfullscreenchange', handleFullscreenChange);
    };
  }, [proctoringReady]);

  // Timer
  useEffect(() => {
    if (!proctoringReady) return;
    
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
  }, [proctoringReady]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (document.fullscreenElement) {
        document.exitFullscreen().catch(() => {});
      }
    };
  }, []);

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
    if (!questions || questions.length === 0) {
      alert('No questions to submit');
      return;
    }

    const responses = questions.map(q => {
      const answer = answers[q.question_id];
      
      if (q.question_type === 'MCQ') {
        return {
          question_id: q.question_id,
          selected_options: answer ? [answer] : [],
          nat_answer: null
        };
      } else if (q.question_type === 'MSQ') {
        return {
          question_id: q.question_id,
          selected_options: answer || [],
          nat_answer: null
        };
      } else if (q.question_type === 'NAT') {
        return {
          question_id: q.question_id,
          selected_options: [],
          nat_answer: answer || null
        };
      }
    });

    try {
      // Stop camera
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      
      // Exit fullscreen
      if (document.fullscreenElement) {
        await document.exitFullscreen().catch(() => {});
      }
      
      const result = await submitTestFn(test.test_id, responses);
      onComplete(result.data);
    } catch (error) {
      alert('Error submitting test: ' + error.message);
      console.error('Submit error:', error);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Setup Screen
  if (showSetup) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full p-8">
          <div className="text-center mb-8">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-10 h-10 text-blue-600" />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-2">Test Setup Required</h2>
            <p className="text-gray-600">Please review and accept the following requirements</p>
          </div>

          {setupError && (
            <div className="mb-6 bg-red-50 border-2 border-red-200 rounded-lg p-4">
              <div className="flex items-start">
                <AlertCircle className="w-5 h-5 text-red-600 mr-3 mt-0.5 flex-shrink-0" />
                <div>
                  <h4 className="font-semibold text-red-900 mb-1">Setup Error</h4>
                  <p className="text-sm text-red-700">{setupError}</p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-6 mb-8">
            <div className="bg-blue-50 border-2 border-blue-200 rounded-lg p-6">
              <div className="flex items-start">
                <Camera className="w-6 h-6 text-blue-600 mr-3 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Camera Access Required</h3>
                  <p className="text-sm text-gray-600">Your camera will be activated for proctoring. Ensure you are in a well-lit environment.</p>
                </div>
              </div>
            </div>

            <div className="bg-purple-50 border-2 border-purple-200 rounded-lg p-6">
              <div className="flex items-start">
                <Maximize className="w-6 h-6 text-purple-600 mr-3 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Fullscreen Mode Required</h3>
                  <p className="text-sm text-gray-600">Test runs in fullscreen. Exiting fullscreen or switching tabs will be recorded.</p>
                </div>
              </div>
            </div>

            <div className="bg-amber-50 border-2 border-amber-200 rounded-lg p-6">
              <div className="flex items-start">
                <AlertCircle className="w-6 h-6 text-amber-600 mr-3 mt-1 flex-shrink-0" />
                <div>
                  <h3 className="font-semibold text-gray-900 mb-2">Warning System</h3>
                  <ul className="text-sm text-gray-600 space-y-1 list-disc list-inside">
                    <li>Tab switching detected and recorded</li>
                    <li>3 warnings = auto-submission</li>
                    <li>MCQ wrong answers: -1/3 for 1 mark, -2/3 for 2 marks</li>
                    <li>No negative marking for MSQ and NAT</li>
                  </ul>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4 mb-6">
            <h4 className="font-semibold text-gray-900 mb-2">Test Information</h4>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Test Name:</span>
                <span className="font-medium text-gray-900 ml-2">{test.title || test.test_name}</span>
              </div>
              <div>
                <span className="text-gray-600">Duration:</span>
                <span className="font-medium text-gray-900 ml-2">{test.duration_minutes} minutes</span>
              </div>
            </div>
          </div>

          <button
            onClick={handleStartTest}
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white py-4 rounded-lg font-semibold text-lg hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Setting up...' : 'I Understand - Start Test'}
          </button>

          <button
            onClick={onBack}
            disabled={loading}
            className="w-full mt-3 bg-gray-200 text-gray-700 py-3 rounded-lg font-medium hover:bg-gray-300 transition-colors disabled:opacity-50"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  }

  if (loading || !proctoringReady) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center">
        <div className="animate-spin rounded-full h-16 w-16 border-b-2 border-white mb-4"></div>
        <p className="text-white text-lg">Loading test...</p>
      </div>
    );
  }

  const question = questions[currentQuestion];
  
  if (!question) {
    return (
      <div className="min-h-screen bg-gray-900 flex flex-col items-center justify-center text-white">
        <AlertCircle className="w-16 h-16 mb-4" />
        <p className="text-xl">No questions available</p>
        <button onClick={onBack} className="mt-4 px-6 py-2 bg-blue-600 rounded-lg">
          Go Back
        </button>
      </div>
    );
  }

  const getOptions = (q) => {
    const options = [];
    if (q.option_a) options.push({ label: 'A', text: q.option_a });
    if (q.option_b) options.push({ label: 'B', text: q.option_b });
    if (q.option_c) options.push({ label: 'C', text: q.option_c });
    if (q.option_d) options.push({ label: 'D', text: q.option_d });
    return options;
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white p-4">
      {/* Header with Timer and Camera */}
      <div className="max-w-7xl mx-auto mb-4">
        <div className="bg-gray-800 rounded-lg shadow-lg p-4">
          <div className="flex justify-between items-center flex-wrap gap-4">
            <div className="flex items-center space-x-4 flex-wrap">
              <div className="flex items-center space-x-2">
                {cameraActive ? (
                  <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
                ) : (
                  <div className="w-3 h-3 bg-red-500 rounded-full"></div>
                )}
                <Camera className="w-5 h-5" />
                <span className="text-sm">Camera {cameraActive ? 'Active' : 'Inactive'}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                {fullscreenActive ? (
                  <div className="w-3 h-3 bg-green-500 rounded-full"></div>
                ) : (
                  <div className="w-3 h-3 bg-red-500 rounded-full animate-pulse"></div>
                )}
                <Maximize className="w-5 h-5" />
                <span className="text-sm">Fullscreen {fullscreenActive ? 'Active' : 'Inactive'}</span>
              </div>

              {warnings.length > 0 && (
                <div className="flex items-center space-x-2 text-amber-400">
                  <AlertCircle className="w-5 h-5" />
                  <span className="text-sm font-semibold">{warnings.length} Warning(s)</span>
                </div>
              )}
            </div>

            <div className="text-right">
              <div className={`text-3xl font-bold ${timeLeft < 300 ? 'text-red-500 animate-pulse' : ''}`}>
                {formatTime(timeLeft)}
              </div>
              <p className="text-xs text-gray-400">Time Remaining</p>
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-4 gap-4">
        {/* Main Content */}
        <div className="lg:col-span-3 space-y-4">
          {/* Test Info */}
          <div className="bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-center mb-2">
              <h2 className="text-xl font-bold">{test.title || test.test_name}</h2>
              <span className="text-gray-400">Question {currentQuestion + 1}/{questions.length}</span>
            </div>
          </div>

          {/* Question */}
          <div className="bg-gray-800 rounded-lg shadow-lg p-6">
            <div className="flex justify-between items-start mb-6 flex-wrap gap-2">
              <h3 className="text-lg font-semibold">Question {currentQuestion + 1}</h3>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-blue-600">
                  {question.question_type}
                </span>
                <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-green-600">
                  {question.marks} marks
                </span>
                {question.question_type === 'MCQ' && (
                  <span className="inline-flex items-center px-3 py-1 rounded-full text-xs font-medium bg-red-600">
                    -{(question.marks / 3).toFixed(2)} negative
                  </span>
                )}
              </div>
            </div>

            <p className="text-gray-100 mb-6 text-lg leading-relaxed">{question.question_text}</p>

            {question.image_url && (
              <img 
                src={question.image_url} 
                alt="Question" 
                className="max-w-md h-auto rounded-lg mb-6 border border-gray-700"
              />
            )}

            <div className="space-y-3">
              {question.question_type === 'MCQ' && getOptions(question).map((option) => (
                <label key={option.label} className="flex items-start space-x-3 p-4 border-2 border-gray-700 rounded-lg hover:bg-gray-700 cursor-pointer transition-colors">
                  <input
                    type="radio"
                    name={`question-${question.question_id}`}
                    value={option.label}
                    checked={answers[question.question_id] === option.label}
                    onChange={(e) => handleAnswerChange(question.question_id, e.target.value, 'MCQ')}
                    className="mt-1 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-gray-100 flex-1">
                    <strong className="text-blue-400">{option.label}.</strong> {option.text}
                  </span>
                </label>
              ))}

              {question.question_type === 'MSQ' && getOptions(question).map((option) => (
                <label key={option.label} className="flex items-start space-x-3 p-4 border-2 border-gray-700 rounded-lg hover:bg-gray-700 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    value={option.label}
                    checked={(answers[question.question_id] || []).includes(option.label)}
                    onChange={(e) => handleAnswerChange(question.question_id, e.target.value, 'MSQ')}
                    className="mt-1 text-blue-600 focus:ring-blue-500"
                  />
                  <span className="text-gray-100 flex-1">
                    <strong className="text-blue-400">{option.label}.</strong> {option.text}
                  </span>
                </label>
              ))}

              {question.question_type === 'NAT' && (
                <input
                  type="number"
                  step="any"
                  value={answers[question.question_id] || ''}
                  onChange={(e) => handleAnswerChange(question.question_id, e.target.value, 'NAT')}
                  className="w-full px-4 py-3 bg-gray-700 border-2 border-gray-600 rounded-lg focus:ring-2 focus:ring-blue-500 text-white text-lg"
                  placeholder="Enter your numerical answer"
                />
              )}
            </div>
          </div>

          {/* Navigation */}
          <div className="flex justify-between flex-wrap gap-4">
            <button
              onClick={() => setCurrentQuestion(prev => Math.max(0, prev - 1))}
              disabled={currentQuestion === 0}
              className="bg-gray-700 text-white px-6 py-3 rounded-lg hover:bg-gray-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors font-medium"
            >
              ← Previous
            </button>

            {currentQuestion === questions.length - 1 ? (
              <button
                onClick={handleSubmit}
                className="bg-green-600 text-white px-8 py-3 rounded-lg hover:bg-green-700 transition-colors font-semibold shadow-lg"
              >
                Submit Test →
              </button>
            ) : (
              <button
                onClick={() => setCurrentQuestion(prev => Math.min(questions.length - 1, prev + 1))}
                className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
              >
                Next →
              </button>
            )}
          </div>
        </div>

        {/* Sidebar */}
        <div className="space-y-4">
          {/* Camera Feed */}
          <div className="bg-gray-800 rounded-lg shadow-lg p-4">
            <h4 className="font-semibold mb-3 flex items-center">
              <Camera className="w-4 h-4 mr-2" />
              Proctoring
            </h4>
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className="w-full rounded-lg border-2 border-gray-700"
            />
          </div>

          {/* Question Grid */}
          <div className="bg-gray-800 rounded-lg shadow-lg p-4">
            <h4 className="font-semibold mb-3">Progress</h4>
            <div className="grid grid-cols-5 gap-2">
              {questions.map((q, index) => {
                const answer = answers[q.question_id];
                const isAnswered = q.question_type === 'MSQ' 
                  ? (answer && answer.length > 0)
                  : (answer !== '' && answer !== null && answer !== undefined);
                
                return (
                  <button
                    key={index}
                    onClick={() => setCurrentQuestion(index)}
                    className={`w-full aspect-square rounded text-sm font-medium transition-all ${
                      currentQuestion === index
                        ? 'bg-blue-600 text-white ring-2 ring-blue-400'
                        : isAnswered
                        ? 'bg-green-600 text-white'
                        : 'bg-gray-700 text-gray-300'
                    }`}
                  >
                    {index + 1}
                  </button>
                );
              })}
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <div className="flex items-center">
                <div className="w-4 h-4 bg-blue-600 rounded mr-2"></div>
                <span>Current</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-green-600 rounded mr-2"></div>
                <span>Answered</span>
              </div>
              <div className="flex items-center">
                <div className="w-4 h-4 bg-gray-700 rounded mr-2"></div>
                <span>Not Answered</span>
              </div>
            </div>
          </div>

          {/* Warnings */}
          {warnings.length > 0 && (
            <div className="bg-red-900 border border-red-700 rounded-lg p-4">
              <h4 className="font-semibold mb-2 flex items-center text-red-200">
                <AlertCircle className="w-4 h-4 mr-2" />
                Warnings ({warnings.length}/3)
              </h4>
              <div className="space-y-1 text-xs text-red-200 max-h-32 overflow-y-auto">
                {warnings.map((warning, idx) => (
                  <p key={idx}>• {warning}</p>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default TestTaking;