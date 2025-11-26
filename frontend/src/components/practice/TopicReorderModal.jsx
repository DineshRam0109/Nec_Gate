import React, { useState } from 'react';
import { reorderTopics } from '../../services/subject';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'; // ✅ USE MAINTAINED FORK

const TopicReorderModal = ({ subject, topics, onClose, onReorder }) => {
  const [reorderedTopics, setReorderedTopics] = useState([...topics]);
  const [loading, setLoading] = useState(false);

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(reorderedTopics);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setReorderedTopics(items);
  };

  const handleSubmit = async () => {
    setLoading(true);
    try {
      const orderedIds = reorderedTopics.map(topic => topic.topic_id);
      await reorderTopics(subject.subject_id, orderedIds);
      onReorder();
      onClose();
    } catch (error) {
      alert('Error reordering topics: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Reorder Topics - {subject.subject_name}
          </h3>
        </div>

        <div className="p-6">
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="topics-droppable">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                  {reorderedTopics.map((topic, index) => (
                    <Draggable 
                      key={`topic-${topic.topic_id}`}
                      draggableId={`topic-${topic.topic_id}`} 
                      index={index}
                    >
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className="bg-gray-50 p-4 rounded-lg border flex items-center justify-between hover:bg-gray-100 transition-colors"
                        >
                          <div>
                            <span className="font-medium">{topic.topic_name}</span>
                            <span className="text-sm text-gray-500 ml-2">(ID: {topic.topic_id})</span>
                          </div>
                          <div className="flex items-center space-x-2">
                            <span className="text-sm text-gray-500">Order: {index + 1}</span>
                            <svg className="w-5 h-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8h16M4 16h16" />
                            </svg>
                          </div>
                        </div>
                      )}
                    </Draggable>
                  ))}
                  {provided.placeholder}
                </div>
              )}
            </Droppable>
          </DragDropContext>

          <div className="flex justify-end space-x-3 mt-6">
            <button
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              onClick={handleSubmit}
              disabled={loading}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Save Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default TopicReorderModal;