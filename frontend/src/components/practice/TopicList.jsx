// TopicList.jsx - FIXED: Proper access detection
import React, { useState, useEffect } from 'react';
import { 
  Search, Plus, Edit2, Lock, Unlock, Download, Trash2, 
  Users, ArrowUp, ArrowDown, ChevronLeft, AlertCircle, BookOpen, Layers 
} from 'lucide-react';
import { 
  getTopicsBySubject, 
  createTopic, 
  updateTopicName, 
  reorderTopics, 
  exportTopicBackup, 
  deleteTopicWithBackup,
  updateSubjectName,
  toggleSubjectLock,
  exportSubjectBackup,
  deleteSubjectWithBackup,
  requestSubjectAccess
} from '../../services/subject';
import { downloadBlob } from '../../utils/exportUtils';
import CreateTopicModal from './CreateTopicModal.jsx';
import SubjectCollaborators from './SubjectCollaborators.jsx';

const TopicList = ({ subject, user, onTopicSelect, onBack }) => {
  const [topics, setTopics] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCollaborators, setShowCollaborators] = useState(false);
  const [editingSubjectName, setEditingSubjectName] = useState(false);
  const [subjectName, setSubjectName] = useState(subject.subject_name);
  const [reorderMode, setReorderMode] = useState(false);

  // ✅ FIXED: Better access detection
  const isMember = Boolean(subject.canEdit);
  const isStudent = user.role === 'Student';
  const isAdmin = user.role === 'Admin';
  const isDeptHead = user.role === 'Dept Head';

  // ✅ DEBUG: Log access status
  useEffect(() => {
    console.log('🔍 TopicList Access Check:', {
      subject,
      isMember,
      canEdit: subject.canEdit,
      userRole: user.role,
      isAdmin,
      isDeptHead,
      isStudent
    });
  }, [subject, user]);

  useEffect(() => {
    fetchTopics();
  }, [subject.subject_id]);

  const fetchTopics = async () => {
    setLoading(true);
    try {
      const data = await getTopicsBySubject(subject.subject_id);
      setTopics(data.topics || []);
    } catch (error) {
      console.error('Error fetching topics:', error);
      setTopics([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredTopics = topics.filter(topic => 
    topic.topic_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    topic.topic_id.toString().includes(searchTerm)
  );

  const handleRequestAccess = async () => {
    if (window.confirm('Request access to manage this subject?')) {
      try {
        await requestSubjectAccess(subject.subject_id);
        alert('Access request sent successfully! Members will be notified.');
      } catch (error) {
        alert('Error requesting access: ' + error.message);
      }
    }
  };

  const handleUpdateSubjectName = async () => {
    if (!subjectName.trim() || subjectName === subject.subject_name) {
      setEditingSubjectName(false);
      setSubjectName(subject.subject_name);
      return;
    }

    try {
      await updateSubjectName(subject.subject_id, subjectName.trim());
      alert('Subject name updated successfully!');
      setEditingSubjectName(false);
      subject.subject_name = subjectName.trim();
    } catch (error) {
      alert('Error updating subject name: ' + error.message);
      setSubjectName(subject.subject_name);
    }
  };

  const handleToggleLock = async () => {
    const action = subject.isLocked ? 'unlock' : 'lock';
    if (window.confirm(`Are you sure you want to ${action} this subject?`)) {
      try {
        const result = await toggleSubjectLock(subject.subject_id);
        subject.isLocked = result.isLocked;
        alert(`Subject ${action}ed successfully!`);
        window.location.reload();
      } catch (error) {
        alert(`Error ${action}ing subject: ` + error.message);
      }
    }
  };

  const handleExportSubject = async () => {
    try {
      const blob = await exportSubjectBackup(subject.subject_id);
      downloadBlob(blob, `subject_${subject.subject_id}_backup.zip`);
    } catch (error) {
      alert('Error exporting subject: ' + error.message);
    }
  };

  const handleDeleteSubject = async () => {
    if (!window.confirm(`⚠️ DELETE SUBJECT "${subject.subject_name}"?\n\nThis will delete ALL topics, levels, and questions!\nA backup will be downloaded.`)) {
      return;
    }

    if (!window.confirm('Are you ABSOLUTELY sure? This cannot be undone!')) {
      return;
    }

    try {
      const blob = await deleteSubjectWithBackup(subject.subject_id);
      downloadBlob(blob, `DELETED_subject_${subject.subject_id}_backup.zip`);
      alert('Subject deleted successfully! Backup downloaded.');
      onBack();
    } catch (error) {
      alert('Error deleting subject: ' + error.message);
    }
  };

  const moveTopic = (index, direction) => {
    const newTopics = [...topics];
    const newIndex = index + direction;
    
    if (newIndex < 0 || newIndex >= newTopics.length) return;
    
    [newTopics[index], newTopics[newIndex]] = [newTopics[newIndex], newTopics[index]];
    setTopics(newTopics);
  };

  const saveTopicOrder = async () => {
    try {
      const orderedIds = topics.map(t => t.topic_id);
      await reorderTopics(subject.subject_id, orderedIds);
      alert('Topic order saved successfully!');
      setReorderMode(false);
      fetchTopics();
    } catch (error) {
      alert('Error saving topic order: ' + error.message);
      fetchTopics();
    }
  };

  const handleExportTopic = async (topicId, topicName) => {
    try {
      const blob = await exportTopicBackup(subject.subject_id, topicId);
      downloadBlob(blob, `topic_${topicId}_${topicName}_backup.zip`);
    } catch (error) {
      alert('Error exporting topic: ' + error.message);
    }
  };

  const handleDeleteTopic = async (topicId, topicName) => {
    if (!window.confirm(`Delete topic "${topicName}"? This will delete all levels and questions!`)) {
      return;
    }

    try {
      const blob = await deleteTopicWithBackup(subject.subject_id, topicId);
      downloadBlob(blob, `DELETED_topic_${topicId}_backup.zip`);
      alert('Topic deleted successfully! Backup downloaded.');
      fetchTopics();
    } catch (error) {
      alert('Error deleting topic: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-gray-600 font-medium">Loading topics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header Section */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-xl shadow-md border-2 border-blue-100 p-6">
        <button onClick={onBack} className="text-blue-600 hover:text-blue-800 font-semibold flex items-center space-x-2 mb-4 transition-colors">
          <ChevronLeft className="w-5 h-5" />
          <span>Back to Subjects</span>
        </button>

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4 flex-1">
            {editingSubjectName && isMember ? (
              <div className="flex items-center space-x-2 flex-1">
                <input
                  type="text"
                  value={subjectName}
                  onChange={(e) => setSubjectName(e.target.value)}
                  className="text-2xl font-bold border-2 border-blue-500 rounded-lg px-3 py-2 flex-1"
                  autoFocus
                  onKeyPress={(e) => e.key === 'Enter' && handleUpdateSubjectName()}
                />
                <button onClick={handleUpdateSubjectName} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 font-medium">
                  Save
                </button>
                <button onClick={() => { setEditingSubjectName(false); setSubjectName(subject.subject_name); }} className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 font-medium">
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3">
                <BookOpen className="w-8 h-8 text-indigo-600" />
                <h2 className="text-3xl font-bold text-gray-900">{subject.subject_name}</h2>
                {isMember && !isStudent && (
                  <button onClick={() => setEditingSubjectName(true)} className="text-gray-500 hover:text-blue-600 transition-colors">
                    <Edit2 className="w-5 h-5" />
                  </button>
                )}
                {subject.isLocked ? (
                  <div className="flex items-center space-x-1 bg-red-100 px-3 py-1 rounded-full">
                    <Lock className="w-4 h-4 text-red-600" />
                    <span className="text-xs font-medium text-red-700">Locked</span>
                  </div>
                ) : (
                  <div className="flex items-center space-x-1 bg-green-100 px-3 py-1 rounded-full">
                    <Unlock className="w-4 h-4 text-green-600" />
                    <span className="text-xs font-medium text-green-700">Open</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* ✅ FIXED: Action Buttons - Show based on isMember status */}
          <div className="flex items-center space-x-2">
            {/* Collaborators button - Hidden from Students */}
            {!isStudent && (
              <button
                onClick={() => setShowCollaborators(true)}
                className="flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-all shadow-md"
              >
                <Users className="w-4 h-4" />
                <span className="font-medium">Collaborators</span>
              </button>
            )}

            {/* ✅ Show Request Access ONLY if not a member */}
            {!isMember && !isStudent && (
              <button
                onClick={handleRequestAccess}
                className="flex items-center space-x-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-all shadow-md"
              >
                <AlertCircle className="w-4 h-4" />
                <span className="font-medium">Request Access</span>
              </button>
            )}

            {/* ✅ Show Management Actions ONLY if member */}
            {isMember && !isStudent && (
              <>
                <button
                  onClick={handleToggleLock}
                  className="flex items-center space-x-2 bg-yellow-600 text-white px-4 py-2 rounded-lg hover:bg-yellow-700 transition-all shadow-md"
                >
                  {subject.isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                  <span className="font-medium">{subject.isLocked ? 'Unlock' : 'Lock'}</span>
                </button>

                <button
                  onClick={handleExportSubject}
                  className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-all shadow-md"
                >
                  <Download className="w-4 h-4" />
                  <span className="font-medium">Export</span>
                </button>

                {isAdmin && (
                  <button
                    onClick={handleDeleteSubject}
                    className="flex items-center space-x-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-all shadow-md"
                  >
                    <Trash2 className="w-4 h-4" />
                    <span className="font-medium">Delete</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* Search and Create Actions */}
        <div className="flex items-center space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search topics by name or ID..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 transition-all"
            />
          </div>

          {/* ✅ FIXED: Show creation buttons ONLY for members */}
          {isMember && !isStudent && (
            <>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center space-x-2 bg-green-600 text-white px-5 py-3 rounded-lg hover:bg-green-700 font-medium transition-all shadow-md"
              >
                <Plus className="w-5 h-5" />
                <span>Add Topic</span>
              </button>

              <button
                onClick={() => reorderMode ? saveTopicOrder() : setReorderMode(true)}
                className={`flex items-center space-x-2 px-5 py-3 rounded-lg font-medium transition-all shadow-md ${
                  reorderMode ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-600 hover:bg-gray-700'
                } text-white`}
              >
                <Layers className="w-5 h-5" />
                <span>{reorderMode ? 'Save Order' : 'Reorder'}</span>
              </button>

              {reorderMode && (
                <button
                  onClick={() => { setReorderMode(false); fetchTopics(); }}
                  className="bg-red-600 text-white px-5 py-3 rounded-lg hover:bg-red-700 font-medium transition-all shadow-md"
                >
                  Cancel
                </button>
              )}
            </>
          )}
        </div>

        
      </div>

      {/* Topics Grid or Empty State */}
      {filteredTopics.length === 0 ? (
        <div className="bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border-2 border-dashed border-gray-300 p-16 text-center">
          <Layers className="w-20 h-20 text-gray-300 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 mb-2">No Topics Found</h3>
          <p className="text-gray-600 mb-6 text-lg">
            {searchTerm ? 'Try adjusting your search' : 'No topics have been created yet'}
          </p>
          {isMember && !isStudent && !searchTerm && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-lg hover:from-blue-700 hover:to-indigo-700 font-semibold transition-all shadow-lg"
            >
              <Plus className="w-5 h-5" />
              <span>Create First Topic</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredTopics.map((topic, index) => (
            <TopicCard
              key={topic.topic_id}
              topic={topic}
              index={index}
              totalTopics={filteredTopics.length}
              isMember={isMember}
              isStudent={isStudent}
              isAdmin={isAdmin}
              isDeptHead={isDeptHead}
              reorderMode={reorderMode}
              onSelect={() => onTopicSelect(topic)}
              onMoveUp={() => moveTopic(index, -1)}
              onMoveDown={() => moveTopic(index, 1)}
              onExport={() => handleExportTopic(topic.topic_id, topic.topic_name)}
              onDelete={() => handleDeleteTopic(topic.topic_id, topic.topic_name)}
            />
          ))}
        </div>
      )}

      {/* Modals */}
      {showCreateModal && (
        <CreateTopicModal
          subjectId={subject.subject_id}
          onClose={() => setShowCreateModal(false)}
          onCreate={fetchTopics}
        />
      )}

      {showCollaborators && (
        <SubjectCollaborators
          subject={subject}
          onClose={() => setShowCollaborators(false)}
          isMember={isMember}
        />
      )}
    </div>
  );
};

const TopicCard = ({ 
  topic, index, totalTopics, isMember, isStudent, isAdmin, isDeptHead,
  reorderMode, onSelect, onMoveUp, onMoveDown, onExport, onDelete 
}) => {
  return (
    <div className="bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all border-2 border-transparent hover:border-blue-300 overflow-hidden transform hover:scale-105">
      <div className="bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 p-5 text-white">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-xl font-bold mb-2">{topic.topic_name}</h3>
            <div className="flex items-center space-x-3 text-sm">
              <span className="bg-white/20 px-2 py-1 rounded">ID: {topic.topic_id}</span>
              <span className="bg-white/20 px-2 py-1 rounded">{topic.level_count || 0} Levels</span>
            </div>
          </div>
          
          {reorderMode && (
            <div className="flex flex-col space-y-1">
              <button
                onClick={onMoveUp}
                disabled={index === 0}
                className="bg-white/20 p-2 rounded hover:bg-white/30 disabled:opacity-30 transition-all"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                onClick={onMoveDown}
                disabled={index === totalTopics - 1}
                className="bg-white/20 p-2 rounded hover:bg-white/30 disabled:opacity-30 transition-all"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="p-5">
        <button
          onClick={onSelect}
          className="w-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-4 py-3 rounded-lg hover:from-blue-700 hover:to-indigo-700 font-semibold mb-3 transition-all shadow-md"
        >
          View Levels →
        </button>

        {isMember && !isStudent && (
          <div className="flex space-x-2">
            <button
              onClick={onExport}
              className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 text-sm flex items-center justify-center space-x-1 font-medium transition-all"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>

            {(isAdmin || isDeptHead) && (
              <button
                onClick={onDelete}
                className="flex-1 bg-red-100 text-red-700 px-3 py-2 rounded-lg hover:bg-red-200 text-sm flex items-center justify-center space-x-1 font-medium transition-all"
              >
                <Trash2 className="w-4 h-4" />
                <span>Delete</span>
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default TopicList;