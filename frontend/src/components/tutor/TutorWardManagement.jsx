import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { getMyTutorStudents, getUnassignedStudents, assignStudentToTutor, removeStudentFromTutor } from '../../services/tutor';
import SearchBar from '../common/SearchBar.jsx';
import LoadingSpinner from '../common/LoadingSpinner.jsx';

const TutorWardManagement = () => {
  const { user } = useContext(AuthContext);
  const [myStudents, setMyStudents] = useState([]);
  const [unassignedStudents, setUnassignedStudents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('myStudents');
  const [filters, setFilters] = useState({
    batchYear: '',
    deptId: ''
  });

  useEffect(() => {
    fetchMyStudents();
  }, []);

  const fetchMyStudents = async () => {
    try {
      const data = await getMyTutorStudents();
      setMyStudents(data.data.students);
    } catch (error) {
      console.error('Error fetching my students:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchUnassignedStudents = async () => {
    try {
      if (!filters.batchYear || !filters.deptId) {
        alert('Please select both batch year and department');
        return;
      }
      const data = await getUnassignedStudents(filters.batchYear, filters.deptId);
      setUnassignedStudents(data.data.students);
    } catch (error) {
      console.error('Error fetching unassigned students:', error);
    }
  };

  const handleAssignStudent = async (studentId) => {
    try {
      await assignStudentToTutor(studentId);
      fetchMyStudents();
      fetchUnassignedStudents();
      alert('Student assigned successfully');
    } catch (error) {
      alert('Error assigning student: ' + error.message);
    }
  };

  const handleRemoveStudent = async (studentId) => {
    if (!window.confirm('Are you sure you want to remove this student from your ward?')) return;
    
    try {
      await removeStudentFromTutor(studentId);
      fetchMyStudents();
      alert('Student removed successfully');
    } catch (error) {
      alert('Error removing student: ' + error.message);
    }
  };

  if (loading) return <LoadingSpinner />;

  return (
    <div className="space-y-6">
      <h2 className="text-2xl font-bold text-gray-900">Tutor Ward Management</h2>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          <button
            onClick={() => setActiveTab('myStudents')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'myStudents'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            My Students ({myStudents.length})
          </button>
          <button
            onClick={() => setActiveTab('assignStudents')}
            className={`py-4 px-1 border-b-2 font-medium text-sm ${
              activeTab === 'assignStudents'
                ? 'border-blue-500 text-blue-600'
                : 'border-transparent text-gray-500 hover:text-gray-700'
            }`}
          >
            Assign New Students
          </button>
        </nav>
      </div>

      {/* My Students Tab */}
      {activeTab === 'myStudents' && (
        <div className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-medium text-gray-900">My Current Students</h3>
            <span className="text-sm text-gray-500">
              Total: {myStudents.length} students
            </span>
          </div>

          {myStudents.length === 0 ? (
            <div className="text-center py-12 bg-white rounded-lg shadow">
              <p className="text-gray-500 text-lg">No students assigned to you yet</p>
              <p className="text-gray-400 text-sm mt-2">
                Go to the "Assign New Students" tab to add students to your ward
              </p>
            </div>
          ) : (
            <div className="bg-white rounded-lg shadow border">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Student ID
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Name
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Email
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Batch Year
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Department
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Actions
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {myStudents.map((student) => (
                      <tr key={student.student_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                          {student.student_id}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {student.full_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {student.email}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {student.batch_year}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                          {student.dept_name}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <button
                            onClick={() => handleRemoveStudent(student.student_id)}
                            className="text-red-600 hover:text-red-900"
                          >
                            Remove
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Assign Students Tab */}
      {activeTab === 'assignStudents' && (
        <div className="space-y-6">
          <div className="bg-white p-4 rounded-lg shadow border">
            <h3 className="text-lg font-medium text-gray-900 mb-4">Find Unassigned Students</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Batch Year</label>
                <input
                  type="number"
                  value={filters.batchYear}
                  onChange={(e) => setFilters({...filters, batchYear: e.target.value})}
                  placeholder="e.g., 2024"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Department ID</label>
                <input
                  type="number"
                  value={filters.deptId}
                  onChange={(e) => setFilters({...filters, deptId: e.target.value})}
                  placeholder="Department ID"
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div className="flex items-end">
                <button
                  onClick={fetchUnassignedStudents}
                  className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 w-full"
                >
                  Search Students
                </button>
              </div>
            </div>
          </div>

          {unassignedStudents.length > 0 && (
            <div>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Unassigned Students ({unassignedStudents.length})
              </h3>
              <div className="bg-white rounded-lg shadow border">
                <div className="overflow-x-auto">
                  <table className="min-w-full divide-y divide-gray-200">
                    <thead className="bg-gray-50">
                      <tr>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Student ID
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Name
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Email
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Batch Year
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Department
                        </th>
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                          Actions
                        </th>
                      </tr>
                    </thead>
                    <tbody className="bg-white divide-y divide-gray-200">
                      {unassignedStudents.map((student) => (
                        <tr key={student.student_id} className="hover:bg-gray-50">
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                            {student.student_id}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                            {student.full_name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {student.email}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {student.batch_year}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                            {student.dept_name}
                          </td>
                          <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                            <button
                              onClick={() => handleAssignStudent(student.student_id)}
                              className="bg-green-600 text-white px-3 py-1 rounded text-sm hover:bg-green-700"
                            >
                              Assign to Me
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default TutorWardManagement;
