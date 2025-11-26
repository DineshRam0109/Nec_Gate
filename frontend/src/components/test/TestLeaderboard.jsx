import React, { useState, useEffect } from 'react';
import { getTestLeaderboard } from '../../services/test';
import LoadingSpinner from '../common/LoadingSpinner.jsx';

const TestLeaderboard = () => {
  const [testId, setTestId] = useState('');
  const [leaderboard, setLeaderboard] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    type: 'overall',
    dept_id: '',
    batch_year: ''
  });

  const fetchLeaderboard = async () => {
    if (!testId) {
      alert('Please enter a Test ID');
      return;
    }

    setLoading(true);
    try {
      const data = await getTestLeaderboard(testId, filters);
      setLeaderboard(data.data?.leaderboard || []);
    } catch (error) {
      console.error('Error fetching leaderboard:', error);
      alert('Error fetching leaderboard: ' + error.message);
      setLeaderboard([]);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow p-6">
        <h2 className="text-2xl font-bold text-gray-900 mb-6">Test Leaderboard</h2>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <input
            type="number"
            placeholder="Test ID *"
            value={testId}
            onChange={(e) => setTestId(e.target.value)}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
          />
          
          <select
            value={filters.type}
            onChange={(e) => setFilters({...filters, type: e.target.value})}
            className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
          >
            <option value="overall">Overall</option>
            <option value="department">By Department</option>
            <option value="batch">By Batch</option>
          </select>

          {filters.type === 'department' && (
            <input
              type="number"
              placeholder="Department ID"
              value={filters.dept_id}
              onChange={(e) => setFilters({...filters, dept_id: e.target.value})}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            />
          )}

          {filters.type === 'batch' && (
            <input
              type="number"
              placeholder="Batch Year"
              value={filters.batch_year}
              onChange={(e) => setFilters({...filters, batch_year: e.target.value})}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
            />
          )}

          <button
            onClick={fetchLeaderboard}
            disabled={loading || !testId}
            className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50"
          >
            {loading ? 'Loading...' : 'Load Leaderboard'}
          </button>
        </div>

        {loading && <LoadingSpinner />}

        {!loading && leaderboard.length > 0 && (
          <div className="border rounded-xl overflow-hidden">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Rank</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Department</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Batch</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Score</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Submitted</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaderboard.map((student) => (
                  <tr key={student.student_id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className={`text-lg font-bold ${
                        student.rank === 1 ? 'text-yellow-500' :
                        student.rank === 2 ? 'text-gray-400' :
                        student.rank === 3 ? 'text-orange-500' :
                        'text-gray-600'
                      }`}>
                        #{student.rank}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-medium text-gray-900">{student.name}</p>
                        <p className="text-sm text-gray-500">ID: {student.student_id}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {student.department}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {student.batch_year}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-lg font-bold text-green-600">
                        {student.score}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      {new Date(student.submitted_at).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!loading && leaderboard.length === 0 && testId && (
          <div className="text-center py-12">
            <p className="text-gray-500 text-lg">No leaderboard data found for this test</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default TestLeaderboard;