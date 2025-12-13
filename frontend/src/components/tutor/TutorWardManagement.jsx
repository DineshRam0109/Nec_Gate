// src/pages/TutorWardManagement.jsx
import React, { useState, useEffect } from 'react';
import { toast } from 'react-hot-toast';

// Base URLs
const BASE_URL = '/api/v1/tutor';
const DEPT_URL = '/api/v1/admin/departments/list';

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
};

// Global fetch wrapper with error handling and 401 redirect
const apiFetch = async (url, options = {}) => {
  const response = await fetch(url, {
    ...options,
    headers: {
      ...getAuthHeaders(),
      ...options.headers,
    },
    credentials: 'include', // Important if using httpOnly cookies
  });

  // Handle 401 globally
  if (response.status === 401) {
    toast.error('Session expired. Please login again.');
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/login';
    return;
  }

  if (!response.ok) {
    let errorMessage = 'Something went wrong';
    try {
      const errorData = await response.json();
      errorMessage = errorData.message || errorMessage;
    } catch {
      // Ignore if response is not JSON
    }
    throw new Error(errorMessage);
  }

  // Only parse JSON if response has content
  const text = await response.text();
  return text ? JSON.parse(text) : {};
};

const TutorWardManagement = () => {
  const [activeTab, setActiveTab] = useState('my-students');

  // My Students
  const [myStudents, setMyStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingMy, setLoadingMy] = useState(false);

  // Unassigned Students
  const [unassignedStudents, setUnassignedStudents] = useState([]);
  const [batchYear, setBatchYear] = useState('');
  const [deptId, setDeptId] = useState('');
  const [selectedStudents, setSelectedStudents] = useState([]);
  const [loadingUnassigned, setLoadingUnassigned] = useState(false);

  // Departments
  const [departments, setDepartments] = useState([]);
  const [loadingDepts, setLoadingDepts] = useState(true);

  // Fetch Departments
  useEffect(() => {
    const fetchDepartments = async () => {
      try {
        setLoadingDepts(true);
        const data = await apiFetch(DEPT_URL);
        console.log("karan ", data);
        setDepartments(data.data.departments || []);
      } catch (err) {
        toast.error('Failed to load departments');
        console.error(err);
      } finally {
        setLoadingDepts(false);
      }
    };
    fetchDepartments();
  }, []);

  // Fetch My Students
  const fetchMyStudents = async (page = 1, q = '') => {
    setLoadingMy(true);
    try {
      const searchPath = q ? '/search' : '';
      const params = new URLSearchParams();
      if (q) params.append('q', q);
      params.append('page', page);
      params.append('limit', '50');

      const url = `${BASE_URL}/my-students${searchPath}?${params.toString()}`;
      const data = await apiFetch(url);
      setMyStudents(data.data?.students || []);
    } catch (err) {
      toast.error(err.message || 'Failed to load your students');
    } finally {
      setLoadingMy(false);
    }
  };

  // Fetch Unassigned Students
  const fetchUnassigned = async () => {
    if (!batchYear || !deptId) {
      toast.error('Please enter batch year and select department');
      return;
    }
    setLoadingUnassigned(true);
    try {
      const params = new URLSearchParams({ batchYear, deptId });
      const url = `${BASE_URL}/unassigned?${params.toString()}`;
      const data = await apiFetch(url);
      setUnassignedStudents(data.data?.students || []);
      setSelectedStudents([]);
    } catch (err) {
      toast.error(err.message || 'Failed to load unassigned students');
    } finally {
      setLoadingUnassigned(false);
    }
  };

  // Assign Single Student
  const assignStudent = async (studentId) => {
    try {
      await apiFetch(`${BASE_URL}/assign/${studentId}`, { method: 'POST' });
      toast.success('Student assigned successfully!');
      fetchMyStudents();
      fetchUnassigned();
    } catch (err) {
      toast.error(err.message || 'Assignment failed');
    }
  };

  // Remove Student
  const removeStudent = async (studentId) => {
    if (!window.confirm('Remove this student from your ward?')) return;
    try {
      await apiFetch(`${BASE_URL}/remove/${studentId}`, { method: 'DELETE' });
      toast.success('Student removed');
      fetchMyStudents();
    } catch (err) {
      toast.error(err.message || 'Removal failed');
    }
  };

  // Bulk Assign
  const bulkAssign = async () => {
    if (selectedStudents.length === 0) {
      toast.error('Select at least one student');
      return;
    }
    try {
      await apiFetch(`${BASE_URL}/assign/bulk`, {
        method: 'POST',
        body: JSON.stringify({ studentIds: selectedStudents }),
      });
      toast.success(`${selectedStudents.length} students assigned!`);
      setSelectedStudents([]);
      fetchMyStudents();
      fetchUnassigned();
    } catch (err) {
      toast.error(err.message || 'Bulk assign failed');
    }
  };

  // Toggle selection
  const toggleSelect = (studentId) => {
    setSelectedStudents((prev) =>
      prev.includes(studentId)
        ? prev.filter((id) => id !== studentId)
        : [...prev, studentId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedStudents.length === unassignedStudents.length) {
      setSelectedStudents([]);
    } else {
      setSelectedStudents(unassignedStudents.map((s) => s.student_id));
    }
  };

  // Load my students on mount
  useEffect(() => {
    fetchMyStudents();
  }, []);

  // Debounced search
  useEffect(() => {
    const timer = setTimeout(() => {
      if (activeTab === 'my-students') {
        fetchMyStudents(1, searchQuery);
      }
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery, activeTab]);

  return (
    <div className="container mx-auto p-6 max-w-7xl">
      <h1 className="text-3xl font-bold mb-8 text-gray-800">Tutor Ward Management</h1>

      {/* Tabs */}
      <div className="flex border-b mb-6">
        <button
          onClick={() => setActiveTab('my-students')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'my-students'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          My Students ({myStudents.length})
        </button>
        <button
          onClick={() => setActiveTab('assign')}
          className={`px-6 py-3 font-medium transition-colors ${
            activeTab === 'assign'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-800'
          }`}
        >
          Assign New Students
        </button>
      </div>

      {/* My Students Tab */}
      {activeTab === 'my-students' && (
        <div>
          {loadingMy ? (
            <p className="text-gray-600">Loading your students...</p>
          ) : myStudents.length === 0 ? (
            <div className="text-center py-16 bg-gray-50 rounded-lg">
              <p className="text-xl text-gray-600">You have no assigned students yet.</p>
            </div>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {myStudents.map((student) => (
                <div
                  key={student.student_id}
                  className="bg-white p-6 rounded-lg shadow-sm border hover:shadow-md transition"
                >
                  <h3 className="font-bold text-lg">{student.full_name}</h3>
                  <p className="text-sm text-gray-600">{student.email}</p>
                  <p className="text-sm text-gray-700 mt-2">
                    {student.batch_year} • {student.dept_name || 'N/A'}
                  </p>
                  <button
                    onClick={() => removeStudent(student.student_id)}
                    className="mt-5 text-red-600 hover:text-red-800 font-medium"
                  >
                    Remove from Ward
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Assign Students Tab */}
      {activeTab === 'assign' && (
        <div>
          {/* Filters */}
          <div className="bg-white p-6 rounded-lg shadow mb-6">
            <div className="grid md:grid-cols-3 gap-6">
              <div>
                <label className="block text-sm font-semibold mb-2">Batch Year</label>
                <input
                  type="number"
                  placeholder="e.g. 2024"
                  value={batchYear}
                  onChange={(e) => setBatchYear(e.target.value)}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold mb-2">Department</label>
                <select
                  value={deptId}
                  onChange={(e) => setDeptId(e.target.value)}
                  disabled={loadingDepts}
                  className="w-full px-4 py-3 border rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-50"
                >
                 <option value="">
  {loadingDepts ? 'Loading...' : 'Select Department'}
</option>
{/* Debug log - safe in JSX */}
{departments.length === 0 && !loadingDepts && (
  <option disabled>No departments found</option>
)}
{departments.map((dept) => (
  <option key={dept.dept_id} value={dept.dept_id}>
    {dept.dept_name} ({dept.dept_code})
  </option>
))}
                </select>
              </div>

              <div className="flex items-end">
                <button
                  onClick={fetchUnassigned}
                  disabled={loadingUnassigned || !batchYear || !deptId}
                  className="w-full bg-blue-600 text-white py-3 rounded-lg font-medium hover:bg-blue-700 disabled:opacity-50"
                >
                  {loadingUnassigned ? 'Searching...' : 'Search Students'}
                </button>
              </div>
            </div>
          </div>

          {/* Bulk Actions */}
          {/* {unassignedStudents.length > 0 && (
            <div className="mb-6 flex items-center gap-4">
              <button onClick={toggleSelectAll} className="text-blue-600 underline">
                {selectedStudents.length === unassignedStudents.length ? 'Deselect' : 'Select'} All
              </button>
              <button
                onClick={bulkAssign}
                disabled={selectedStudents.length === 0}
                className="bg-green-600 text-white px-6 py-3 rounded-lg hover:bg-green-700 disabled:opacity-50"
              >
                Assign Selected ({selectedStudents.length})
              </button>
            </div>
          )} */}

          {/* Results */}
          {loadingUnassigned ? (
            <p>Loading...</p>
          ) : unassignedStudents.length === 0 ? (
            <p className="text-center py-12 text-gray-600 bg-gray-50 rounded-lg">
              {batchYear && deptId
                ? 'No unassigned students found.'
                : 'Enter batch year and select department to search.'}
            </p>
          ) : (
            <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {unassignedStudents.map((student) => (
                <div
                  key={student.student_id}
                  className={`bg-white p-6 rounded-lg shadow-sm border ${
                    selectedStudents.includes(student.student_id) ? 'ring-2 ring-blue-500' : ''
                  }`}
                >
                  <div className="flex gap-4">
                    {/* <input
                      type="checkbox"
                      checked={selectedStudents.includes(student.student_id)}
                      onChange={() => toggleSelect(student.student_id)}
                      className="mt-1"
                    /> */}
                    <div className="flex-1">
                      <h3 className="font-bold">{student.full_name}</h3>
                      <p className="text-sm text-gray-600">{student.email}</p>
                      <p className="text-sm text-gray-700 mt-2">
                        {student.batch_year} • {student.dept_name}
                      </p>
                      <button
                        onClick={() => assignStudent(student.student_id)}
                        className="mt-4 text-blue-600 font-medium"
                      >
                        Assign to Me
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TutorWardManagement;