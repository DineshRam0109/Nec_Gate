import React, { useState, useContext, useEffect } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { getSubjects } from '../../services/subject.js';

import SubjectList from './SubjectList.jsx';
import TopicList from './TopicList.jsx';
import LevelList from './LevelList.jsx';
import PracticeQuestions from './PracticeQuestions.jsx';
import PracticeHistory from './PracticeHistory.jsx';
import LevelManagement from './LevelManagement.jsx';

const PracticeSection = () => {
  const { user } = useContext(AuthContext);
  console.log(user)
  const [subjects, setSubjects] = useState({ mySubjects: [], otherSubjects: [] });
  const [selectedSubject, setSelectedSubject] = useState(null);
  const [selectedTopic, setSelectedTopic] = useState(null);
  const [selectedLevel, setSelectedLevel] = useState(null);
  const [showHistory, setShowHistory] = useState(false);
  const [showLevelManagement, setShowLevelManagement] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (user) {
      fetchSubjects();
    }
  }, [user]);

  const fetchSubjects = async () => {
    setLoading(true);
    try {
      const data = await getSubjects();
      setSubjects(data);
    } catch (error) {
      console.error('Error fetching subjects:', error);
      setSubjects({ mySubjects: [], otherSubjects: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleSubjectSelect = (subject) => {
    setSelectedSubject(subject);
    setSelectedTopic(null);
    setSelectedLevel(null);
    setShowHistory(false);
    setShowLevelManagement(false);
  };

  const handleTopicSelect = (topic) => {
    setSelectedTopic(topic);
    setSelectedLevel(null);
    setShowHistory(false);
    setShowLevelManagement(false);
  };

  const handleLevelSelect = (level) => {
    setSelectedLevel(level);
    setShowHistory(false);
    setShowLevelManagement(false);
  };

  const handleShowHistory = () => {
    console.log('hello',user)
    if (!selectedSubject || !selectedTopic || !selectedLevel) {
      alert('Invalid subject, topic, or level data');
      return;
    }
    
    if (!user?.userId) {
      alert('User information is missing');
      return;
    }

    setShowHistory(true);
  };

  const handleShowLevelManagement = () => setShowLevelManagement(true);

  const handleBackToSubjects = () => {
    setSelectedSubject(null);
    setSelectedTopic(null);
    setSelectedLevel(null);
    setShowHistory(false);
    setShowLevelManagement(false);
  };

  const handleBackToTopics = () => {
    setSelectedTopic(null);
    setSelectedLevel(null);
    setShowHistory(false);
    setShowLevelManagement(false);
  };

  const handleBackToLevels = () => {
    setSelectedLevel(null);
    setShowHistory(false);
    setShowLevelManagement(false);
  };

  if (!user) {
    return (
      <div className="flex justify-center items-center py-12">
        <p className="text-gray-600">Loading user data...</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <nav className="flex items-center space-x-2 text-sm text-gray-500">
        <button 
          onClick={handleBackToSubjects} 
          className={`hover:text-blue-600 transition-colors ${!selectedSubject ? 'text-gray-900 font-medium' : ''}`}
        >
          Subjects
        </button>
        {selectedSubject && (
          <>
            <span className="text-gray-400">/</span>
            <button 
              onClick={handleBackToTopics} 
              className={`hover:text-blue-600 transition-colors ${!selectedTopic ? 'text-gray-900 font-medium' : ''}`}
            >
              {selectedSubject.subject_name}
            </button>
          </>
        )}
        {selectedTopic && (
          <>
            <span className="text-gray-400">/</span>
            <button 
              onClick={handleBackToLevels} 
              className={`hover:text-blue-600 transition-colors ${!selectedLevel ? 'text-gray-900 font-medium' : ''}`}
            >
              {selectedTopic.topic_name}
            </button>
          </>
        )}
        {selectedLevel && (
          <>
            <span className="text-gray-400">/</span>
            <span className="text-gray-900 font-medium">{selectedLevel.level_name}</span>
          </>
        )}
      </nav>

      {/* HISTORY & MANAGEMENT BUTTONS - Only at Level view */}
      {selectedLevel && !showHistory && !showLevelManagement && (
        <div className="flex justify-end space-x-3">
          {/* History button - Only for Students */}
          {user.role === 'Student' && (
            <button
              onClick={handleShowHistory}
              className="bg-purple-600 text-white px-4 py-2 rounded-lg hover:bg-purple-700 transition-colors font-medium flex items-center space-x-2"
            >
              <span>📊</span>
              <span>View Practice History</span>
            </button>
          )}
          
         
        </div>
      )}

      {/* SUBJECT LIST */}
      {!selectedSubject && (
        <SubjectList
          subjects={subjects}
          userRole={user.role}
          onSubjectSelect={handleSubjectSelect}
          onCreateSubject={fetchSubjects}
          fetchSubjects={fetchSubjects}
        />
      )}

      {/* TOPIC LIST */}
      {selectedSubject && !selectedTopic && (
        <TopicList
          subject={selectedSubject}
          user={user}
          onTopicSelect={handleTopicSelect}
          onBack={handleBackToSubjects}
        />
      )}

      {/* LEVEL LIST */}
      {selectedTopic && !selectedLevel && (
        <LevelList
          topic={selectedTopic}
          subject={selectedSubject}
          user={user}
          onLevelSelect={handleLevelSelect}
          onBack={handleBackToTopics}
        />
      )}

      {/* PRACTICE QUESTIONS */}
      {selectedLevel && !showHistory && !showLevelManagement && (
        <PracticeQuestions 
          subject={selectedSubject}
          topic={selectedTopic}
          level={selectedLevel} 
          onBack={handleBackToLevels} 
        />
      )}

      {/* LEVEL MANAGEMENT SECTION */}
      {showLevelManagement && selectedLevel && ['Admin', 'Staff', 'Dept Head'].includes(user.role) && (
        <LevelManagement
          level={selectedLevel}
          topic={selectedTopic}
          subject={selectedSubject}
          user={user}
          onBack={() => setShowLevelManagement(false)}
          onUpdate={() => {
            setShowLevelManagement(false);
          }}
        />
      )}

      {/* HISTORY SECTION */}
      {showHistory && selectedLevel && user.role === 'Student' && (
        <PracticeHistory
          subject={selectedSubject}
          topic={selectedTopic}
          level={selectedLevel}
          onClose={() => setShowHistory(false)}
        />
      )}
    </div>
  );
};

export default PracticeSection;