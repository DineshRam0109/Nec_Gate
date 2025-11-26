export const formatDate = (dateString) => {
  return new Date(dateString).toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const hasAccess = (userRole, requiredRoles) => {
  return requiredRoles.includes(userRole);
};

export const canPerformAction = (user, subject, actionType) => {
  const { role } = user;
  
  switch (actionType) {
    case 'DELETE_SUBJECT':
      return role === 'Admin';
    case 'DELETE_TOPIC':
      return ['Admin', 'Dept Head'].includes(role);
    case 'DELETE_LEVEL':
      return ['Admin', 'Dept Head', 'Staff'].includes(role);
    case 'CREATE_SUBJECT':
      return ['Admin', 'Staff', 'Dept Head'].includes(role);
    default:
      return false;
  }
};
