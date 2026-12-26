export type Role =
  | 'SUPER_ADMIN'
  | 'DIRECTION'
  | 'ADMIN'
  | 'VIE_SCOLAIRE'
  | 'PROF'
  | 'ETUDIANT'
  | 'PARENT';

export const ROLE_HOME: Record<Role, string> = {
  SUPER_ADMIN: '/super-admin',
  DIRECTION: '/super-admin',
  ADMIN: '/admin',
  VIE_SCOLAIRE: '/admin/presences',
  PROF: '/prof',
  ETUDIANT: '/etudiant',
  PARENT: '/parent',
};

export const ROLE_LABEL: Record<Role, string> = {
  SUPER_ADMIN: 'Super Administrateur',
  DIRECTION: 'Direction Générale',
  ADMIN: 'Administrateur',
  VIE_SCOLAIRE: 'Vie Scolaire',
  PROF: 'Professeur',
  ETUDIANT: 'Étudiant',
  PARENT: "Parent d'élève",
};

export function isDirectionRole(role?: string | null): boolean {
  return role === 'SUPER_ADMIN' || role === 'DIRECTION';
}

export function isAdminOrDirectionRole(role?: string | null): boolean {
  return (
    role === 'SUPER_ADMIN' ||
    role === 'DIRECTION' ||
    role === 'ADMIN' ||
    role === 'VIE_SCOLAIRE'
  );
}

export interface ParentStudentRelation {
  id: string;
  parentId: string;
  studentId: string;
  relationshipType?: string;
  createdAt: string;
  student?: Profile;
  studentClass?: string;
}

export interface ParentChildInfo {
  id: string;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  classGroupId?: string;
  className?: string;
  attendanceRate?: number;
  pendingAssignmentsCount?: number;
  recentGradeAvg?: number;
}

export interface Profile {
  id: string;
  pseudo?: string;
  role: Role;
  firstName: string | null;
  lastName: string | null;
  avatarUrl: string | null;
  phone?: string | null;
  isActive?: boolean;
  levelCode?: string | null;
  canStudentViewFinance?: boolean;
  createdAt: string;
  updatedAt: string;
  email?: string;
  className?: string | null;
  classGroupId?: string | null;
  level?: { code: string; labelFr: string; cycle?: string } | null;
}

export interface AuditLog {
  id: string;
  actorId: string | null;
  action: string;
  targetResource: string | null;
  details: Record<string, any>;
  ipAddress: string | null;
  createdAt: string;
  actor?: Profile;
}

export interface ClassItem {
  id: string;
  name: string;
  levelCode?: string;
  level: string | { code: string; labelFr: string; cycle?: string };
  cycle: string;
  trainingType?: string;
  maxCapacity?: number;
  createdAt: string;
  subjectsCount?: number;
  studentsCount?: number;
  _count?: { enrollments?: number; liveSessions?: number };
}

export interface SubjectItem {
  id: string;
  name: string;
  levelCode?: string;
  classGroupId: string;
  isMandatory: boolean;
  createdAt: string;
  teacher?: Profile | null;
  teacherId?: string;
  teacherName?: string;
  className?: string;
  level?: { code: string; labelFr: string; cycle?: string } | null;
  teacherSubjects?: Array<{ teacherId?: string; teacher?: Profile }>;
}

export interface EnrollmentItem {
  id: string;
  studentId: string;
  classGroupId: string;
  createdAt: string;
  student?: Profile | null;
}

export type SessionStatus = 'SCHEDULED' | 'LIVE' | 'ENDED' | 'CANCELLED';

export interface LiveSession {
  id: string;
  subjectId: string;
  classGroupId?: string | null;
  teacherId: string;
  title: string;
  startTime: string;
  endTime: string;
  roomName: string;
  status: SessionStatus;
  replayUrl?: string | null;
  isReplayPublic?: boolean;
  teacherPresence?: 'PRESENT' | 'ABSENT' | 'RETARD' | 'EXCUSE';
  teacherPresenceNote?: string | null;
  createdAt: string;
  subject?: SubjectItem | null;
  classGroup?: ClassItem | null;
  teacher?: Profile | null;
  room?: { id: string; name: string; isVirtual?: boolean } | null;
  className?: string;
  attendance?: AttendanceRecord[];
  attendances?: AttendanceRecord[];
}

export interface AttendanceRecord {
  id: string;
  sessionId: string;
  studentId: string;
  status?: 'PRESENT' | 'ABSENT' | 'RETARD' | 'EXCUSE';
  present: boolean;
  markedAt: string;
  student?: Profile | null;
}

// Les 19 matières officielles de l'école
export const MANDATORY_SUBJECTS = [
  "Français",
  "Mathématiques",
  "Anglais",
  "Développement personnel",
  "Histoire",
  "Géographie",
  "Droit",
  "Informatique",
];

