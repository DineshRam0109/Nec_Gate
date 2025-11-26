import React, { useState, useEffect } from 'react';
import { 
  Edit2, Save, X, ChevronLeft, Download, Trash2, 
  AlertCircle, Users, Plus
} from 'lucide-react';
import { 
  getLevelQuestionsWithAnswers,
  updateLevelQuestions, 
  updateLevelName,
  exportLevelBackup,
  deleteLevelWithBackup,
  addQuestionToLevel,
  deleteQuestionFromLevel,
  requestSubjectAccess
} from '../../services/practice';
import { downloadBlob } from '../../utils/exportUtils';
import SubjectCollaborators from './SubjectCollaborators.jsx';
import ManualQuestionModal from './ManualQuestionModal.jsx';

const LevelManagement = ({ level, topic, subject, user, onBack, onUpdate }) => {
  const [questions, setQuestions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [editingLevelName, setEditingLevelName] = useState(false);
  const [levelName, setLevelName] = useState(level.level_name);
  const [thresholdPercentage, setThresholdPercentage] = useState(level.threshold_percentage || 60);
  const [showCollaborators, setShowCollaborators] = useState(false);
  const [showManualQuestionModal, setShowManualQuestionModal] = useState(false);
  const [saving, setSaving] = useState(false);

  const isMember = subject.canEdit;
  const isStudent = user.role === 'Student';
  const isAdmin = user.role === 'Admin';
  const isDeptHead = user.role === 'Dept Head';

  useEffect(() => {
    fetchQuestionsForManagement();
  }, []);

  const fetchQuestionsForManagement = async () => {
    setLoading(true);
    try {
      const data = await getLevelQuestionsWithAnswers(subject.subject_id, topic.topic_id, level.level_id);
      setQuestions(data.questions || []);
    } catch (error) {
      console.error('Error fetching questions:', error);
      setQuestions([]);
    } finally {
      setLoading(false);
    }
  };

  const handleAddQuestion = async (questionData) => {
    try {
      await addQuestionToLevel(subject.subject_id, topic.topic_id, level.level_id, questionData);
      alert('Question added successfully!');
      setShowManualQuestionModal(false);
      fetchQuestionsForManagement();
      if (onUpdate) onUpdate();
    } catch (error) {
      throw error;
    }
  };

  const handleDeleteQuestion = async (questionId) => {
    if (!window.confirm('⚠️ Delete this question? This cannot be undone.')) {
      return;
    }

    try {
      await deleteQuestionFromLevel(subject.subject_id, topic.topic_id, level.level_id, questionId);
      alert('Question deleted successfully!');
      fetchQuestionsForManagement();
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Error deleting question: ' + error.message);
    }
  };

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

  const handleUpdateLevelInfo = async () => {
    if (!levelName.trim()) {
      alert('Level name cannot be empty');
      return;
    }

    try {
      await updateLevelName(subject.subject_id, topic.topic_id, level.level_id, levelName.trim(), thresholdPercentage);
      alert('Level information updated successfully!');
      setEditingLevelName(false);
      level.level_name = levelName.trim();
      level.threshold_percentage = thresholdPercentage;
      if (onUpdate) onUpdate();
    } catch (error) {
      alert('Error updating level: ' + error.message);
    }
  };

  const startEditQuestion = (question) => {
    setEditingQuestion({
      question_id: question.question_id,
      question_text: question.question_text,
      question_type: question.question_type,
      option_a: question.options[0] || '',
      option_b: question.options[1] || '',
      option_c: question.options[2] || '',
      option_d: question.options[3] || '',
      correct_answer: question.correct_answer || '',
      marks: question.marks,
      image_url: question.image_url || ''
    });
  };

  const handleSaveQuestion = async () => {
    if (!editingQuestion.question_text.trim()) {
      alert('Question text is required');
      return;
    }

    if (!editingQuestion.correct_answer.trim()) {
      alert('Correct answer is required');
      return;
    }

    setSaving(true);
    try {
      const updatedQuestions = questions.map(q => 
        q.question_id === editingQuestion.question_id 
          ? {
              ...q,
              question_text: editingQuestion.question_text,
              options: editingQuestion.question_type !== 'NAT' 
                ? [editingQuestion.option_a, editingQuestion.option_b, editingQuestion.option_c, editingQuestion.option_d].filter(Boolean)
                : [],
              correct_answer: editingQuestion.correct_answer,
              marks: parseFloat(editingQuestion.marks),
              image_url: editingQuestion.image_url
            }
          : q
      );

      const questionsForAPI = updatedQuestions.map(q => ({
        question_id: q.question_id,
        question_text: q.question_text,
        question_type: q.question_type,
        option_a: q.options[0] || null,
        option_b: q.options[1] || null,
        option_c: q.options[2] || null,
        option_d: q.options[3] || null,
        correct_answer: q.correct_answer,
        marks: parseFloat(q.marks),
        image_url: q.image_url || null
      }));

      await updateLevelQuestions(subject.subject_id, topic.topic_id, level.level_id, questionsForAPI);
      
      setQuestions(updatedQuestions);
      setEditingQuestion(null);
      alert('Question updated successfully!');
    } catch (error) {
      alert('Error updating question: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleExportLevel = async () => {
    try {
      const blob = await exportLevelBackup(subject.subject_id, topic.topic_id, level.level_id);
      downloadBlob(blob, `level_${level.level_id}_${level.level_name}_backup.zip`);
    } catch (error) {
      alert('Error exporting level: ' + error.message);
    }
  };

  const handleDeleteLevel = async () => {
    if (!window.confirm(`⚠️ DELETE LEVEL "${level.level_name}"?\n\nThis will delete ALL questions!\nA backup will be downloaded.`)) {
      return;
    }

    try {
      const blob = await deleteLevelWithBackup(subject.subject_id, topic.topic_id, level.level_id);
      downloadBlob(blob, `DELETED_level_${level.level_id}_backup.zip`);
      alert('Level deleted successfully! Backup downloaded.');
      onBack();
    } catch (error) {
      alert('Error deleting level: ' + error.message);
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  const totalMarks = questions.reduce((sum, q) => sum + parseFloat(q.marks || 0), 0);

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-indigo-600 to-purple-600 rounded-xl shadow-lg p-6 text-white">
        <button onClick={onBack} className="flex items-center space-x-2 mb-4 hover:opacity-80 transition-opacity">
          <ChevronLeft className="w-5 h-5" />
          <span>Back</span>
        </button>

        <div className="flex items-center justify-between">
          {editingLevelName && isMember ? (
            <div className="flex-1 mr-4 space-y-3">
              <input
                type="text"
                value={levelName}
                onChange={(e) => setLevelName(e.target.value)}
                className="w-full text-2xl font-bold border-2 border-white/50 rounded px-3 py-2 bg-white/10 text-white placeholder-white/60"
              />
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-2">
                  <label className="text-sm font-medium">Pass Threshold:</label>
                  <input
                    type="number"
                    min="0"
                    max="100"
                    value={thresholdPercentage}
                    onChange={(e) => setThresholdPercentage(parseInt(e.target.value) || 0)}
                    className="w-20 px-2 py-1 border-2 border-white/50 rounded bg-white/10 text-white"
                  />
                  <span className="text-sm">%</span>
                </div>
                <button onClick={handleUpdateLevelInfo} className="bg-green-500 hover:bg-green-600 px-4 py-2 rounded-lg font-medium flex items-center space-x-1">
                  <Save className="w-4 h-4" />
                  <span>Save</span>
                </button>
                <button onClick={() => { setEditingLevelName(false); setLevelName(level.level_name); }} className="bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg font-medium">
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div className="flex-1">
              <div className="flex items-center space-x-3 mb-2">
                <h2 className="text-3xl font-bold">{level.level_name}</h2>
                {isMember && !isStudent && (
                  <button onClick={() => setEditingLevelName(true)} className="hover:bg-white/20 p-1 rounded">
                    <Edit2 className="w-5 h-5" />
                  </button>
                )}
              </div>
              <p className="text-indigo-100">{topic.topic_name} • {subject.subject_name}</p>
              <div className="flex items-center space-x-4 mt-3 text-sm">
                <span>📝 {questions.length} Questions</span>
                <span>📊 {totalMarks} Total Marks</span>
                <span>🎯 {level.threshold_percentage || 60}% Pass</span>
              </div>
            </div>
          )}

          <div className="flex items-center space-x-2">
            {!isStudent && (
              <>
                <button
                  onClick={() => setShowCollaborators(true)}
                  className="flex items-center space-x-2 bg-white/20 hover:bg-white/30 px-4 py-2 rounded-lg font-medium backdrop-blur-sm"
                >
                  <Users className="w-4 h-4" />
                  <span>Collaborators</span>
                </button>

                {isMember && (
                  <>
                    <button
                      onClick={() => setShowManualQuestionModal(true)}
                      className="flex items-center space-x-2 bg-green-500 hover:bg-green-600 px-4 py-2 rounded-lg font-medium"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Add Question</span>
                    </button>

                    <button
                      onClick={handleExportLevel}
                      className="flex items-center space-x-2 bg-blue-500 hover:bg-blue-600 px-4 py-2 rounded-lg font-medium"
                    >
                      <Download className="w-4 h-4" />
                    </button>

                    {(isAdmin || isDeptHead) && (
                      <button
                        onClick={handleDeleteLevel}
                        className="flex items-center space-x-2 bg-red-500 hover:bg-red-600 px-4 py-2 rounded-lg font-medium"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </>
                )}

                {!isMember && (
                  <button
                    onClick={handleRequestAccess}
                    className="flex items-center space-x-2 bg-orange-500 hover:bg-orange-600 px-4 py-2 rounded-lg font-medium"
                  >
                    <AlertCircle className="w-4 h-4" />
                    <span>Request Access</span>
                  </button>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      {questions.length === 0 ? (
        <div className="bg-gray-50 rounded-xl p-12 text-center">
          <h3 className="text-lg font-medium text-gray-900 mb-2">No Questions Found</h3>
          <p className="text-gray-600 mb-4">Add questions manually or upload via Excel</p>
          {isMember && (
            <button
              onClick={() => setShowManualQuestionModal(true)}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 font-medium inline-flex items-center space-x-2"
            >
              <Plus className="w-5 h-5" />
              <span>Add First Question</span>
            </button>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((question, index) => (
            <QuestionCard
              key={question.question_id}
              question={question}
              index={index}
              isEditing={editingQuestion?.question_id === question.question_id}
              editingQuestion={editingQuestion}
              setEditingQuestion={setEditingQuestion}
              onStartEdit={() => startEditQuestion(question)}
              onSave={handleSaveQuestion}
              onCancel={() => setEditingQuestion(null)}
              onDelete={() => handleDeleteQuestion(question.question_id)}
              canEdit={isMember && !isStudent}
              saving={saving}
            />
          ))}
        </div>
      )}

      {showCollaborators && (
        <SubjectCollaborators
          subject={subject}
          onClose={() => setShowCollaborators(false)}
          isMember={isMember}
        />
      )}

      {showManualQuestionModal && (
        <ManualQuestionModal
          onClose={() => setShowManualQuestionModal(false)}
          onSave={handleAddQuestion}
        />
      )}
    </div>
  );
};

const QuestionCard = ({ 
  question, index, isEditing, editingQuestion, setEditingQuestion,
  onStartEdit, onSave, onCancel, onDelete, canEdit, saving 
}) => {
  if (isEditing) {
    return (
      <div className="bg-white rounded-xl shadow-lg border-2 border-blue-500 p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-900">Editing Question {index + 1}</h3>
        </div>

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">Question Text *</label>
            <textarea
              value={editingQuestion.question_text}
              onChange={(e) => setEditingQuestion({...editingQuestion, question_text: e.target.value})}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              rows="3"
            />
          </div>

          {question.question_type !== 'NAT' && (
            <div className="grid grid-cols-2 gap-4">
              {['option_a', 'option_b', 'option_c', 'option_d'].map((opt, idx) => (
                <div key={opt}>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Option {String.fromCharCode(65 + idx)} *</label>
                  <input
                    type="text"
                    value={editingQuestion[opt]}
                    onChange={(e) => setEditingQuestion({...editingQuestion, [opt]: e.target.value})}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  />
                </div>
              ))}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Correct Answer *</label>
              <input
                type="text"
                value={editingQuestion.correct_answer}
                onChange={(e) => setEditingQuestion({...editingQuestion, correct_answer: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Marks *</label>
              <input
                type="number"
                step="0.5"
                value={editingQuestion.marks}
                onChange={(e) => setEditingQuestion({...editingQuestion, marks: e.target.value})}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg"
              />
            </div>
          </div>

          <div className="flex justify-end space-x-3 pt-4 border-t">
            <button onClick={onCancel} className="px-4 py-2 border rounded-lg hover:bg-gray-50" disabled={saving}>
              Cancel
            </button>
            <button onClick={onSave} disabled={saving} className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700">
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-md border p-6">
      <div className="flex items-start justify-between mb-4">
        <div className="flex-1">
          <div className="flex items-center space-x-3 mb-3">
            <span className="bg-blue-100 text-blue-700 font-bold px-3 py-1 rounded-full text-sm">Q{index + 1}</span>
            <span className="bg-gray-100 text-gray-700 px-3 py-1 rounded-full text-xs">{question.question_type}</span>
            <span className="bg-green-100 text-green-700 px-3 py-1 rounded-full text-xs">{question.marks} marks</span>
          </div>
          <p className="text-gray-900 text-lg font-medium mb-3">{question.question_text}</p>

          {question.question_type !== 'NAT' && question.options?.length > 0 && (
            <div className="space-y-2 ml-4">
              {question.options.map((option, optIndex) => (
                <p key={optIndex} className="text-gray-700 text-sm">
                  <span className="font-medium">{String.fromCharCode(65 + optIndex)}.</span> {option}
                </p>
              ))}
            </div>
          )}

          <div className="mt-3 pt-3 border-t">
            <p className="text-sm text-green-700 font-medium">
              ✓ Correct Answer: {question.correct_answer}
            </p>
          </div>
        </div>

        {canEdit && (
          <div className="ml-4 flex space-x-2">
            <button onClick={onStartEdit} className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700">
              <Edit2 className="w-4 h-4" />
            </button>
            <button onClick={onDelete} className="bg-red-600 text-white px-4 py-2 rounded-lg hover:bg-red-700">
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
};

export default LevelManagement;