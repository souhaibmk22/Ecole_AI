export const MICROSERVICE_TOKENS = {
  AUTH: 'MS_AUTH_SERVICE',
  CATALOGUE: 'MS_CATALOGUE_SERVICE',
  INSCRIPTION: 'MS_INSCRIPTION_SERVICE',
  SCOLARITE: 'MS_SCOLARITE_SERVICE',
} as const;

export const AUTH_PATTERNS = {
  REGISTER: { cmd: 'auth.register' },
  LOGIN: { cmd: 'auth.login' },
  GET_PROFILE: { cmd: 'auth.get_profile' },
  UPDATE_PROFILE: { cmd: 'auth.update_profile' },
  CHANGE_PASSWORD: { cmd: 'auth.change_password' },
  LIST_USERS: { cmd: 'auth.list_users' },
  GET_PARENT_CHILDREN: { cmd: 'auth.get_parent_children' },
  LIST_PARENT_LINKS: { cmd: 'auth.list_parent_links' },
  LINK_PARENT_STUDENT: { cmd: 'auth.link_parent_student' },
  UNLINK_PARENT_STUDENT: { cmd: 'auth.unlink_parent_student' },
  TOGGLE_STUDENT_FINANCE_ACCESS: { cmd: 'auth.toggle_student_finance_access' },
  SET_USER_ACTIVE: { cmd: 'auth.set_user_active' },
} as const;

export const CATALOGUE_PATTERNS = {
  LIST_LEVELS: { cmd: 'catalogue.list_levels' },
  LIST_SUBJECTS: { cmd: 'catalogue.list_subjects' },
  LIST_OFFERS: { cmd: 'catalogue.list_offers' },
  GET_OFFER: { cmd: 'catalogue.get_offer' },
  CREATE_OFFER: { cmd: 'catalogue.create_offer' },
  UPDATE_OFFER: { cmd: 'catalogue.update_offer' },
  DELETE_OFFER: { cmd: 'catalogue.delete_offer' },
} as const;

export const INSCRIPTION_PATTERNS = {
  CREATE_ENROLLMENT: { cmd: 'inscription.create' },
  LIST_ENROLLMENTS: { cmd: 'inscription.list' },
  GET_ENROLLMENT: { cmd: 'inscription.get' },
  SUBMIT_ADMIN_DOSSIER: { cmd: 'inscription.submit_admin' },
  RECORD_PAYMENT: { cmd: 'inscription.record_payment' },
  UPDATE_ACCESS_STATUS: { cmd: 'inscription.update_access_status' },
  CHECK_STUDENT_ACCESS: { cmd: 'inscription.check_access' },
} as const;

export const SCOLARITE_PATTERNS = {
  GET_STATS: { cmd: 'scolarite.get_stats' },
  LIST_CLASSES: { cmd: 'scolarite.list_classes' },
  CREATE_CLASS: { cmd: 'scolarite.create_class' },
  UPDATE_CLASS: { cmd: 'scolarite.update_class' },
  DELETE_CLASS: { cmd: 'scolarite.delete_class' },
  GET_CLASS_MEMBERS: { cmd: 'scolarite.get_class_members' },
  ADD_CLASS_MEMBER: { cmd: 'scolarite.add_class_member' },
  REMOVE_CLASS_MEMBER: { cmd: 'scolarite.remove_class_member' },
  LIST_ROOMS: { cmd: 'scolarite.list_rooms' },
  LIST_TEACHER_SUBJECTS: { cmd: 'scolarite.list_teacher_subjects' },
  ASSIGN_TEACHER_SUBJECT: { cmd: 'scolarite.assign_teacher_subject' },
  REMOVE_TEACHER_SUBJECT: { cmd: 'scolarite.remove_teacher_subject' },
  LIST_SESSIONS: { cmd: 'scolarite.list_sessions' },
  CREATE_SESSION: { cmd: 'scolarite.create_session' },
  UPDATE_SESSION: { cmd: 'scolarite.update_session' },
  DELETE_SESSION: { cmd: 'scolarite.delete_session' },
  GET_SESSION_ATTENDANCE: { cmd: 'scolarite.get_session_attendance' },
  MARK_ATTENDANCE: { cmd: 'scolarite.mark_attendance' },
  GET_STUDENT_ATTENDANCE: { cmd: 'scolarite.get_student_attendance' },
  GET_TEACHER_ATTENDANCE: { cmd: 'scolarite.get_teacher_attendance' },
  GET_ATTENDANCE_HISTORY: { cmd: 'scolarite.get_attendance_history' },
  MARK_TEACHER_PRESENCE: { cmd: 'scolarite.mark_teacher_presence' },
  GET_VIE_SCOLAIRE_SUMMARY: { cmd: 'scolarite.get_vie_scolaire_summary' },
  LIST_AUDIT_LOGS: { cmd: 'scolarite.list_audit_logs' },
  LIST_NOTIFICATIONS: { cmd: 'scolarite.list_notifications' },
} as const;
