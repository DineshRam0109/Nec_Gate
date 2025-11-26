import React, { useState } from 'react';
import TestTaking from './TestTaking.jsx';

const MyTests = ({ tests }) => {
  const [selectedTest, setSelectedTest] = useState(null);
  const [testResult, setTestResult] = useState(null);

  const handleStartTest = (test) => {
    const now = new Date();
    const startTime = new Date(test.start_time);
    const endTime = new Date(test.end_time);

    if (now < startTime) {
      alert('Test has not started yet');
      return;
    }

    if (now > endTime) {
      alert('Test has already ended');
      return;
    }

    if (test.attended) {
      alert('You have already attempted this test');
      return;
    }

    setSelectedTest(test);
  };

  const handleTestComplete = (result) => {
    setTestResult(result);
    setSelectedTest(null);
    // Refresh tests list
    window.location.reload();
  };

  if (selectedTest) {
    return (
      <TestTaking
        test={selectedTest}
        onComplete={handleTestComplete}
        onBack={() => setSelectedTest(null)}
      />
    );
  }

  if (testResult) {
    return (
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-green-600 mb-4">Test Submitted Successfully!</h2>
        <div className="grid grid-cols-3 gap-4">
          <div className="text-center p-4 bg-green-50 rounded-lg">
            <p className="text-2xl font-bold text-green-600">{testResult.score}</p>
            <p className="text-sm text-green-800">Score</p>
          </div>
          <div className="text-center p-4 bg-blue-50 rounded-lg">
            <p className="text-2xl font-bold text-blue-600">{testResult.correct}</p>
            <p className="text-sm text-blue-800">Correct Answers</p>
          </div>
          <div className="text-center p-4 bg-purple-50 rounded-lg">
            <p className="text-2xl font-bold text-purple-600">{testResult.total}</p>
            <p className="text-sm text-purple-800">Total Questions</p>
          </div>
        </div>
        <button
          onClick={() => setTestResult(null)}
          className="mt-6 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700"
        >
          Back to Tests
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Upcoming Tests */}
      {tests.upcoming.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Upcoming Tests</h3>
          <div className="grid gap-4">
            {tests.upcoming.map(test => (
              <div key={test.test_id} className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-medium text-blue-900">{test.test_name}</h4>
                    <p className="text-sm text-blue-700">
                      Starts: {new Date(test.start_time).toLocaleString()}
                    </p>
                  </div>
                  <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded-full text-xs font-medium">
                    Upcoming
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Live Tests */}
      {tests.live.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Live Tests</h3>
          <div className="grid gap-4">
            {tests.live.map(test => (
              <div key={test.test_id} className="bg-green-50 border border-green-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-medium text-green-900">{test.test_name}</h4>
                    <p className="text-sm text-green-700">
                      Ends: {new Date(test.end_time).toLocaleString()}
                    </p>
                  </div>
                  <button
                    onClick={() => handleStartTest(test)}
                    className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700"
                  >
                    Start Test
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Past Tests */}
      {tests.past.length > 0 && (
        <div>
          <h3 className="text-lg font-medium text-gray-900 mb-4">Past Tests</h3>
          <div className="grid gap-4">
            {tests.past.map(test => (
              <div key={test.test_id} className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <div className="flex justify-between items-center">
                  <div>
                    <h4 className="font-medium text-gray-900">{test.test_name}</h4>
                    <p className="text-sm text-gray-700">
                      Score: {test.score >= 0 ? `${test.score}/100` : 'Not attempted'}
                    </p>
                  </div>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    test.attended 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {test.attended ? 'Completed' : 'Missed'}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tests.upcoming.length === 0 && tests.live.length === 0 && tests.past.length === 0 && (
        <div className="text-center py-12">
          <p className="text-gray-500 text-lg">No tests available</p>
        </div>
      )}
    </div>
  );
};

export default MyTests;
