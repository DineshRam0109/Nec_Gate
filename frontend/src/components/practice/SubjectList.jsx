import React, { useState } from 'react';
import { Search, Plus, Lock, Unlock, Users } from 'lucide-react';
import CreateSubjectModal from './CreateSubjectModal.jsx';
import SubjectCollaborators from './SubjectCollaborators.jsx';

const SubjectList = ({ subjects, userRole, onSubjectSelect, onCreateSubject, fetchSubjects }) => {
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCollaborators, setShowCollaborators] = useState(null);
  const [justCreatedSubject, setJustCreatedSubject] = useState(null);

  // Filter subjects based on search
  const filterSubjects = (subjectList) => {
    if (!searchTerm.trim()) return subjectList;
    
    const term = searchTerm.toLowerCase();
    return subjectList.filter(sub => 
      sub.subject_name.toLowerCase().includes(term) ||
      sub.subject_id.toString().includes(term)
    );
  };

  const filteredMySubjects = filterSubjects(subjects.mySubjects || []);
  const filteredOtherSubjects = filterSubjects(subjects.otherSubjects || []);

  const handleCreateSubject = () => {
    setShowCreateModal(true);
  };

  const handleSubjectCreated = (newSubject) => {
    setJustCreatedSubject(newSubject);
    if (onCreateSubject) {
      onCreateSubject();
    }
  };

  const handleNavigateToNewSubject = (subject) => {
    setShowCreateModal(false);
    setJustCreatedSubject(null);
    
    // Wait a bit for modal to close, then navigate
    setTimeout(() => {
      onSubjectSelect(subject);
    }, 300);
  };

  const canCreateSubject = ['Admin', 'Staff', 'Dept Head'].includes(userRole);
  
  // ✅ IMPORTANT: Filter locked subjects for students only
  // Students: Only see unlocked subjects (isLocked === false)
  // Admin/Staff/Dept Head: See ALL subjects (both locked and unlocked)
  const filteredMySubjectsWithLock = userRole === 'Student' 
    ? filteredMySubjects.filter(s => !s.isLocked)
    : filteredMySubjects;
  
  const filteredOtherSubjectsWithLock = userRole === 'Student'
    ? filteredOtherSubjects.filter(s => !s.isLocked)
    : filteredOtherSubjects;

  return (
    <div className="space-y-6">
      {/* Header with Search and Create */}
      <div className="bg-white rounded-xl shadow-md p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Practice Subjects</h2>
            <p className="text-sm text-gray-600 mt-1">
              {userRole === 'Student' 
                ? 'Select a subject to start practicing' 
                : 'Manage and practice your subjects'}
            </p>
          </div>
          
          {canCreateSubject && (
            <button
              onClick={handleCreateSubject}
              className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors font-medium"
            >
              <Plus className="w-5 h-5" />
              <span>Create Subject</span>
            </button>
          )}
        </div>

        {/* Search Bar */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input
            type="text"
            placeholder="Search by subject name or ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
      </div>

      {/* My Subjects Section */}
      {filteredMySubjectsWithLock.length > 0 && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            {userRole === 'Student' ? 'Available Subjects' : 'My Subjects'}
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({filteredMySubjectsWithLock.length})
            </span>
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredMySubjectsWithLock.map((subject) => (
              <SubjectCard
                key={subject.subject_id}
                subject={subject}
                userRole={userRole}
                onSelect={() => onSubjectSelect(subject)}
                onShowCollaborators={() => setShowCollaborators(subject)}
                isNewlyCreated={justCreatedSubject?.subject_id === subject.subject_id}
              />
            ))}
          </div>
        </div>
      )}

      {/* Other Subjects Section (Only for Staff/Dept Head) */}
      {filteredOtherSubjectsWithLock.length > 0 && ['Staff', 'Dept Head'].includes(userRole) && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">
            Other Subjects
            <span className="ml-2 text-sm font-normal text-gray-500">
              ({filteredOtherSubjectsWithLock.length})
            </span>
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredOtherSubjectsWithLock.map((subject) => (
              <SubjectCard
                key={subject.subject_id}
                subject={subject}
                userRole={userRole}
                onSelect={() => onSubjectSelect(subject)}
                onShowCollaborators={() => setShowCollaborators(subject)}
                isOther={true}
              />
            ))}
          </div>
        </div>
      )}

      {/* No Results */}
      {filteredMySubjectsWithLock.length === 0 && filteredOtherSubjectsWithLock.length === 0 && (
        <div className="bg-gray-50 rounded-xl p-12 text-center">
          <div className="text-gray-400 mb-4">
            <Search className="w-16 h-16 mx-auto" />
          </div>
          {searchTerm ? (
            <>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No subjects found</h3>
              <p className="text-gray-600">Try adjusting your search term</p>
            </>
          ) : (
            <>
              <h3 className="text-lg font-medium text-gray-900 mb-2">No subjects available</h3>
              <p className="text-gray-600 mb-4">
                {canCreateSubject 
                  ? 'Create your first subject to get started' 
                  : 'No subjects have been assigned yet'}
              </p>
              {canCreateSubject && (
                <button
                  onClick={handleCreateSubject}
                  className="inline-flex items-center space-x-2 bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
                >
                  <Plus className="w-5 h-5" />
                  <span>Create First Subject</span>
                </button>
              )}
            </>
          )}
        </div>
      )}

      {/* Create Subject Modal */}
      {showCreateModal && (
        <CreateSubjectModal
          onClose={() => {
            setShowCreateModal(false);
            setJustCreatedSubject(null);
          }}
          onCreate={handleSubjectCreated}
          onNavigateToSubject={handleNavigateToNewSubject}
        />
      )}

      {/* Collaborators Modal */}
      {showCollaborators && (
        <SubjectCollaborators
          subject={showCollaborators}
          onClose={() => {
            setShowCollaborators(null);
            fetchSubjects(); // Refresh subjects after collaborator changes
          }}
          isMember={subjects.mySubjects?.some(s => s.subject_id === showCollaborators.subject_id)}
        />
      )}
    </div>
  );
};

