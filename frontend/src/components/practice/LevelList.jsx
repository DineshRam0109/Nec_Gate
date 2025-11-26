import React, { useState, useEffect } from 'react';
import { 
  Search, Plus, Edit2, Lock, Unlock, Download, Trash2, 
  Users, ArrowUp, ArrowDown, ChevronLeft, AlertCircle, Target, 
  FileQuestion, Award, CheckCircle, XCircle
} from 'lucide-react';
import { 
  getLevelsByTopic,
  reorderLevels,
  exportLevelBackup,
  deleteLevelWithBackup,
  requestSubjectAccess
} from '../../services/practice';
import {  deleteTopicWithBackup,  exportTopicBackup,  updateTopicName,


} from '../../services/subject.js'
import { downloadBlob } from '../../utils/exportUtils';
import CreateLevelModal from './CreateLevelModal.jsx';
import SubjectCollaborators from './SubjectCollaborators.jsx';

const LevelList = ({ topic, subject, user, onLevelSelect, onBack }) => {
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showCollaborators, setShowCollaborators] = useState(false);
  const [editingTopicName, setEditingTopicName] = useState(false);
  const [topicName, setTopicName] = useState(topic.topic_name);
  const [reorderMode, setReorderMode] = useState(false);

  const isMember = subject.canEdit;
  const isStudent = user.role === 'Student';
  const isAdmin = user.role === 'Admin';
  const isDeptHead = user.role === 'Dept Head';
  const isStaff = user.role === 'Staff';

  useEffect(() => {
    fetchLevels();
  }, [subject.subject_id, topic.topic_id]);

  const fetchLevels = async () => {
    setLoading(true);
    try {
      const data = await getLevelsByTopic(subject.subject_id, topic.topic_id);
      setLevels(data.levels || []);
    } catch (error) {
      console.error('Error fetching levels:', error);
      setLevels([]);
    } finally {
      setLoading(false);
    }
  };

  const filteredLevels = levels.filter(level => 
    level.level_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    level.level_id.toString().includes(searchTerm)
  );

  const handleRequestAccess = async () => {
    if (window.confirm('Request access to manage this subject?')) {
      try {
        await requestSubjectAccess(subject.subject_id);
        alert('Access request sent successfully!');
      } catch (error) {
        alert('Error requesting access: ' + error.message);
      }
    }
  };

  const handleUpdateTopicName = async () => {
    if (!topicName.trim() || topicName === topic.topic_name) {
      setEditingTopicName(false);
      setTopicName(topic.topic_name);
      return;
    }

    try {
      await updateTopicName(subject.subject_id, topic.topic_id, topicName.trim());
      alert('Topic name updated successfully!');
      setEditingTopicName(false);
      topic.topic_name = topicName.trim();
    } catch (error) {
      alert('Error updating topic name: ' + error.message);
      setTopicName(topic.topic_name);
    }
  };

  const handleExportTopic = async () => {
    try {
      const blob = await exportTopicBackup(subject.subject_id, topic.topic_id);
      downloadBlob(blob, `topic_${topic.topic_id}_${topic.topic_name}_backup.zip`);
    } catch (error) {
      alert('Error exporting topic: ' + error.message);
    }
  };

  const handleDeleteTopic = async () => {
    if (!window.confirm(`⚠️ DELETE TOPIC "${topic.topic_name}"?\n\nThis will delete ALL levels and questions!`)) {
      return;
    }

    try {
      const blob = await deleteTopicWithBackup(subject.subject_id, topic.topic_id);
      downloadBlob(blob, `DELETED_topic_${topic.topic_id}_backup.zip`);
      alert('Topic deleted successfully! Backup downloaded.');
      onBack();
    } catch (error) {
      alert('Error deleting topic: ' + error.message);
    }
  };

  const moveLevel = (index, direction) => {
    const newLevels = [...levels];
    const newIndex = index + direction;
    
    if (newIndex < 0 || newIndex >= newLevels.length) return;
    
    [newLevels[index], newLevels[newIndex]] = [newLevels[newIndex], newLevels[index]];
    setLevels(newLevels);
  };

  const saveLevelOrder = async () => {
    try {
      const orderedIds = levels.map(l => l.level_id);
      await reorderLevels(subject.subject_id, topic.topic_id, orderedIds);
      alert('Level order saved successfully!');
      setReorderMode(false);
      fetchLevels();
    } catch (error) {
      alert('Error saving level order: ' + error.message);
      fetchLevels();
    }
  };

  const handleExportLevel = async (levelId, levelName) => {
    try {
      const blob = await exportLevelBackup(subject.subject_id, topic.topic_id, levelId);
      downloadBlob(blob, `level_${levelId}_${levelName}_backup.zip`);
    } catch (error) {
      alert('Error exporting level: ' + error.message);
    }
  };

  const handleDeleteLevel = async (levelId, levelName) => {
    if (!window.confirm(`Delete level "${levelName}"? This will delete all questions!`)) {
      return;
    }

    try {
      const blob = await deleteLevelWithBackup(subject.subject_id, topic.topic_id, levelId);
      downloadBlob(blob, `DELETED_level_${levelId}_backup.zip`);
      alert('Level deleted successfully! Backup downloaded.');
      fetchLevels();
    } catch (error) {
      alert('Error deleting level: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mb-4"></div>
        <p className="text-gray-600 font-medium">Loading levels...</p>
      </div>
    );
  }

  // ✅ Calculate progression stats for students
  const completedCount = isStudent ? levels.filter(l => l.isCompleted).length : 0;
  const totalCount = levels.length;
  const progressPercentage = totalCount > 0 ? (completedCount / totalCount) * 100 : 0;

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-purple-50 to-pink-50 rounded-xl shadow-md border-2 border-purple-100 p-6">
        <button onClick={onBack} className="text-purple-600 hover:text-purple-800 font-semibold flex items-center space-x-2 mb-4 transition-colors">
          <ChevronLeft className="w-5 h-5" />
          <span>Back to Topics</span>
        </button>

        <div className="flex items-center justify-between mb-6">
          <div className="flex items-center space-x-4 flex-1">
            {editingTopicName && isMember ? (
              <div className="flex items-center space-x-2 flex-1">
                <input
                  type="text"
                  value={topicName}
                  onChange={(e) => setTopicName(e.target.value)}
                  className="text-2xl font-bold border-2 border-purple-500 rounded-lg px-3 py-2 flex-1"
                  autoFocus
                  onKeyPress={(e) => e.key === 'Enter' && handleUpdateTopicName()}
                />
                <button onClick={handleUpdateTopicName} className="bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 font-medium">
                  Save
                </button>
                <button onClick={() => { setEditingTopicName(false); setTopicName(topic.topic_name); }} className="bg-gray-600 text-white px-4 py-2 rounded-lg hover:bg-gray-700 font-medium">
                  Cancel
                </button>
              </div>
            ) : (
              <div className="flex items-center space-x-3 flex-1">
                <Target className="w-8 h-8 text-purple-600" />
                <div className="flex-1">
                  <h2 className="text-3xl font-bold text-gray-900">{topic.topic_name}</h2>
                  <p className="text-sm text-gray-600">{subject.subject_name}</p>
                </div>
                {isMember && !isStudent && (
                  <button onClick={() => setEditingTopicName(true)} className="text-gray-500 hover:text-purple-600 transition-colors">
                    <Edit2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="flex items-center space-x-2">
            {!isStudent && (
              <>
                <button
                  onClick={() => setShowCollaborators(true)}
                  className="flex items-center space-x-2 bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-all shadow-md"
                >
                  <Users className="w-4 h-4" />
                  <span className="font-medium">Collaborators</span>
                </button>

                {!isMember && (
                  <button
                    onClick={handleRequestAccess}
                    className="flex items-center space-x-2 bg-orange-600 text-white px-4 py-2 rounded-lg hover:bg-orange-700 transition-all shadow-md"
                  >
                    <AlertCircle className="w-4 h-4" />
                    <span className="font-medium">Request Access</span>
                  </button>
                )}

                {isMember && (
                  <>
                    <button
                      onClick={handleExportTopic}
                      className="flex items-center space-x-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-all shadow-md"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    {(isAdmin || isDeptHead) && (
                      <button
                        onClick={handleDeleteTopic}
                        className="flex items-center space-x-2 bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700 transition-all shadow-md"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </>
                )}
              </>
            )}
          </div>
        </div>

        {/* ✅ Student Progress Bar */}
        {isStudent && totalCount > 0 && (
          <div className="mb-6 bg-white rounded-lg p-4 border-2 border-purple-200">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-semibold text-gray-700">Your Progress</span>
              <span className="text-sm font-bold text-purple-600">
                {completedCount} / {totalCount} Completed
              </span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-3 overflow-hidden">
              <div 
                className="bg-gradient-to-r from-purple-600 to-pink-600 h-full rounded-full transition-all duration-500"
                style={{ width: `${progressPercentage}%` }}
              />
            </div>
            <p className="text-xs text-gray-600 mt-2">
              {progressPercentage === 100 
                ? '🎉 Congratulations! You completed all levels!' 
                : `${(100 - progressPercentage).toFixed(0)}% remaining to complete this topic`}
            </p>
          </div>
        )}

        <div className="flex items-center space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
            <input
              type="text"
              placeholder="Search levels..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border-2 border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-purple-500 transition-all"
            />
          </div>

          {isMember && !isStudent && (
            <>
              <button
                onClick={() => setShowCreateModal(true)}
                className="flex items-center space-x-2 bg-green-600 text-white px-5 py-3 rounded-lg hover:bg-green-700 font-medium transition-all shadow-md"
              >
                <Plus className="w-5 h-5" />
                <span>Add Level</span>
              </button>

              <button
                onClick={() => reorderMode ? saveLevelOrder() : setReorderMode(true)}
                className={`flex items-center space-x-2 px-5 py-3 rounded-lg font-medium transition-all shadow-md ${
                  reorderMode ? 'bg-green-600 hover:bg-green-700' : 'bg-gray-600 hover:bg-gray-700'
                } text-white`}
              >
                <span>{reorderMode ? 'Save Order' : 'Reorder'}</span>
              </button>

              {reorderMode && (
                <button
                  onClick={() => { setReorderMode(false); fetchLevels(); }}
                  className="bg-red-600 text-white px-5 py-3 rounded-lg hover:bg-red-700 font-medium transition-all shadow-md"
                >
                  Cancel
                </button>
              )}
            </>
          )}
        </div>
      </div>

      {filteredLevels.length === 0 ? (
        <div className="bg-gradient-to-br from-gray-50 to-purple-50 rounded-xl border-2 border-dashed border-gray-300 p-16 text-center">
          <Target className="w-20 h-20 text-gray-300 mx-auto mb-4" />
          <h3 className="text-2xl font-bold text-gray-900 mb-2">No Levels Found</h3>
          <p className="text-gray-600 mb-6 text-lg">
            {searchTerm ? 'Try adjusting your search' : 'No levels created yet'}
          </p>
          {isMember && !isStudent && !searchTerm && (
            <button
              onClick={() => setShowCreateModal(true)}
              className="inline-flex items-center space-x-2 bg-gradient-to-r from-purple-600 to-pink-600 text-white px-8 py-4 rounded-lg hover:from-purple-700 hover:to-pink-700 font-semibold transition-all shadow-lg"
            >
              <Plus className="w-5 h-5" />
              <span>Create First Level</span>
            </button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredLevels.map((level, index) => (
            <LevelCard
              key={level.level_id}
              level={level}
              index={index}
              totalLevels={filteredLevels.length}
              isMember={isMember}
              isStudent={isStudent}
              isAdmin={isAdmin}
              isDeptHead={isDeptHead}
              reorderMode={reorderMode}
              onSelect={() => onLevelSelect(level)}
              onMoveUp={() => moveLevel(index, -1)}
              onMoveDown={() => moveLevel(index, 1)}
              onExport={() => handleExportLevel(level.level_id, level.level_name)}
              onDelete={() => handleDeleteLevel(level.level_id, level.level_name)}
            />
          ))}
        </div>
      )}

      {showCreateModal && (
        <CreateLevelModal
          subjectId={subject.subject_id}
          topicId={topic.topic_id}
          onClose={() => setShowCreateModal(false)}
          onCreate={fetchLevels}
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

const LevelCard = ({ 
  level, index, totalLevels, isMember, isStudent, isAdmin, isDeptHead,
  reorderMode, onSelect, onMoveUp, onMoveDown, onExport, onDelete 
}) => {
  const questionCount = level.question_count || 0;
  const thresholdPercentage = level.threshold_percentage || 60;
  const totalMarks = level.total_marks || 100;
  
  // ✅ Progression data for students
  const isAccessible = level.isAccessible !== undefined ? level.isAccessible : true;
  const isCompleted = level.isCompleted || false;
  const lockReason = level.lockReason || null;
  const isManuallyLocked = level.locked === 1;

  return (
    <div className={`bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all border-2 overflow-hidden ${
      !isAccessible && isStudent 
        ? 'border-gray-300 opacity-75' 
        : 'border-transparent hover:border-purple-300 transform hover:scale-105'
    }`}>
      <div className={`p-5 text-white relative ${
        isCompleted && isStudent
          ? 'bg-gradient-to-r from-green-500 via-emerald-500 to-teal-500'
          : !isAccessible && isStudent
          ? 'bg-gradient-to-r from-gray-400 via-gray-500 to-gray-600'
          : 'bg-gradient-to-r from-purple-500 via-pink-500 to-red-500'
      }`}>
        {/* ✅ Status Badge */}
        {isStudent && (
          <div className="absolute top-3 right-3">
            {isCompleted ? (
              <div className="flex items-center space-x-1 bg-white/90 text-green-600 backdrop-blur-sm px-3 py-1 rounded-full">
                <CheckCircle className="w-4 h-4" />
                <span className="text-xs font-bold">Completed</span>
              </div>
            ) : !isAccessible ? (
              <div className="flex items-center space-x-1 bg-white/90 text-red-600 backdrop-blur-sm px-3 py-1 rounded-full">
                <Lock className="w-4 h-4" />
                <span className="text-xs font-bold">Locked</span>
              </div>
            ) : (
              <div className="flex items-center space-x-1 bg-white/90 text-blue-600 backdrop-blur-sm px-3 py-1 rounded-full">
                <Unlock className="w-4 h-4" />
                <span className="text-xs font-bold">Available</span>
              </div>
            )}
          </div>
        )}

        <div className="flex items-start justify-between">
          <div className="flex-1">
            <h3 className="text-xl font-bold mb-2 pr-20">{level.level_name}</h3>
            <div className="flex flex-wrap items-center gap-2 text-sm">
              <span className="bg-white/20 px-2 py-1 rounded">
                Level {level.display_order || index + 1}
              </span>
              <span className="bg-white/20 px-2 py-1 rounded flex items-center space-x-1">
                <FileQuestion className="w-3 h-3" />
                <span>{questionCount} Questions</span>
              </span>
              <span className="bg-white/20 px-2 py-1 rounded flex items-center space-x-1">
                <Award className="w-3 h-3" />
                <span>{thresholdPercentage}% Pass</span>
              </span>
            </div>
          </div>
          
          {reorderMode && (
            <div className="flex flex-col space-y-1">
              <button
                onClick={onMoveUp}
                disabled={index === 0}
                className="bg-white/20 p-2 rounded hover:bg-white/30 disabled:opacity-30"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
              <button
                onClick={onMoveDown}
                disabled={index === totalLevels - 1}
                className="bg-white/20 p-2 rounded hover:bg-white/30 disabled:opacity-30"
              >
                <ArrowDown className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>

        <div className="mt-3 pt-3 border-t border-white/20">
          <div className="flex items-center justify-between text-sm">
            <span className="opacity-90">Total Marks</span>
            <span className="font-bold text-lg">{totalMarks}</span>
          </div>
        </div>
      </div>

      <div className="p-5">
        {/* ✅ Lock Reason for Students */}
        {isStudent && !isAccessible && lockReason && (
          <div className="mb-3 bg-yellow-50 border-2 border-yellow-200 rounded-lg p-3">
            <div className="flex items-start space-x-2">
              <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-yellow-800 font-medium">{lockReason}</p>
            </div>
          </div>
        )}

        <button
          onClick={onSelect}
          disabled={isStudent && !isAccessible}
          className={`w-full px-4 py-3 rounded-lg font-semibold mb-3 transition-all shadow-md ${
            isStudent && !isAccessible
              ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
              : isCompleted && isStudent
              ? 'bg-gradient-to-r from-green-600 to-emerald-600 text-white hover:from-green-700 hover:to-emerald-700'
              : 'bg-gradient-to-r from-purple-600 to-pink-600 text-white hover:from-purple-700 hover:to-pink-700'
          }`}
        >
          {isStudent && !isAccessible 
            ? '🔒 Locked' 
            : isCompleted && isStudent
            ? '✓ Practice Again'
            : 'Start Practice →'}
        </button>

        {isMember && !isStudent && (
          <div className="flex space-x-2">
            <button
              onClick={onExport}
              className="flex-1 bg-gray-100 text-gray-700 px-3 py-2 rounded-lg hover:bg-gray-200 text-sm flex items-center justify-center space-x-1 font-medium"
            >
              <Download className="w-4 h-4" />
              <span>Export</span>
            </button>

            {(isAdmin || isDeptHead) && (
              <button
                onClick={onDelete}
                className="flex-1 bg-red-100 text-red-700 px-3 py-2 rounded-lg hover:bg-red-200 text-sm flex items-center justify-center space-x-1 font-medium"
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

export default LevelList;