export const OPTIONAL_SUBJECTS = [
  "Physique",
  "Biologie",
  "Chimie",
  "Langues étrangères",
  "Arts du spectacle",
  "Arts musicaux",
  "Agriculture",
  "Entrepreneuriat",
  "Sports",
  "Arts plastiques",
  "Arts graphiques",
];

export const ALL_19_SUBJECTS = [...MANDATORY_SUBJECTS, ...OPTIONAL_SUBJECTS];

export interface Assignment {
  id: string;
  subjectId: string;
  classGroupId?: string | null;
  teacherId: string;
  assignmentType?: 'FILE' | 'QCM' | 'TRUE_FALSE';
  questions?: any[] | null;
  title: string;
  description: string | null;
  dueDate: string;
  attachmentKey?: string | null;
  attachmentUrl: string | null;
  attachmentName: string | null;
  maxPoints: number;
  createdAt: string;
  solutionKey?: string | null;
  solutionUrl?: string | null;
  solutionName?: string | null;
  solutionText?: string | null;
  solutionPublished?: boolean;
  subject?: SubjectItem | null;
  classGroup?: ClassItem | null;
  teacher?: Profile | null;
  submissions?: Submission[];
  submissionsCount?: number;
  gradedCount?: number;
  className?: string;
  _count?: { submissions?: number };
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  fileKey?: string | null;
  fileUrl: string;
  fileName: string;
  fileSize?: number;
  answers?: any;
  isAutoGraded?: boolean;
  studentComment?: string | null;
  submittedAt: string;
  grade?: number | null;
  feedback?: string | null;
  gradedAt?: string | null;
  status: 'submitted' | 'graded' | 'late';
  student?: Profile | null;
  assignment?: Assignment | null;
}

export type MaterialType = 'document' | 'video' | 'link';

export interface CourseMaterial {
  id: string;
  subjectId: string;
  classGroupId?: string | null;
  authorId: string | null;
  title: string;
  description: string | null;
  materialType: MaterialType;
  fileKey?: string | null;
  fileUrl: string | null;
  fileName: string | null;
  fileSize?: number | null;
  externalUrl: string | null;
  isPreSession?: boolean;
  isPaidExtra?: boolean;
  extraPriceDa?: number | null;
  isLockedExtra?: boolean;
  createdAt: string;
  subject?: SubjectItem | null;
  classGroup?: ClassItem | null;
  author?: Profile | null;
  className?: string;
}

export type NotificationType =
  | 'assignment'
  | 'grade'
  | 'solution'
  | 'material'
  | 'live'
  | 'message'
  | 'announcement'
  | 'absence'
  | 'alert'
  | 'submission'
  | 'general';

export interface AppNotification {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  message: string;
  linkUrl?: string | null;
  isRead: boolean;
  createdAt: string;
}

export type ConversationType =
  | 'announcement'
  | 'subject_channel'
  | 'teachers_team'
  | 'class'
  | 'supervised'
  | 'direct';
export type ChannelScope =
  | 'general'
  | 'parent_announcements'
  | 'teachers_team'
  | 'subject_channel'
  | 'direct';

export interface ChatConversation {
  id: string;
  type: ConversationType;
  title: string | null;
  studentId?: string | null;
  classGroupId?: string | null;
  subjectId?: string | null;
  createdBy?: string | null;
  createdAt: string;
  updatedAt: string;
  class?: ClassItem | null;
  subject?: SubjectItem | null;
  lastMessage?: ChatMessage | null;
  unreadCount?: number;
  participants?: Profile[];
  channelScope?: ChannelScope;
  isReadonlyForMembers?: boolean;
}

export type MessageDeliveryStatus = 'sending' | 'sent' | 'delivered' | 'read' | 'seen';

export interface ChatMessageReaction {
  emoji: string;
  count: number;
  userIds: string[];
  hasReacted?: boolean;
}

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  content: string;
  attachmentKey?: string | null;
  attachmentUrl?: string | null;
  attachmentName?: string | null;
  createdAt: string;
  sender?: Profile | null;
  isSeen?: boolean;
  status?: MessageDeliveryStatus;
  reactions?: ChatMessageReaction[];
}

export type MeetingTargetAudience =
  | 'all_parents'
  | 'class_parents'
  | 'all_teachers'
  | 'class_teachers'
  | 'direction_only'
  | 'custom';

export interface AdminMeeting {
  id: string;
  title: string;
  description?: string | null;
  createdBy: string;
  targetAudience: MeetingTargetAudience;
  classGroupId?: string | null;
  roomName: string;
  startTime: string;
  endTime?: string | null;
  status: SessionStatus;
  replayUrl?: string | null;
  isReplayPublic?: boolean;
  createdAt: string;
  creator?: Profile | null;
  class?: ClassItem | null;
  participants?: Profile[];
  isUserInvited?: boolean;
}