const SubjectCard = ({ subject, userRole, onSelect, onShowCollaborators, isNewlyCreated, isOther }) => {
  const handleCardClick = () => {
    onSelect();
  };

  const handleCollaboratorsClick = (e) => {
    e.stopPropagation();
    onShowCollaborators();
  };

  return (
    <div 
      className={`bg-white rounded-xl shadow-md hover:shadow-xl transition-all cursor-pointer overflow-hidden border-2 
        ${isNewlyCreated ? 'border-green-500 ring-2 ring-green-200 animate-pulse' : 'border-transparent hover:border-blue-300'}`}
      onClick={handleCardClick}
    >
      {/* Image Section */}
      <div className="h-40 bg-gradient-to-br from-blue-500 to-purple-600 relative overflow-hidden">
        {subject.sub_image_url ? (
          <img 
            src={subject.sub_image_url} 
            alt={subject.subject_name}
            className="w-full h-full object-cover"
            onError={(e) => {
              e.target.style.display = 'none';
            }}
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center text-white text-4xl font-bold">
            {subject.subject_name.charAt(0).toUpperCase()}
          </div>
        )}
        
        {/* Status Badges */}
        <div className="absolute top-3 right-3 flex space-x-2">
          {subject.isLocked && (
            <span className="bg-red-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1">
              <Lock className="w-3 h-3" />
              <span>Locked</span>
            </span>
          )}
          {!subject.isLocked && (
            <span className="bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1">
              <Unlock className="w-3 h-3" />
              <span>Open</span>
            </span>
          )}
        </div>

        {isNewlyCreated && (
          <div className="absolute top-3 left-3">
            <span className="bg-green-500 text-white px-3 py-1 rounded-full text-xs font-bold animate-bounce">
              ✨ NEW
            </span>
          </div>
        )}
      </div>

      {/* Content Section */}
      <div className="p-4">
        <div className="flex items-start justify-between mb-2">
          <h4 className="text-lg font-bold text-gray-900 line-clamp-2">{subject.subject_name}</h4>
        </div>
        
        <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
          <span>ID: {subject.subject_id}</span>
        </div>

        {/* Action Buttons */}
        <div className="flex space-x-2">
          <button
            onClick={handleCardClick}
            className="flex-1 bg-blue-600 text-white px-3 py-2 rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium"
          >
            {userRole === 'Student' ? 'Practice' : 'Manage'}
          </button>
          
          {['Admin', 'Staff', 'Dept Head'].includes(userRole) && (
            <button
              onClick={handleCollaboratorsClick}
              className="bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 transition-colors"
              title="View Collaborators"
            >
              <Users className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Access Info */}
        <div className="mt-3 pt-3 border-t border-gray-100">
          {isOther ? (
            <span className="text-xs text-gray-500 italic">Request access to manage</span>
          ) : (
            <div className="flex items-center space-x-2">
              {subject.canEdit && (
                <span className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">Can Edit</span>
              )}
              {subject.canRecord && (
                <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">Can Practice</span>
              )}
            </div>
          )}
        </div>

        {isNewlyCreated && (
          <div className="mt-3 bg-yellow-50 border border-yellow-200 rounded-lg p-2">
            <p className="text-xs text-yellow-800 font-medium">
              ⚠️ Add topics and levels to enable practice
            </p>
          </div>
        )}
      </div>
    </div>
  );
};

export default SubjectList;