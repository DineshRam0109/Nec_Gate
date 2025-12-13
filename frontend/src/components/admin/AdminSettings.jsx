import React, { useState, useEffect } from 'react';
import { Users, UserPlus, Upload, Trash2, Edit, X, AlertCircle, CheckCircle, Building, Search, ArrowUpDown, RefreshCw } from 'lucide-react';

const API_BASE = '/api/v1/admin';

const AdminSettings = () => {
  const [activeTab, setActiveTab] = useState('students');
  const [participants, setParticipants] = useState([]);
  const [filteredParticipants, setFilteredParticipants] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [success, setSuccess] = useState(null);
  const [showModal, setShowModal] = useState(false);
  const [modalType, setModalType] = useState('');
  const [selectedUser, setSelectedUser] = useState(null);
  const [formData, setFormData] = useState({});
  const [departments, setDepartments] = useState([]);
  const [tutors, setTutors] = useState([]);
  const [bulkFile, setBulkFile] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [sortConfig, setSortConfig] = useState({ key: 'full_name', direction: 'asc' });

  const tabs = [
    { id: 'students', label: 'Students', icon: Users },
    { id: 'staff', label: 'Staff', icon: Users },
    { id: 'departments', label: 'Departments', icon: Building },
    { id: 'admins', label: 'Admins', icon: Users }
  ];

  useEffect(() => {
    fetchParticipants();
    fetchDepartments();
    fetchTutors();
  }, [activeTab]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [participants, searchTerm, sortConfig]);

  const applyFiltersAndSort = () => {
    let filtered = [...participants];

    if (searchTerm) {
      filtered = filtered.filter(user =>
        user.full_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.email?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        user.dept_name?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (sortConfig.key) {
      filtered.sort((a, b) => {
        const aVal = a[sortConfig.key] || '';
        const bVal = b[sortConfig.key] || '';
        
        if (typeof aVal === 'string') {
          return sortConfig.direction === 'asc' 
            ? aVal.localeCompare(bVal)
            : bVal.localeCompare(aVal);
        }
        
        return sortConfig.direction === 'asc' 
          ? aVal - bVal
          : bVal - aVal;
      });
    }

    setFilteredParticipants(filtered);
  };

  const handleSort = (key) => {
    setSortConfig({
      key,
      direction: sortConfig.key === key && sortConfig.direction === 'asc' ? 'desc' : 'asc'
    });
  };

  const resetFilters = () => {
    setSearchTerm('');
    setSortConfig({ key: 'full_name', direction: 'asc' });
  };

  const fetchParticipants = async () => {
    setLoading(true);
    setError(null);
    try {
      const roleMap = {
        students: 'Student',
        staff: 'Staff',
        departments: 'Dept Head',
        admins: 'Admin'
      };
      
      const params = new URLSearchParams({ role: roleMap[activeTab] });
      const response = await fetch(`${API_BASE}/participants?${params}`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      
      if (!response.ok) throw new Error('Failed to fetch data');
      
      const data = await response.json();
      setParticipants(data.data.participants || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
  try {
    const response = await fetch(`${API_BASE}/departments/list`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    
    if (!response.ok) throw new Error('Failed to fetch departments');
    
    const data = await response.json();
    setDepartments(data.data.departments || []);
    // console.log('Departments loaded:', data.data.departments);
  } catch (err) {
    console.error('Failed to fetch departments:', err);
    setError('Failed to load departments');
  }
};

  const fetchTutors = async () => {
    try {
      const response = await fetch(`${API_BASE}/participants?role=Staff&isTutor=true`, {
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      const data = await response.json();
      setTutors(data.data.participants || []);
    } catch (err) {
      console.error('Failed to fetch tutors', err);
    }
  };

  const handleAddUser = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const endpoint = activeTab === 'students' ? 'students' : 
                      activeTab === 'staff' ? 'staff' :
                      activeTab === 'departments' ? 'departments' : 'admins';
      
      let payload;
      if (activeTab === 'departments') {
        payload = {
          dept_name: formData.dept_name,
          dept_code: formData.dept_code,
          head_name: formData.full_name,
          head_email: formData.email,
          head_phone: formData.phone_number
        };
      } else if (activeTab === 'students') {
        payload = {
          full_name: formData.full_name,
          email: formData.email,
          phone_number: formData.phone_number,
          dept_id: parseInt(formData.dept_id),
          batch_year: parseInt(formData.batch_year),
          tutor_id: formData.tutor_id ? parseInt(formData.tutor_id) : null
        };
      } else if (activeTab === 'staff') {
        payload = {
          full_name: formData.full_name,
          email: formData.email,
          phone_number: formData.phone_number,
          dept_id: parseInt(formData.dept_id),
          designation: formData.designation
        };
      } else {
        payload = {
          full_name: formData.full_name,
          email: formData.email,
          phone_number: formData.phone_number
        };
      }
      console.log(payload);
      const response = await fetch(`${API_BASE}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.message || 'Failed to add user');
      
      setSuccess(`User created! Email: ${data.credentials.email}, Password: ${data.credentials.password}`);
      setShowModal(false);
      setFormData({});
      fetchParticipants();
      if (activeTab === 'departments') {
        fetchDepartments();
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleBulkUpload = async () => {
    if (!bulkFile) {
      setError('Please select a file');
      return;
    }
    
    setLoading(true);
    setError(null);
    
    try {
      const text = await bulkFile.text();
      const rows = text.split('\n').slice(1);
      
      const users = rows.filter(row => row.trim()).map(row => {
        const [full_name, email, phone_number, dept_id, extra] = row.split(',').map(s => s.trim());
        return activeTab === 'students' 
          ? { 
              full_name, 
              email, 
              phone_number, 
              dept_id: parseInt(dept_id), 
              batch_year: parseInt(extra),
              extra: { dept_id: parseInt(dept_id), batch_year: parseInt(extra) } 
            }
          : { 
              full_name, 
              email, 
              phone_number, 
              dept_id: parseInt(dept_id), 
              designation: extra,
              extra: { dept_id: parseInt(dept_id), designation: extra } 
            };
      });
      
      const endpoint = activeTab === 'students' ? 'students/bulk' : 'staff/bulk';
      
      const response = await fetch(`${API_BASE}/${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(users)
      });
      
      const data = await response.json();
      console.log(data);
      if (!response.ok) throw new Error(data.message || 'Bulk upload failed');
      
      setSuccess(`${data.summary.success} users added successfully. ${data.summary.duplicates} duplicates skipped.`);
      setShowModal(false);
      setBulkFile(null);
      fetchParticipants();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateUser = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const payload = {
        full_name: formData.full_name,
        email: formData.email,
        phone_number: formData.phone_number || null
      };

      // Add role-specific fields with proper conversion
      if (activeTab === 'students') {
        payload.dept_id = formData.dept_id ? parseInt(formData.dept_id) : null;
        payload.batch_year = formData.batch_year ? parseInt(formData.batch_year) : null;
        payload.tutor_id = formData.tutor_id ? parseInt(formData.tutor_id) : null;
      } else if (activeTab === 'staff') {
        payload.dept_id = formData.dept_id ? parseInt(formData.dept_id) : null;
        payload.designation = formData.designation || null;
      }

      const response = await fetch(`${API_BASE}/participants/${selectedUser.user_id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('token')}`
        },
        body: JSON.stringify(payload)
      });
      
      const data = await response.json();
      
      if (!response.ok) throw new Error(data.message || 'Failed to update user');
      
      setSuccess('User updated successfully!');
      setShowModal(false);
      setFormData({});
      setSelectedUser(null);
      fetchParticipants();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteUser = async () => {
    setLoading(true);
    setError(null);
    
    try {
      const response = await fetch(`${API_BASE}/participants/${selectedUser.user_id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
      });
      
      if (!response.ok) throw new Error('Failed to delete user');
      
      setSuccess('User deleted successfully!');
      setShowModal(false);
      setSelectedUser(null);
      fetchParticipants();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const openEditModal = async (user) => {
  setSelectedUser(user);
  setLoading(true);
  
  try {
    // Fetch full editable data including dropdowns
    const response = await fetch(`${API_BASE}/participants/${user.user_id}/edit`, {
      headers: { 'Authorization': `Bearer ${localStorage.getItem('token')}` }
    });
    
    if (!response.ok) throw new Error('Failed to fetch user details');
    
    const data = await response.json();
    const participant = data.data.participant;
    const dropdowns = data.data.dropdowns;
    
    // Update departments and tutors if provided
    if (dropdowns.departments) {
      setDepartments(dropdowns.departments);
    }
    if (dropdowns.tutors) {
      setTutors(dropdowns.tutors);
    }
    
    // Set form data with proper string conversion for select elements
    setFormData({
      full_name: participant.full_name || '',
      email: participant.email || '',
      phone_number: participant.phone_number || '',
      dept_id: participant.dept_id ? String(participant.dept_id) : '',
      batch_year: participant.batch_year || '',
      tutor_id: participant.tutor_id ? String(participant.tutor_id) : '',
      designation: participant.designation || '',
      dept_name: participant.dept_name || '',
      dept_code: participant.dept_code || ''
    });
    
    setModalType('edit');
    setShowModal(true);
  } catch (err) {
    setError(err.message);
    console.error('Error opening edit modal:', err);
  } finally {
    setLoading(false);
  }
};


  const openAddModal = () => {
    setFormData({
      full_name: '',
      email: '',
      phone_number: '',
      dept_id: '',
      batch_year: '',
      tutor_id: '',
      designation: '',
      dept_name: '',
      dept_code: ''
    });
    setModalType('add');
    setShowModal(true);
  };

  const renderFormFields = () => {
    const isStudent = activeTab === 'students';
    const isStaff = activeTab === 'staff';
    const isDepartment = activeTab === 'departments';
    const isEditMode = modalType === 'edit';

    return (
      <div className="space-y-4">
        <input
          type="text"
          placeholder="Full Name"
          value={formData.full_name || ''}
          onChange={(e) => setFormData({...formData, full_name: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          required
        />
        
        <input
          type="email"
          placeholder="Email"
          value={formData.email || ''}
          onChange={(e) => setFormData({...formData, email: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
          disabled={isEditMode}
          required
        />
        
        <input
          type="tel"
          placeholder="Phone Number"
          value={formData.phone_number || ''}
          onChange={(e) => setFormData({...formData, phone_number: e.target.value})}
          className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
        />

        {isStudent && (
          <>
            <select
              value={formData.dept_id || ''}
              onChange={(e) => setFormData({...formData, dept_id: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
            >
              <option value="">Select Department</option>
              {departments.map(dept => (
                <option key={dept.dept_id} value={dept.dept_id}>
                  {dept.dept_name} 
                </option>
              ))}
            </select>

            <input
              type="number"
              placeholder="Batch Year (e.g., 2024)"
              value={formData.batch_year || ''}
              onChange={(e) => setFormData({...formData, batch_year: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
            />

            <select
              value={formData.tutor_id || ''}
              onChange={(e) => setFormData({...formData, tutor_id: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            >
              <option value="">Select Tutor (Optional)</option>
              {tutors.map(tutor => (
                <option key={tutor.user_id} value={tutor.user_id}>
                  {tutor.full_name} 
                </option>
              ))}
            </select>
          </>
        )}

        {isStaff && (
          <>
            <select
              value={formData.dept_id || ''}
              onChange={(e) => setFormData({...formData, dept_id: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
            >
              <option value="">Select Department</option>
              {departments.map(dept => (
                <option key={dept.dept_id} value={dept.dept_id}>
                  {dept.dept_name} ({dept.dept_code})
                </option>
              ))}
            </select>

            <input
              type="text"
              placeholder="Designation (e.g., Professor, Lecturer)"
              value={formData.designation || ''}
              onChange={(e) => setFormData({...formData, designation: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
            />
          </>
        )}

        {isDepartment && !isEditMode && (
          <>
            <input
              type="text"
              placeholder="Department Name"
              value={formData.dept_name || ''}
              onChange={(e) => setFormData({...formData, dept_name: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
            />
            
            <input
              type="text"
              placeholder="Department Code (e.g., CS)"
              value={formData.dept_code || ''}
              onChange={(e) => setFormData({...formData, dept_code: e.target.value})}
              className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
              required
            />
          </>
        )}

        {isDepartment && isEditMode && (
          <div className="text-sm text-gray-600 bg-gray-50 p-3 rounded">
            Department: {formData.dept_name} ({formData.dept_code})
            <br />
            <span className="text-xs text-gray-500">Only head information can be edited</span>
          </div>
        )}

        <div className="flex gap-2 pt-4">
          <button
            onClick={modalType === 'edit' ? handleUpdateUser : handleAddUser}
            disabled={loading}
            className="flex-1 bg-blue-600 text-white py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {loading ? 'Processing...' : modalType === 'edit' ? 'Update' : 'Create'}
          </button>
          <button
            onClick={() => { setShowModal(false); setFormData({}); setSelectedUser(null); }}
            className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg hover:bg-gray-300 transition-colors"
          >
            Cancel
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-lg shadow-lg">
          <div className="border-b border-gray-200 px-6 py-4">
            <h1 className="text-2xl font-bold text-gray-900">Admin Settings</h1>
            <p className="text-gray-600 mt-1">Manage users, departments, and system settings</p>
          </div>

          <div className="border-b border-gray-200">
            <div className="flex space-x-8 px-6">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-4 px-1 border-b-2 font-medium text-sm transition-all flex items-center gap-2 ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <tab.icon className="w-5 h-5" />
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="m-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-800">
              <AlertCircle className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1">{error}</span>
              <button onClick={() => setError(null)} className="flex-shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>
          )}

          {success && (
            <div className="m-6 p-4 bg-green-50 border border-green-200 rounded-lg flex items-center gap-2 text-green-800">
              <CheckCircle className="w-5 h-5 flex-shrink-0" />
              <span className="flex-1">{success}</span>
              <button onClick={() => setSuccess(null)} className="flex-shrink-0">
                <X className="w-5 h-5" />
              </button>
            </div>
          )}

          <div className="px-6 py-4 border-b border-gray-200">
            <div className="flex flex-wrap gap-3 items-center">
              <button
                onClick={openAddModal}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
              >
                <UserPlus className="w-5 h-5" />
                Add {activeTab === 'students' ? 'Student' : activeTab === 'staff' ? 'Staff' : activeTab === 'departments' ? 'Department' : 'Admin'}
              </button>
              
              {(activeTab === 'students' || activeTab === 'staff') && (
                <button
                  onClick={() => { setModalType('bulk'); setShowModal(true); }}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
                >
                  <Upload className="w-5 h-5" />
                  Bulk Upload
                </button>
              )}
            </div>
          </div>

          {(activeTab === 'students' || activeTab === 'staff') && (
            <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
              <div className="flex flex-wrap gap-3 items-center">
                <div className="relative flex-1 min-w-[250px]">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-5 h-5 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by name, email, or department..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                </div>

                <button
                  onClick={resetFilters}
                  className="flex items-center gap-2 px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
                  title="Reset all filters"
                >
                  <RefreshCw className="w-5 h-5" />
                  Reset
                </button>

                <div className="ml-auto text-sm text-gray-600">
                  Showing {filteredParticipants.length} of {participants.length} {activeTab}
                </div>
              </div>
            </div>
          )}

          <div className="p-6">
            {loading ? (
              <div className="text-center py-12">
                <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                <p className="mt-2 text-gray-600">Loading...</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th 
                        onClick={() => handleSort('full_name')}
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          Name
                          <ArrowUpDown className="w-4 h-4" />
                          {sortConfig.key === 'full_name' && (
                            <span className="text-blue-600">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleSort('email')}
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          Email
                          <ArrowUpDown className="w-4 h-4" />
                          {sortConfig.key === 'email' && (
                            <span className="text-blue-600">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                      <th 
                        onClick={() => handleSort('dept_name')}
                        className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                      >
                        <div className="flex items-center gap-2">
                          Department
                          <ArrowUpDown className="w-4 h-4" />
                          {sortConfig.key === 'dept_name' && (
                            <span className="text-blue-600">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                          )}
                        </div>
                      </th>
                      {activeTab === 'students' && (
                        <th 
                          onClick={() => handleSort('batch_year')}
                          className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            Batch Year
                            <ArrowUpDown className="w-4 h-4" />
                            {sortConfig.key === 'batch_year' && (
                              <span className="text-blue-600">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                            )}
                          </div>
                        </th>
                      )}
                      {activeTab === 'staff' && (
                        <th 
                          onClick={() => handleSort('designation')}
                          className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider cursor-pointer hover:bg-gray-100 transition-colors"
                        >
                          <div className="flex items-center gap-2">
                            Designation
                            <ArrowUpDown className="w-4 h-4" />
                            {sortConfig.key === 'designation' && (
                              <span className="text-blue-600">{sortConfig.direction === 'asc' ? '↑' : '↓'}</span>
                            )}
                          </div>
                        </th>
                      )}
                      {activeTab === 'departments' && (
                        <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Dept Code</th>
                      )}
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {(activeTab === 'students' || activeTab === 'staff' ? filteredParticipants : participants).map((user) => (
                      <tr key={user.user_id} className="hover:bg-gray-50 transition-colors">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{user.full_name}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.email}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.dept_name || 'N/A'}</td>
                        {activeTab === 'students' && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.batch_year}</td>
                        )}
                        {activeTab === 'staff' && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.designation || 'N/A'}</td>
                        )}
                        {activeTab === 'departments' && (
                          <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{user.dept_code || 'N/A'}</td>
                        )}
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
                          <div className="flex gap-2">
                            <button
                              onClick={() => openEditModal(user)}
                              className="text-blue-600 hover:text-blue-900 transition-colors"
                              title="Edit"
                            >
                              <Edit className="w-5 h-5" />
                            </button>
                            <button
                              onClick={() => { setSelectedUser(user); setModalType('delete'); setShowModal(true); }}
                              className="text-red-600 hover:text-red-900 transition-colors"
                              title="Delete"
                            >
                              <Trash2 className="w-5 h-5" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                
                {((activeTab === 'students' || activeTab === 'staff') ? filteredParticipants : participants).length === 0 && (
                  <div className="text-center py-12 text-gray-500">
                    {searchTerm ? (
                      <div>
                        <p className="text-lg font-medium mb-2">No results found</p>
                        <p className="text-sm">Try adjusting your search term</p>
                      </div>
                    ) : (
                      `No ${activeTab} found. Click "Add" to create one.`
                    )}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg p-6 max-w-md w-full max-h-[90vh] overflow-y-auto">
            <h2 className="text-xl font-bold mb-4">
              {modalType === 'add' && `Add ${activeTab === 'students' ? 'Student' : activeTab === 'staff' ? 'Staff' : activeTab === 'departments' ? 'Department' : 'Admin'}`}
              {modalType === 'edit' && `Edit ${selectedUser?.full_name}`}
              {modalType === 'bulk' && `Bulk Upload ${activeTab}`}
              {modalType === 'delete' && `Delete ${selectedUser?.full_name}`}
            </h2>

            {modalType === 'delete' ? (
              <div>
                <p className="text-gray-600 mb-4">Are you sure you want to delete this user? This action cannot be undone.</p>
                <div className="flex gap-2">
                  <button
                    onClick={handleDeleteUser}
                    disabled={loading}
                    className="flex-1 bg-red-600 text-white py-2 rounded-lg hover:bg-red-700 disabled:opacity-50 transition-colors"
                  >
                    {loading ? 'Deleting...' : 'Delete'}
                  </button>
                  <button
                    onClick={() => { setShowModal(false); setSelectedUser(null); }}
                    className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : modalType === 'bulk' ? (
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Upload CSV File
                  </label>
                  <input
                    type="file"
                    accept=".csv"
                    onChange={(e) => setBulkFile(e.target.files[0])}
                    className="w-full px-4 py-2 border rounded-lg focus:ring-2 focus:ring-blue-500 focus:outline-none"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    CSV format: full_name, email, phone_number, dept_id, {activeTab === 'students' ? 'batch_year' : 'designation'}
                  </p>
                  <p className="text-xs text-blue-600 mt-1">
                    Example: John Doe, john@example.com, 1234567890, 1, {activeTab === 'students' ? '2024' : 'Professor'}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    onClick={handleBulkUpload}
                    disabled={loading || !bulkFile}
                    className="flex-1 bg-green-600 text-white py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                  >
                    {loading ? 'Uploading...' : 'Upload'}
                  </button>
                  <button
                    onClick={() => { setShowModal(false); setBulkFile(null); }}
                    className="flex-1 bg-gray-200 text-gray-800 py-2 rounded-lg hover:bg-gray-300 transition-colors"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            ) : (
              renderFormFields()
            )}
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminSettings;