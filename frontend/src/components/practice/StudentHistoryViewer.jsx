import React, { useState, useEffect } from 'react';
import { Search, User, Mail, TrendingUp, X, ChevronRight } from 'lucide-react';
import { apiService } from '../../services/api';
import PracticeHistory from './PracticeHistory';

const StudentHistoryViewer = ({ subject, topic, level, onClose }) => {
  const [students, setStudents] = useState([]);
  const [filteredStudents, setFilteredStudents] = useState([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedStudent, setSelectedStudent] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    fetchStudents();
  }, []);

  useEffect(() => {
    if (searchTerm) {
      const filtered = students.filter(student =>
        student.full_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.email.toLowerCase().includes(searchTerm.toLowerCase()) ||
        student.user_id.toString().includes(searchTerm)
      );
      setFilteredStudents(filtered);
    } else {
      setFilteredStudents(students);
    }
  }, [searchTerm, students]);

  const fetchStudents = async () => {
    try {
      setLoading(true);
      setError(null);

      // Fetch all students (you'll need to create this endpoint)
      const response = await apiService.request('/admin/students');
      setStudents(response.data.students || []);
      setFilteredStudents(response.data.students || []);
    } catch (error) {
      console.error('Error fetching students:', error);
      setError('Failed to load students');
      setStudents([]);
      setFilteredStudents([]);
    } finally {
      setLoading(false);
    }
  };

  if (selectedStudent) {
    return (
      <PracticeHistory
        subject={subject}
        topic={topic}
        level={level}
        studentId={selectedStudent.user_id}
        studentInfo={selectedStudent}
        onClose={() => setSelectedStudent(null)}
        onBack={() => setSelectedStudent(null)}
      />
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-5 text-white">
          <div className="flex justify-between items-start mb-4">
            <div>
              <h3 className="text-2xl font-bold mb-1">Select Student</h3>
              <p className="text-blue-100 text-sm">
                {level.level_name} • {topic.topic_name} • {subject.subject_name}
              </p>
            </div>
            <button 
              onClick={onClose} 
              className="text-white hover:bg-white/20 rounded-lg p-2 transition-all"
            >
              <X className="w-6 h-6" />
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-blue-200 w-5 h-5" />
            <input
              type="text"
              placeholder="Search by name, email, or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 bg-white/20 border-2 border-white/30 rounded-lg text-white placeholder-blue-200 focus:bg-white/30 focus:border-white transition-all"
            />
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto p-6">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-4 border-blue-500 border-t-transparent mb-4"></div>
              <p className="text-gray-600">Loading students...</p>
            </div>
          ) : error ? (
            <div className="bg-red-50 border-2 border-red-200 rounded-lg p-8 text-center">
              <p className="text-red-700 font-medium">{error}</p>
              <button 
                onClick={fetchStudents}
                className="mt-4 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700"
              >
                Try Again
              </button>
            </div>
          ) : filteredStudents.length === 0 ? (
            <div className="text-center py-12">
              <User className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-600 text-lg">
                {searchTerm ? 'No students found matching your search' : 'No students available'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredStudents.map((student) => (
                <StudentCard
                  key={student.user_id}
                  student={student}
                  onSelect={() => setSelectedStudent(student)}
                />
              ))}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="border-t border-gray-200 px-6 py-4 bg-gray-50">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <span>
              {filteredStudents.length} student{filteredStudents.length !== 1 ? 's' : ''} 
              {searchTerm && ` matching "${searchTerm}"`}
            </span>
            <button
              onClick={onClose}
              className="text-gray-600 hover:text-gray-800 font-medium"
            >
              Cancel
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

const StudentCard = ({ student, onSelect }) => {
  return (
    <button
      onClick={onSelect}
      className="w-full bg-white border-2 border-gray-200 rounded-xl p-4 hover:border-blue-400 hover:shadow-lg transition-all text-left group"
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-4 flex-1">
          {/* Avatar */}
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-full flex items-center justify-center text-white font-bold text-lg flex-shrink-0">
            {student.full_name.charAt(0).toUpperCase()}
          </div>

          {/* Info */}
          <div className="flex-1 min-w-0">
            <h4 className="font-semibold text-gray-900 mb-1 truncate">
              {student.full_name}
            </h4>
            <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
              <div className="flex items-center space-x-1">
                <Mail className="w-3 h-3" />
                <span className="truncate">{student.email}</span>
              </div>
              <span className="text-gray-400">•</span>
              <span>ID: {student.user_id}</span>
              {student.dept_name && (
                <>
                  <span className="text-gray-400">•</span>
                  <span>{student.dept_name}</span>
                </>
              )}
            </div>
            {student.batch_year && (
              <div className="mt-1">
                <span className="bg-blue-100 text-blue-700 px-2 py-0.5 rounded text-xs font-medium">
                  Batch {student.batch_year}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Stats & Arrow */}
        <div className="flex items-center space-x-4 ml-4">
          {student.practice_score !== undefined && (
            <div className="text-right">
              <div className="flex items-center space-x-1 text-green-600">
                <TrendingUp className="w-4 h-4" />
                <span className="font-bold">{student.practice_score}</span>
              </div>
              <span className="text-xs text-gray-500">Practice Score</span>
            </div>
          )}
          
          <ChevronRight className="w-5 h-5 text-gray-400 group-hover:text-blue-600 transition-colors" />
        </div>
      </div>
    </button>
  );
};

export default StudentHistoryViewer;