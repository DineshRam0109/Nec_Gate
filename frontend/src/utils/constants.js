export const ROLES = {
  ADMIN: 'Admin',
  DEPT_HEAD: 'Dept Head',
  STAFF: 'Staff',
  STUDENT: 'Student'
};

export const QUESTION_TYPES = {
  MCQ: 'MCQ',
  MSQ: 'MSQ',
  NAT: 'NAT'
};

export const SUBJECT_ACCESS = {
  CAN_EDIT: ['Admin', 'Staff', 'Dept Head'],
  CAN_DELETE_SUBJECT: ['Admin'],
  CAN_DELETE_TOPIC: ['Admin', 'Dept Head'],
  CAN_DELETE_LEVEL: ['Admin', 'Dept Head', 'Staff']
};
