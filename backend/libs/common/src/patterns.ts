export const MICROSERVICE_TOKENS = {
  AUTH: 'MS_AUTH_SERVICE',
  CATALOGUE: 'MS_CATALOGUE_SERVICE',
  INSCRIPTION: 'MS_INSCRIPTION_SERVICE',
} as const;

export const AUTH_PATTERNS = {
  REGISTER: { cmd: 'auth.register' },
  LOGIN: { cmd: 'auth.login' },
  GET_PROFILE: { cmd: 'auth.get_profile' },
  LIST_USERS: { cmd: 'auth.list_users' },
} as const;

export const CATALOGUE_PATTERNS = {
  LIST_LEVELS: { cmd: 'catalogue.list_levels' },
  LIST_SUBJECTS: { cmd: 'catalogue.list_subjects' },
  LIST_OFFERS: { cmd: 'catalogue.list_offers' },
  GET_OFFER: { cmd: 'catalogue.get_offer' },
  CREATE_OFFER: { cmd: 'catalogue.create_offer' },
  UPDATE_OFFER: { cmd: 'catalogue.update_offer' },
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

