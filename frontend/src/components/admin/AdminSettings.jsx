import React, { useState, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import ParticipantManagement from './ParticipantManagement.jsx';
import DepartmentManagement from './DepartmentManagement.jsx';
import SystemSettings from './SystemSettings.jsx';

const AdminSettings = () => {
  const { user } = useContext(AuthContext);
  const [activeTab, setActiveTab] = useState('participants');

  const tabs = [
    { id: 'participants', name: 'Participant Management', component: <ParticipantManagement /> },
    { id: 'departments', name: 'Department Management', component: <DepartmentManagement /> },
    { id: 'system', name: 'System Settings', component: <SystemSettings /> },
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8 px-6">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`py-4 px-1 border-b-2 font-medium text-sm whitespace-nowrap ${
                  activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                {tab.name}
              </button>
            ))}
          </nav>
        </div>

        <div className="p-6">
          {tabs.find(tab => tab.id === activeTab)?.component}
        </div>
      </div>
    </div>
  );
};

export default AdminSettings;
