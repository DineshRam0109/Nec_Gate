import React, { useState, useEffect } from 'react';
import { getTestLeaderboard, exportTestResults } from '../../services/test';
import { getDepartments } from '../../services/department';
import { searchTests } from '../../services/test';
import LoadingSpinner from '../common/LoadingSpinner.jsx';
import { Search, Download } from 'lucide-react';
import { AuthContext } from '../../contexts/AuthContext.jsx';

const TestLeaderboard = () => {
  const { user } = React.useContext(AuthContext);
  const [testSearchTerm, setTestSearchTerm] = useState('');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedTest, setSelectedTest] = useState(null);
  const [leaderboard, setLeaderboard] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searching, setSearching] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [filters, setFilters] = useState({
    type: 'overall',
    dept_id: '',
    batch_year: ''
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

  const handleSearchTests = async () => {
    if (!testSearchTerm) return;
    
    setSearching(true);
    try {
      const data = await searchTests({ search_term: testSearchTerm });
      setSearchResults(data.data?.tests || []);
    } catch (error) {
      console.error('Error searching tests:', error);
      setSearchResults([]);
    } finally {
      setSearching(false);
    }
  };

  const handleSelectTest = (test) => {
    setSelectedTest(test);
    setSearchResults([]);
    setTestSearchTerm(test.title);
    fetchLeaderboard(test.test_id);
  };

  const fetchLeaderboard = async (testId) => {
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

  const handleExport = async () => {
    if (!selectedTest) {
      alert('Please select a test first');
      return;
    }

    setExporting(true);
    try {
      const blob = await exportTestResults(selectedTest.test_id);
      
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Test_${selectedTest.test_id}_Results.xlsx`;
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

  const currentYear = new Date().getFullYear();
  const batchYears = [currentYear - 3, currentYear - 2, currentYear - 1, currentYear, currentYear + 1];

  const getMedalEmoji = (rank) => {
    if (rank === 1) return '🥇';
    if (rank === 2) return '🥈';
    if (rank === 3) return '🥉';
    return '';
  };

  // Check if user can export (Admin, Staff, Dept Head only)
  const canExport = ['Admin', 'Staff', 'Dept Head'].includes(user.role);

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="bg-gradient-to-r from-orange-600 to-red-600 rounded-lg shadow-lg p-4 text-white">
        <h2 className="text-xl font-bold mb-1">🏆 Test Leaderboard</h2>
        <p className="text-orange-100 text-sm">View rankings and scores for specific tests</p>
      </div>

      {/* Test Search */}
      <div className="bg-white rounded-lg shadow p-4">
        <h3 className="text-base font-semibold text-gray-900 mb-3">Search Test</h3>
        
        <div className="flex gap-2 mb-3">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input
              type="text"
              placeholder="Search by test name or ID..."
              value={testSearchTerm}
              onChange={(e) => {
                setTestSearchTerm(e.target.value);
                if (e.target.value.length >= 2) handleSearchTests();
              }}
              onKeyPress={(e) => e.key === 'Enter' && handleSearchTests()}
              className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 text-sm"
            />
          </div>
          <button
            onClick={handleSearchTests}
            disabled={searching || !testSearchTerm}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium"
          >
            {searching ? '...' : 'Search'}
          </button>
        </div>

        {/* Search Results Dropdown */}
        {searchResults.length > 0 && (
          <div className="border border-gray-200 rounded-lg max-h-48 overflow-y-auto bg-white shadow-lg">
            {searchResults.map(test => (
              <button
                key={test.test_id}
                onClick={() => handleSelectTest(test)}
                className="w-full text-left px-3 py-2 hover:bg-gray-50 border-b border-gray-100 last:border-0 transition-colors"
              >
                <div className="flex justify-between items-center">
                  <div>
                    <p className="font-medium text-gray-900 text-sm">{test.title}</p>
                    <p className="text-xs text-gray-500">ID: {test.test_id} | {test.dept_name || 'All Depts'}</p>
                  </div>
                  <span className="text-xs text-gray-400">{test.total_attempts || 0} attempts</span>
                </div>
              </button>
            ))}
          </div>
        )}

        {/* Selected Test Info */}
        {selectedTest && (
          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <div className="flex justify-between items-center">
              <div>
                <p className="font-semibold text-blue-900 text-sm">{selectedTest.title}</p>
                <p className="text-xs text-blue-700">Test ID: {selectedTest.test_id}</p>
              </div>
              {/* Only show export button for authorized users */}
              {canExport && (
                <button
                  onClick={handleExport}
                  disabled={exporting || leaderboard.length === 0}
                  className="flex items-center gap-1 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors text-xs font-medium"
                >
                  <Download className="w-3 h-3" />
                  {exporting ? 'Exporting...' : 'Export'}
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Filters */}
      {selectedTest && (
        <div className="bg-white rounded-lg shadow p-4">
          <h3 className="text-base font-semibold text-gray-900 mb-3">Filter Results</h3>
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Filter Type
              </label>
              <select
                value={filters.type}
                onChange={(e) => setFilters({...filters, type: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
              >
                <option value="overall">Overall</option>
                <option value="department">By Department</option>
                <option value="batch">By Batch</option>
              </select>
            </div>

            {filters.type === 'department' && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Department
                </label>
                <select
                  value={filters.dept_id}
                  onChange={(e) => setFilters({...filters, dept_id: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="">Select Department</option>
                  {departments.map(dept => (
                    <option key={dept.dept_id} value={dept.dept_id}>
                      {dept.dept_name}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {filters.type === 'batch' && (
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  Batch Year
                </label>
                <select
                  value={filters.batch_year}
                  onChange={(e) => setFilters({...filters, batch_year: e.target.value})}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm"
                >
                  <option value="">Select Batch</option>
                  {batchYears.map(year => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex items-end">
              <button
                onClick={() => fetchLeaderboard(selectedTest.test_id)}
                disabled={loading}
                className="w-full bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors text-sm font-medium"
              >
                {loading ? 'Loading...' : 'Apply Filters'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Leaderboard Table */}
      {loading ? (
        <div className="bg-white rounded-lg shadow p-8">
          <LoadingSpinner />
        </div>
      ) : leaderboard.length > 0 ? (
        <div className="bg-white rounded-lg shadow border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gradient-to-r from-gray-50 to-gray-100">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Rank
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Student
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Department
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Batch
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Score
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-600 uppercase tracking-wider">
                    Submitted
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {leaderboard.map((student) => (
                  <tr 
                    key={student.student_id} 
                    className={`hover:bg-gray-50 transition-colors ${
                      student.rank <= 3 ? 'bg-yellow-50' : ''
                    }`}
                  >
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-xl mr-2">{getMedalEmoji(student.rank)}</span>
                        <span className={`text-base font-bold ${
                          student.rank === 1 ? 'text-yellow-600' :
                          student.rank === 2 ? 'text-gray-500' :
                          student.rank === 3 ? 'text-orange-600' :
                          'text-gray-700'
                        }`}>
                          #{student.rank}
                        </span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div>
                        <p className="text-sm font-semibold text-gray-900">{student.name}</p>
                        <p className="text-xs text-gray-500">ID: {student.student_id}</p>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-sm text-gray-700">{student.department}</span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                        {student.batch_year}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <div className="flex items-center">
                        <span className="text-lg font-bold text-green-600 mr-1">
                          {student.score}
                        </span>
                        <span className="text-xs text-gray-500">/ 100</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className="text-xs text-gray-600">
                        {new Date(student.submitted_at).toLocaleString()}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Footer */}
          <div className="bg-gray-50 px-4 py-3 border-t border-gray-200">
            <div className="flex items-center justify-between text-sm">
              <span className="text-gray-600">
                Showing <span className="font-semibold text-gray-900">{leaderboard.length}</span> results
              </span>
              <span className="text-gray-600">
                Test ID: <span className="font-semibold text-gray-900">{selectedTest?.test_id}</span>
              </span>
            </div>
          </div>
        </div>
      ) : selectedTest && !loading ? (
        <div className="bg-white rounded-lg shadow p-12">
          <div className="text-center">
            <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-gray-500 text-base font-medium">No leaderboard data found</p>
            <p className="text-gray-400 text-sm mt-1">This test may not have any submissions yet</p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow p-12">
          <div className="text-center">
            <div className="w-20 h-20 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
              <Search className="w-10 h-10 text-blue-600" />
            </div>
            <p className="text-gray-500 text-base font-medium">Search for a test to view its leaderboard</p>
            <p className="text-gray-400 text-sm mt-1">Enter test name or ID in the search box above</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default TestLeaderboard;