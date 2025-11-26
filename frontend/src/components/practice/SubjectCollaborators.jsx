// SubjectCollaborators.jsx - FIXED with null safety and rate limit handling
import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../../contexts/AuthContext.jsx';
import { 
  getSubjectMembers, 
  acceptSubjectRequest, 
  rejectSubjectRequest, 
  removeSubjectMember, 
  leaveSubject 
} from '../../services/subject';
import { X, UserCheck, UserX, Crown, Shield, LogOut, AlertCircle } from 'lucide-react';

const SubjectCollaborators = ({ subject, onClose, isMember }) => {
  const { user } = useContext(AuthContext);
  const [members, setMembers] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const isAdmin = user.role === 'Admin';
  const isDeptHead = user.role === 'Dept Head';
  const isStaff = user.role === 'Staff';

  useEffect(() => {
    // Add delay to avoid rate limiting
    const timer = setTimeout(() => {
      fetchMembers();
    }, 300);
    
    return () => clearTimeout(timer);
  }, [subject]);

  const fetchMembers = async () => {
    try {
      setLoading(true);
      setError(null);
      const data = await getSubjectMembers(subject.subject_id);
      setMembers(data);
    } catch (error) {
      console.error('Error fetching members:', error);
      setError(error.message || 'Failed to load members');
      // Set empty data structure on error
      setMembers({ members: [], pendingRequests: [] });
    } finally {
      setLoading(false);
    }
  };

  const handleAcceptRequest = async (userId, userName) => {
    if (!window.confirm(`Accept access request from ${userName}?`)) return;
    
    try {
      await acceptSubjectRequest(subject.subject_id, userId);
      alert(`${userName} has been granted access!`);
      await new Promise(resolve => setTimeout(resolve, 300));
      fetchMembers();
    } catch (error) {
      alert('Error accepting request: ' + error.message);
    }
  };

  const handleRejectRequest = async (userId, userName) => {
    if (!window.confirm(`Reject access request from ${userName}?`)) return;
    
    try {
      await rejectSubjectRequest(subject.subject_id, userId);
      alert(`Request from ${userName} has been rejected.`);
      await new Promise(resolve => setTimeout(resolve, 300));
      fetchMembers();
    } catch (error) {
      alert('Error rejecting request: ' + error.message);
    }
  };

  const handleRemoveMember = async (userId, userName, memberRole) => {
    if (isAdmin) {
      if (memberRole === 'Admin') {
        alert('Cannot remove other admins');
        return;
      }
    } else if (isDeptHead || isStaff) {
      if (memberRole !== 'Staff') {
        alert('You can only remove Staff members');
        return;
      }
    } else {
      alert('You do not have permission to remove members');
      return;
    }

    if (!window.confirm(`⚠️ Remove ${userName} from this subject?\n\nThey will lose all access to manage this subject.`)) {
      return;
    }
    
    try {
      await removeSubjectMember(subject.subject_id, userId);
      alert(`${userName} has been removed from the subject.`);
      await new Promise(resolve => setTimeout(resolve, 300));
      fetchMembers();
    } catch (error) {
      alert('Error removing member: ' + error.message);
    }
  };

  const handleLeaveSubject = async () => {
    if (!window.confirm(`⚠️ Leave "${subject.subject_name}"?\n\nYou will lose access to manage this subject.`)) {
      return;
    }

    if (!window.confirm('Are you sure? You can request access again later.')) {
      return;
    }
    
    try {
      await leaveSubject(subject.subject_id);
      alert('You have left the subject successfully.');
      onClose();
      window.location.reload();
    } catch (error) {
      alert('Error leaving subject: ' + error.message);
    }
  };

  const canRemoveMember = (member) => {
    if (member.user_id === user.userId) return false;
    if (member.is_creator) return false;
    
    if (isAdmin) {
      return member.role !== 'Admin';
    } else if (isDeptHead || isStaff) {
      return member.role === 'Staff';
    }
    return false;
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl p-8 shadow-xl">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500 mx-auto mb-4"></div>
          <p className="text-gray-600 text-center">Loading members...</p>
        </div>
      </div>
    );
  }

  // ✅ Handle error state
  if (error && !members) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-red-600">Error Loading Members</h3>
            <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
              <X className="w-6 h-6" />
            </button>
          </div>
          
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-4">
            <div className="flex items-start">
              <AlertCircle className="w-5 h-5 text-red-600 mr-2 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm text-red-800">{error}</p>
                {error.includes('429') && (
                  <p className="text-xs text-red-700 mt-2">
                    Too many requests. Please wait a moment and try again.
                  </p>
                )}
              </div>
            </div>
          </div>

          <div className="flex space-x-3">
            <button
              onClick={fetchMembers}
              className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Retry
            </button>
            <button
              onClick={onClose}
              className="flex-1 bg-gray-200 text-gray-800 px-4 py-2 rounded-lg hover:bg-gray-300 transition-colors"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    );
  }

  // ✅ Safe null checking for members data
  const memberGroups = members?.members || [];
  const pendingRequests = members?.pendingRequests || [];

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
      <div className="bg-white rounded-2xl shadow-xl w-full max-w-4xl max-h-[90vh] overflow-y-auto">
        {/* Header */}
        <div className="px-6 py-4 border-b border-gray-200 flex justify-between items-center sticky top-0 bg-white z-10">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Subject Collaborators</h3>
            <p className="text-sm text-gray-600 mt-1">{subject.subject_name}</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          {/* Current Members */}
          <div>
            <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
              <Shield className="w-5 h-5 mr-2 text-blue-600" />
              Current Members
            </h4>
            
            {memberGroups.length > 0 ? (
              <div className="space-y-4">
                {memberGroups.map((group) => (
                  <div key={group.group} className="border border-gray-200 rounded-lg overflow-hidden">
                    <div className="bg-gray-50 px-4 py-2 border-b border-gray-200">
                      <h5 className="font-medium text-gray-700 flex items-center">
                        {group.group === 'Admins' && <Crown className="w-4 h-4 mr-2 text-yellow-600" />}
                        {group.group}
                        <span className="ml-2 text-sm text-gray-500">({group.members.length})</span>
                      </h5>
                    </div>
                    <div className="divide-y divide-gray-200">
                      {group.members.map((member) => (
                        <div key={member.user_id} className="flex items-center justify-between p-4 hover:bg-gray-50 transition-colors">
                          <div className="flex-1">
                            <div className="flex items-center space-x-2">
                              <p className="font-medium text-gray-900">{member.full_name}</p>
                              {member.is_creator && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-purple-100 text-purple-800">
                                  Creator
                                </span>
                              )}
                              {member.is_dept_head && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                                  Dept Head
                                </span>
                              )}
                              {member.user_id === user.userId && (
                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-green-100 text-green-800">
                                  You
                                </span>
                              )}
                            </div>
                            <p className="text-sm text-gray-600 mt-1">
                              {member.email} • {member.role}
                            </p>
                          </div>
                          
                          {isMember && canRemoveMember(member) && (
                            <button
                              onClick={() => handleRemoveMember(member.user_id, member.full_name, member.role)}
                              className="ml-4 flex items-center space-x-1 text-red-600 hover:text-red-800 text-sm font-medium px-3 py-1 rounded hover:bg-red-50 transition-colors"
                            >
                              <UserX className="w-4 h-4" />
                              <span>Remove</span>
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-gray-600 text-center py-8 bg-gray-50 rounded-lg">No members found</p>
            )}
          </div>

          {/* Pending Requests */}
          {isMember && pendingRequests.length > 0 && (
            <div>
              <h4 className="text-lg font-medium text-gray-900 mb-4 flex items-center">
                <UserCheck className="w-5 h-5 mr-2 text-orange-600" />
                Pending Access Requests
              </h4>
              
              <div className="space-y-4">
                {pendingRequests.map((group) => (
                  <div key={group.group} className="border border-orange-200 rounded-lg overflow-hidden">
                    <div className="bg-orange-50 px-4 py-2 border-b border-orange-200">
                      <h5 className="font-medium text-gray-700">{group.group}</h5>
                    </div>
                    <div className="divide-y divide-orange-100">
                      {group.members.map((request) => (
                        <div key={request.user_id} className="flex items-center justify-between p-4 hover:bg-orange-50 transition-colors">
                          <div className="flex-1">
                            <p className="font-medium text-gray-900">{request.full_name}</p>
                            <p className="text-sm text-gray-600 mt-1">
                              {request.email} • {request.role}
                            </p>
                            <p className="text-xs text-gray-500 mt-1">
                              Requested: {new Date(request.requested_at).toLocaleString()}
                            </p>
                          </div>
                          
                          <div className="flex space-x-2 ml-4">
                            <button
                              onClick={() => handleAcceptRequest(request.user_id, request.full_name)}
                              className="flex items-center space-x-1 bg-green-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-green-700 transition-colors"
                            >
                              <UserCheck className="w-4 h-4" />
                              <span>Accept</span>
                            </button>
                            <button
                              onClick={() => handleRejectRequest(request.user_id, request.full_name)}
                              className="flex items-center space-x-1 bg-red-600 text-white px-3 py-2 rounded-lg text-sm hover:bg-red-700 transition-colors"
                            >
                              <UserX className="w-4 h-4" />
                              <span>Reject</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Permission Info */}
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-blue-900 mb-2">🔒 Permission Levels:</h4>
            <ul className="text-sm text-blue-800 space-y-1 list-disc list-inside">
              <li><strong>Admins:</strong> Full access, can manage all content</li>
              <li><strong>Dept Heads:</strong> Can manage topics/levels, remove Staff</li>
              <li><strong>Staff:</strong> Can manage levels/questions</li>
            </ul>
          </div>

          {/* Leave Subject Button */}
          {isMember && !isAdmin && (
            <div className="border-t pt-6">
              <button
                onClick={handleLeaveSubject}
                className="flex items-center space-x-2 bg-red-600 text-white px-6 py-3 rounded-lg hover:bg-red-700 font-medium transition-colors"
              >
                <LogOut className="w-4 h-4" />
                <span>Leave Subject</span>
              </button>
              <p className="text-xs text-gray-600 mt-2">
                You can request access again later if needed
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default SubjectCollaborators;