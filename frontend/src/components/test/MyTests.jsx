import React, { useState, useContext } from 'react';
import EnhancedTestTaking from './TestTaking.jsx';
import { startTest, submitTest, exportTestResults } from '../../services/test';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { Clock, Calendar, CheckCircle, XCircle, AlertTriangle, TrendingUp, Download } from 'lucide-react';

const MyTests = ({ tests, onTestComplete }) => {
  const { user } = useContext(AuthContext);
  const [selectedTest, setSelectedTest] = useState(null);
  const [testResult, setTestResult] = useState(null);
  const [exporting, setExporting] = useState(false);

  const isStudent = user.role === 'Student';
  const canExport = ['Admin', 'Staff', 'Dept Head'].includes(user.role);

  const handleStartTest = (test) => {
    // Only students can start tests
    if (!isStudent) return;

    const now = new Date();
    const startTime = new Date(test.start_time);
    const endTime = new Date(test.end_time);

    if (now < startTime) {
      const minutesUntil = Math.ceil((startTime - now) / 60000);
      alert(`Test has not started yet. It will begin in ${minutesUntil} minute(s) at ${startTime.toLocaleString()}`);
      return;
    }

    if (now > endTime) {
      alert(`Test window has closed. The test ended at ${endTime.toLocaleString()}`);
      return;
    }

    if (test.attended) {
      alert('You have already attempted this test');
      return;
    }

    setSelectedTest(test);
  };

  const handleExportTest = async (test) => {
    if (!canExport) return;

    setExporting(true);
    try {
      const blob = await exportTestResults(test.test_id);
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Test_${test.test_id}_Results.xlsx`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      window.URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exporting results:', error);
      alert('Error exporting results: ' + error.message);
    } finally {
      setExporting(false);
    }
  };

  const handleTestComplete = (result) => {
    setTestResult(result);
    setSelectedTest(null);
    
    if (onTestComplete) {
      onTestComplete();
    }
  };

  const handleBackToTests = () => {
    setTestResult(null);
    if (onTestComplete) {
      onTestComplete();
    }
  };

  if (selectedTest) {
    return (
      <EnhancedTestTaking
        test={selectedTest}
        onComplete={handleTestComplete}
        onBack={() => {
          setSelectedTest(null);
          if (onTestComplete) onTestComplete();
        }}
        startTestFn={startTest}
        submitTestFn={submitTest}
      />
    );
  }

  if (testResult) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-8 max-w-3xl mx-auto">
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-16 h-16 text-green-600" />
          </div>
          <h2 className="text-3xl font-bold text-gray-900 mb-2">Test Submitted Successfully!</h2>
          <p className="text-gray-600">Your answers have been recorded and scored</p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-8">
          <div className="text-center p-8 bg-gradient-to-br from-green-50 to-green-100 rounded-xl border-2 border-green-200 shadow-sm">
            <p className="text-5xl font-bold text-green-600 mb-2">{testResult.score || 0}</p>
            <p className="text-sm text-green-800 font-semibold uppercase tracking-wide">Score / 100</p>
          </div>
          <div className="text-center p-8 bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl border-2 border-blue-200 shadow-sm">
            <p className="text-5xl font-bold text-blue-600 mb-2">{testResult.correct || 0}/{testResult.total || 0}</p>
            <p className="text-sm text-blue-800 font-semibold uppercase tracking-wide">Correct Answers</p>
          </div>
        </div>

        <div className="bg-gradient-to-r from-purple-50 to-indigo-50 rounded-xl p-6 mb-8 border border-purple-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-purple-700 font-medium uppercase tracking-wide">Marks Obtained</p>
              <p className="text-3xl font-bold text-purple-900">{testResult.scored_marks} / {testResult.total_marks}</p>
            </div>
            <div className="text-right">
              <p className="text-sm text-purple-700 font-medium uppercase tracking-wide">Percentage</p>
              <p className="text-3xl font-bold text-purple-900">{testResult.percentage || '0%'}</p>
            </div>
          </div>
        </div>

        <button
          onClick={handleBackToTests}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-6 py-4 rounded-xl hover:from-blue-700 hover:to-indigo-700 transition-all shadow-lg hover:shadow-xl font-semibold text-lg"
        >
          Back to Tests
        </button>
      </div>
    );
  }

  const TestCard = ({ test, status }) => {
    const now = new Date();
    const startTime = new Date(test.start_time);
    const endTime = new Date(test.end_time);
    const timeUntilStart = startTime - now;
    const timeUntilEnd = endTime - now;

    const getStatusBadge = () => {
      if (status === 'live') {
        const minutesLeft = Math.floor(timeUntilEnd / 60000);
        return (
          <span className="flex items-center gap-1 bg-green-500 text-white px-3 py-1.5 rounded-full text-xs font-bold animate-pulse shadow-lg">
            <span className="w-2 h-2 bg-white rounded-full animate-ping"></span>
            LIVE • {minutesLeft}m left
          </span>
        );
      } else if (status === 'upcoming') {
        const hoursUntil = Math.floor(timeUntilStart / 3600000);
        const minutesUntil = Math.floor((timeUntilStart % 3600000) / 60000);
        return (
          <span className="bg-blue-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-md">
            Starts in {hoursUntil}h {minutesUntil}m
          </span>
        );
      } else if (test.attended) {
        return (
          <span className="flex items-center gap-1 bg-green-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-md">
            <CheckCircle className="w-3.5 h-3.5" />
            Completed
          </span>
        );
      } else {
        return (
          <span className="flex items-center gap-1 bg-red-500 text-white px-3 py-1.5 rounded-full text-xs font-bold shadow-md">
            <XCircle className="w-3.5 h-3.5" />
            Missed
          </span>
        );
      }
    };

    const cardStyle = status === 'live' 
      ? 'bg-gradient-to-br from-green-50 to-emerald-50 border-2 border-green-400 shadow-xl'
      : status === 'upcoming'
      ? 'bg-gradient-to-br from-blue-50 to-indigo-50 border-2 border-blue-200 shadow-lg'
      : 'bg-white border-2 border-gray-200 shadow-md';

    return (
      <div className={`${cardStyle} rounded-xl p-6 hover:shadow-2xl transition-all duration-300`}>
        <div className="flex justify-between items-start mb-4">
          <div className="flex-1 mr-4">
            <div className="flex items-center gap-3 mb-3 flex-wrap">
              <h4 className="font-bold text-gray-900 text-lg">{test.title}</h4>
              {getStatusBadge()}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm mb-3">
              <div className="flex items-center gap-2 text-gray-700">
                <Clock className="w-4 h-4 text-gray-500" />
                <span className="font-medium">{test.duration_minutes} minutes</span>
              </div>
              <div className="flex items-center gap-2 text-gray-700">
                <Calendar className="w-4 h-4 text-gray-500" />
                <span className="font-medium">{new Date(test.start_time).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="space-y-1 text-xs text-gray-600 bg-white bg-opacity-60 rounded-lg p-3">
              <p><span className="font-semibold">Starts:</span> {new Date(test.start_time).toLocaleString()}</p>
              <p><span className="font-semibold">Ends:</span> {new Date(test.end_time).toLocaleString()}</p>
            </div>
            {test.attended && test.score !== null && test.score !== undefined && parseFloat(test.score) >= 0 && (
              <div className="mt-4 inline-flex items-center gap-3 bg-white px-4 py-2.5 rounded-lg border-2 border-green-200 shadow-sm">
                <TrendingUp className="w-5 h-5 text-green-600" />
                <div>
                  <span className="text-xs font-semibold text-gray-600 block">Your Score</span>
                  <span className="text-2xl font-bold text-green-600">{parseFloat(test.score).toFixed(2)}/100</span>
                </div>
              </div>
            )}
          </div>
          <div className="flex flex-col gap-2">
            {status === 'live' && isStudent && !test.attended && (
              <button
                onClick={() => handleStartTest(test)}
                className="ml-3 px-8 py-3 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-xl font-bold hover:from-green-700 hover:to-emerald-700 shadow-xl hover:shadow-2xl transition-all whitespace-nowrap text-base"
              >
                Start Test
              </button>
            )}
            {/* Export button for completed tests (Admin/Staff/Dept Head only) */}
            {status === 'past' && canExport && (
              <button
                onClick={() => handleExportTest(test)}
                disabled={exporting}
                className="ml-3 px-4 py-2 bg-gradient-to-r from-green-600 to-emerald-600 text-white rounded-lg font-medium hover:from-green-700 hover:to-emerald-700 shadow-lg hover:shadow-xl transition-all whitespace-nowrap text-sm flex items-center gap-2"
              >
                <Download className="w-4 h-4" />
                {exporting ? 'Exporting...' : 'Export'}
              </button>
            )}
          </div>
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Live Tests */}
      {tests.live && tests.live.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-5">
            <div className="w-3 h-3 bg-green-500 rounded-full animate-pulse"></div>
            <h3 className="text-2xl font-bold text-gray-900">Live Tests</h3>
            <span className="px-3 py-1 bg-green-100 text-green-800 rounded-full text-sm font-bold">
              {tests.live.length}
            </span>
          </div>
          <div className="grid gap-5">
            {tests.live.map(test => (
              <TestCard key={`live-${test.test_id}`} test={test} status="live" />
            ))}
          </div>
        </div>
      )}

      {/* Upcoming Tests */}
      {tests.upcoming && tests.upcoming.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-5">
            <Calendar className="w-6 h-6 text-blue-600" />
            <h3 className="text-2xl font-bold text-gray-900">Upcoming Tests</h3>
            <span className="px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm font-bold">
              {tests.upcoming.length}
            </span>
          </div>
          <div className="grid gap-5">
            {tests.upcoming.map(test => (
              <TestCard key={`upcoming-${test.test_id}`} test={test} status="upcoming" />
            ))}
          </div>
        </div>
      )}

      {/* Past Tests */}
      {tests.past && tests.past.length > 0 && (
        <div>
          <div className="flex items-center gap-3 mb-5">
            <Clock className="w-6 h-6 text-gray-600" />
            <h3 className="text-2xl font-bold text-gray-900">
              {isStudent ? 'Past Tests' : 'Completed Tests'}
            </h3>
            <span className="px-3 py-1 bg-gray-100 text-gray-800 rounded-full text-sm font-bold">
              {tests.past.length}
            </span>
          </div>
          <div className="grid gap-5">
            {tests.past.map(test => (
              <TestCard key={`past-${test.test_id}`} test={test} status="past" />
            ))}
          </div>
        </div>
      )}

      {/* Empty State */}
      {(!tests.upcoming || tests.upcoming.length === 0) && 
       (!tests.live || tests.live.length === 0) && 
       (!tests.past || tests.past.length === 0) && (
        <div className="text-center py-20 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl shadow-lg">
          <div className="w-28 h-28 bg-gradient-to-br from-gray-200 to-gray-300 rounded-full flex items-center justify-center mx-auto mb-6">
            <AlertTriangle className="w-14 h-14 text-gray-500" />
          </div>
          <p className="text-gray-600 text-xl font-bold mb-2">No tests available at the moment</p>
          <p className="text-gray-500 text-base">Check back later for new tests or contact your instructor</p>
        </div>
      )}
    </div>
  );
};

export default MyTests;