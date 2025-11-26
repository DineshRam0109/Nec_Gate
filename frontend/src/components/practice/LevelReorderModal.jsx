import React, { useState, useEffect } from 'react';
import { getLevelsByTopic, reorderLevels } from '../../services/practice';
import { DragDropContext, Droppable, Draggable } from '@hello-pangea/dnd'; // ✅ USE MAINTAINED FORK

const LevelReorderModal = ({ subject, topic, onClose, onReorder }) => {
  const [levels, setLevels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchLevels();
  }, [topic]);

  const fetchLevels = async () => {
    try {
      const data = await getLevelsByTopic(subject.subject_id, topic.topic_id);
      setLevels(data.levels || []);
    } catch (error) {
      console.error('Error fetching levels:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleDragEnd = (result) => {
    if (!result.destination) return;

    const items = Array.from(levels);
    const [reorderedItem] = items.splice(result.source.index, 1);
    items.splice(result.destination.index, 0, reorderedItem);

    setLevels(items);
  };

  const handleSubmit = async () => {
    setSaving(true);
    try {
      const orderedIds = levels.map(level => level.level_id);
      await reorderLevels(subject.subject_id, topic.topic_id, orderedIds);
      onReorder();
      onClose();
    } catch (error) {
      alert('Error reordering levels: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl p-6">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mx-auto"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-2xl">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-gray-900">
            Reorder Levels - {topic.topic_name}
          </h3>
        </div>

        <div className="p-6">
          <DragDropContext onDragEnd={handleDragEnd}>
            <Droppable droppableId="levels">
              {(provided) => (
                <div {...provided.droppableProps} ref={provided.innerRef} className="space-y-2">
                  {levels.map((level, index) => (
                    <Draggable key={level.level_id} draggableId={level.level_id.toString()} index={index}>
                      {(provided) => (
                        <div
                          ref={provided.innerRef}
                          {...provided.draggableProps}
                          {...provided.dragHandleProps}
                          className="bg-gray-50 p-4 rounded-lg border flex items-center justify-between"
                        >
                          <div>
                            <span className="font-medium">{level.level_name}</span>
                            <span className="text-sm text-gray-500 ml-2">(ID: {level.level_id})</span>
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
              disabled={saving}
              className="px-4 py-2 text-sm font-medium text-white bg-blue-600 border border-transparent rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Order'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default LevelReorderModal;