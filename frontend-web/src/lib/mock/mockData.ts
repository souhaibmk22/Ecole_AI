import {
  Profile,
  Role,
  AdminMeeting,
  ParentChildInfo,
  LiveSession,
  ClassItem,
  SubjectItem,
  ChatConversation,
  ChatMessage,
  Assignment,
  Submission,
  CourseMaterial,
} from "@/lib/types";

export interface MockUserConfig {
  id: string;
  role: Role;
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl?: string | null;
  className?: string | null;
  classGroupId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export const MOCK_USERS: Record<'SUPER_ADMIN' | 'ADMIN' | 'PROF' | 'ETUDIANT' | 'PARENT', MockUserConfig> = {
  SUPER_ADMIN: {
    id: "d0000000-0000-0000-0000-000000000001",
    role: "SUPER_ADMIN",
    firstName: "Directeur",
    lastName: "Général",
    email: "superadmin@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  ADMIN: {
    id: "d0000000-0000-0000-0000-000000000002",
    role: "ADMIN",
    firstName: "Marc",
    lastName: "Dubois",
    email: "admin@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  PROF: {
    id: "d0000000-0000-0000-0000-000000000003",
    role: "PROF",
    firstName: "Claire",
    lastName: "Dupont",
    email: "prof@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  ETUDIANT: {
    id: "d0000000-0000-0000-0000-000000000004",
    role: "ETUDIANT",
    firstName: "Lucas",
    lastName: "Martin",
    email: "eleve@monecoleenlive.fr",
    className: "Cycle Découverte — Groupe A",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
  PARENT: {
    id: "d0000000-0000-0000-0000-000000000005",
    role: "PARENT",
    firstName: "Sophie",
    lastName: "Martin",
    email: "parent@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  },
};

export function getMockUserByRole(role: Role): MockUserConfig {
  return MOCK_USERS[role as keyof typeof MOCK_USERS] || MOCK_USERS.ETUDIANT;
}

export function detectMockUserByEmail(email: string): MockUserConfig {
  const clean = email.toLowerCase().trim();
  if (clean.includes("superadmin") || clean.includes("direction")) {
    return MOCK_USERS.SUPER_ADMIN;
  }
  if (clean.includes("admin")) {
    return MOCK_USERS.ADMIN;
  }
  if (clean.includes("prof") || clean.includes("teacher")) {
    return MOCK_USERS.PROF;
  }
  if (clean.includes("parent")) {
    return MOCK_USERS.PARENT;
  }
  return MOCK_USERS.ETUDIANT;
}

// Données Démo : Super Admin
export const MOCK_SUPER_ADMIN_STATS = {
  superAdminCount: 2,
  adminCount: 4,
  profCount: 12,
  studentCount: 148,
};

// Données Démo : Admin
export const MOCK_ADMIN_STATS = {
  profCount: 12,
  studentCount: 148,
  classCount: 8,
};

export const MOCK_MEETINGS: AdminMeeting[] = [
  {
    id: "m-001",
    title: "Conseil Pédagogique & Bilan Trimestriel",
    description: "Point de coordination avec l'ensemble de l'équipe enseignante et point d'étape.",
    startTime: new Date(Date.now() + 2 * 3600 * 1000).toISOString(),
    endTime: new Date(Date.now() + 3 * 3600 * 1000).toISOString(),
    targetAudience: "all_teachers",
    roomName: "reunion-pedagogique-001",
    status: "SCHEDULED",
    createdBy: "d0000000-0000-0000-0000-000000000001",
    createdAt: new Date().toISOString(),
    creator: {
      id: "d0000000-0000-0000-0000-000000000001",
      firstName: "Directeur",
      lastName: "Général",
      role: "SUPER_ADMIN",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00.000Z",
      updatedAt: "2026-01-01T00:00:00.000Z",
    },
  },
];

// Données Démo : Professeur
export const MOCK_PROF_SUBJECTS = [
  {
    subjectId: "s-001",
    subjects: {
      id: "s-001",
      name: "Mathématiques",
      isMandatory: true,
      classes: {
        id: "c-001",
        name: "Cycle Découverte — Groupe A",
        level: "10-11 ans",
        cycle: "Cycle Découverte",
      },
    },
  },
  {
    subjectId: "s-002",
    subjects: {
      id: "s-002",
      name: "Français & Expression",
      isMandatory: true,
      classes: {
        id: "c-001",
        name: "Cycle Découverte — Groupe A",
        level: "10-11 ans",
        cycle: "Cycle Découverte",
      },
    },
  },
];

// Données Démo : Étudiant
export const MOCK_STUDENT_CLASS = {
  id: "c0000000-0000-0000-0000-000000000001",
  name: "Cycle Découverte — Groupe A",
  level: "10-11 ans",
  cycle: "Cycle Découverte",
};

export const MOCK_STUDENT_SUBJECTS = [
  {
    id: "s-001",
    name: "Mathématiques",
    isMandatory: true,
    teacherSubjects: [
      {
        teacherId: "t-001",
        profiles: { firstName: "Claire", lastName: "Dupont" },
      },
    ],
  },
  {
    id: "s-002",
    name: "Français & Expression",
    isMandatory: true,
    teacherSubjects: [
      {
        teacherId: "t-001",
        profiles: { firstName: "Claire", lastName: "Dupont" },
      },
    ],
  },
  {
    id: "s-003",
    name: "Sciences & Vivant",
    isMandatory: false,
    teacherSubjects: [
      {
        teacherId: "t-002",
        profiles: { firstName: "Thomas", lastName: "Leroy" },
      },
    ],
  },
];

// Données Démo : Parent
export const MOCK_PARENT_CHILDREN: ParentChildInfo[] = [
  {
    id: "d0000000-0000-0000-0000-000000000004",
    firstName: "Lucas",
    lastName: "Martin",
    avatarUrl: null,
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    className: "Cycle Découverte — Groupe A",
    attendanceRate: 98,
    pendingAssignmentsCount: 2,
    recentGradeAvg: 16.8,
  },
  {
    id: "d0000000-0000-0000-0000-000000000006",
    firstName: "Emma",
    lastName: "Martin",
    avatarUrl: null,
    classGroupId: "c0000000-0000-0000-0000-000000000002",
    className: "Cycle Éveil — CE1",
    attendanceRate: 100,
    pendingAssignmentsCount: 1,
    recentGradeAvg: 17.5,
  },
];

// ---------------------------------------------------------------------------
// CLASSES & PROFESSEURS MOCK COMPLETS
// ---------------------------------------------------------------------------
export const MOCK_CLASSES_LIST: ClassItem[] = [
  {
    id: "c0000000-0000-0000-0000-000000000001",
    name: "Cycle Découverte — Groupe A",
    level: "10-11 ans (Collège)",
    cycle: "Cycle Découverte",
    createdAt: "2026-01-01T00:00:00Z",
    studentsCount: 24,
    subjectsCount: 6,
  },
  {
    id: "c0000000-0000-0000-0000-000000000002",
    name: "Cycle Éveil — CE1",
    level: "7-8 ans (Primaire)",
    cycle: "Cycle Éveil",
    createdAt: "2026-01-01T00:00:00Z",
    studentsCount: 18,
    subjectsCount: 4,
  },
  {
    id: "c0000000-0000-0000-0000-000000000003",
    name: "Cycle Approfondissement — Terminale",
    level: "17-18 ans (Terminale)",
    cycle: "Prépa Examens",
    createdAt: "2026-01-01T00:00:00Z",
    studentsCount: 32,
    subjectsCount: 8,
  },
  {
    id: "c0000000-0000-0000-0000-000000000004",
    name: "Cycle Découverte — Groupe B",
    level: "10-11 ans (Collège)",
    cycle: "Cycle Découverte",
    createdAt: "2026-01-01T00:00:00Z",
    studentsCount: 22,
    subjectsCount: 6,
  },
];

export const MOCK_TEACHERS_LIST: Profile[] = [
  {
    id: "d0000000-0000-0000-0000-000000000003",
    firstName: "Claire",
    lastName: "Dupont",
    role: "PROF",
    email: "prof@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "t-002",
    firstName: "Marc",
    lastName: "Laurent",
    role: "PROF",
    email: "m.laurent@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "t-003",
    firstName: "Julien",
    lastName: "Bernard",
    role: "PROF",
    email: "j.bernard@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "t-004",
    firstName: "Sarah",
    lastName: "Wilson",
    role: "PROF",
    email: "s.wilson@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "t-005",
    firstName: "David",
    lastName: "Simon",
    role: "PROF",
    email: "d.simon@monecoleenlive.fr",
    avatarUrl: null,
    createdAt: "2026-01-01T00:00:00Z",
    updatedAt: "2026-01-01T00:00:00Z",
  },
];

export const MOCK_ALL_SUBJECTS_LIST: SubjectItem[] = [
  {
    id: "s-001",
    name: "Mathématiques",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    className: "Cycle Découverte — Groupe A",
    teacherId: "d0000000-0000-0000-0000-000000000003",
    teacherName: "Claire Dupont",
    isMandatory: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "s-002",
    name: "Français & Expression",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    className: "Cycle Découverte — Groupe A",
    teacherId: "t-002",
    teacherName: "Marc Laurent",
    isMandatory: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "s-003",
    name: "Physique-Chimie",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    className: "Cycle Découverte — Groupe A",
    teacherId: "t-003",
    teacherName: "Julien Bernard",
    isMandatory: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "s-004",
    name: "Anglais & LV1",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    className: "Cycle Découverte — Groupe A",
    teacherId: "t-004",
    teacherName: "Sarah Wilson",
    isMandatory: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "s-005",
    name: "Histoire-Géographie",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    className: "Cycle Découverte — Groupe A",
    teacherId: "t-005",
    teacherName: "David Simon",
    isMandatory: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
  {
    id: "s-006",
    name: "Mathématiques Avancées",
    classGroupId: "c0000000-0000-0000-0000-000000000003",
    className: "Cycle Approfondissement — Terminale",
    teacherId: "d0000000-0000-0000-0000-000000000003",
    teacherName: "Claire Dupont",
    isMandatory: true,
    createdAt: "2026-01-01T00:00:00Z",
  },
];

// Helper : Calcule le Lundi de la semaine demandée
export function getMondayOfCurrentWeek(offsetWeeks: number = 0): Date {
  const now = new Date();
  const day = now.getDay();
  // 0 = Dimanche, 1 = Lundi, ...
  const diff = now.getDate() - day + (day === 0 ? -6 : 1);
  const monday = new Date(now.getFullYear(), now.getMonth(), diff + offsetWeeks * 7, 0, 0, 0, 0);
  return monday;
}

function buildSessionDate(monday: Date, dayIndex: number, hours: number, minutes: number): string {
  const d = new Date(monday);
  d.setDate(d.getDate() + dayIndex);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
}

/**
 * Génère l'ensemble des séances d'emploi du temps pour la semaine spécifiée
 */
export function getMockLiveSessions(offsetWeeks: number = 0): LiveSession[] {
  const monday = getMondayOfCurrentWeek(offsetWeeks);
  const now = new Date();

  const rawSessions = [
    // LUNDI (Day 0)
    {
      id: "sess-001",
      subjectId: "s-001",
      teacherId: "d0000000-0000-0000-0000-000000000003",
      teacherName: "Claire Dupont",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Mathématiques",
      title: "Équations & Calcul Littéral — Séance 1",
      dayIndex: 0,
      startH: 17,
      startM: 30,
      endH: 19,
      endM: 0,
      roomName: "maths-groupe-a-001",
    },
    {
      id: "sess-002",
      subjectId: "s-002",
      teacherId: "t-002",
      teacherName: "Marc Laurent",
      classGroupId: "c0000000-0000-0000-0000-000000000002",
      className: "Cycle Éveil — CE1",
      subject_name: "Français & Lecture",
      title: "Compréhension de texte & Sons complexes",
      dayIndex: 0,
      startH: 16,
      startM: 30,
      endH: 17,
      endM: 30,
      roomName: "francais-ce1-002",
    },

    // MARDI (Day 1)
    {
      id: "sess-003",
      subjectId: "s-002",
      teacherId: "t-002",
      teacherName: "Marc Laurent",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Français & Expression",
      title: "Analyse grammaticale & Méthode de rédaction",
      dayIndex: 1,
      startH: 17,
      startM: 30,
      endH: 19,
      endM: 0,
      roomName: "francais-groupe-a-003",
    },
    {
      id: "sess-004",
      subjectId: "s-001",
      teacherId: "d0000000-0000-0000-0000-000000000003",
      teacherName: "Claire Dupont",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Mathématiques",
      title: "Soutien Individuel & Exercices d'application",
      dayIndex: 1,
      startH: 16,
      startM: 0,
      endH: 17,
      endM: 30,
      roomName: "maths-soutien-004",
    },

    // MERCREDI (Day 2)
    {
      id: "sess-005",
      subjectId: "s-006",
      teacherId: "d0000000-0000-0000-0000-000000000003",
      teacherName: "Claire Dupont",
      classGroupId: "c0000000-0000-0000-0000-000000000003",
      className: "Cycle Approfondissement — Terminale",
      subject_name: "Mathématiques Avancées",
      title: "Suites & Limites — Entraînement Type Bac",
      dayIndex: 2,
      startH: 14,
      startM: 0,
      endH: 16,
      endM: 0,
      roomName: "maths-terminale-005",
    },
    {
      id: "sess-006",
      subjectId: "s-004",
      teacherId: "t-004",
      teacherName: "Sarah Wilson",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Anglais & LV1",
      title: "Oral Expression & Everyday Situations",
      dayIndex: 2,
      startH: 16,
      startM: 0,
      endH: 17,
      endM: 30,
      roomName: "anglais-groupe-a-006",
    },
    {
      id: "sess-007",
      subjectId: "s-003",
      teacherId: "t-003",
      teacherName: "Julien Bernard",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Physique-Chimie",
      title: "Atomes, Molécules et Transformations Chimiques",
      dayIndex: 2,
      startH: 17,
      startM: 30,
      endH: 19,
      endM: 0,
      roomName: "physique-groupe-a-007",
    },

    // JEUDI (Day 3)
    {
      id: "sess-008",
      subjectId: "s-001",
      teacherId: "d0000000-0000-0000-0000-000000000003",
      teacherName: "Claire Dupont",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Mathématiques",
      title: "Géométrie dans l'espace & Théorème de Pythagore",
      dayIndex: 3,
      startH: 17,
      startM: 30,
      endH: 19,
      endM: 0,
      roomName: "maths-groupe-a-008",
    },
    {
      id: "sess-009",
      subjectId: "s-001",
      teacherId: "d0000000-0000-0000-0000-000000000003",
      teacherName: "Claire Dupont",
      classGroupId: "c0000000-0000-0000-0000-000000000004",
      className: "Cycle Découverte — Groupe B",
      subject_name: "Mathématiques",
      title: "Fractions & Proportions — Consolidation",
      dayIndex: 3,
      startH: 16,
      startM: 0,
      endH: 17,
      endM: 30,
      roomName: "maths-groupe-b-009",
    },

    // VENDREDI (Day 4)
    {
      id: "sess-010",
      subjectId: "s-005",
      teacherId: "t-005",
      teacherName: "David Simon",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Histoire-Géographie",
      title: "La Révolution Industrielle & Mutations Urbaines",
      dayIndex: 4,
      startH: 17,
      startM: 30,
      endH: 19,
      endM: 0,
      roomName: "histoire-groupe-a-010",
    },
    {
      id: "sess-011",
      subjectId: "s-001",
      teacherId: "d0000000-0000-0000-0000-000000000003",
      teacherName: "Claire Dupont",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Mathématiques",
      title: "Stage Intensif : Préparation aux Évaluations",
      dayIndex: 4,
      startH: 19,
      startM: 0,
      endH: 20,
      endM: 30,
      roomName: "maths-stage-011",
    },

    // SAMEDI (Day 5)
    {
      id: "sess-012",
      subjectId: "s-001",
      teacherId: "d0000000-0000-0000-0000-000000000003",
      teacherName: "Claire Dupont",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      subject_name: "Mathématiques",
      title: "Atelier Méthodologie, Problèmes & Questions Libres",
      dayIndex: 5,
      startH: 10,
      startM: 0,
      endH: 12,
      endM: 0,
      roomName: "maths-atelier-012",
    },
    {
      id: "sess-013",
      subjectId: "s-002",
      teacherId: "t-002",
      teacherName: "Marc Laurent",
      classGroupId: "c0000000-0000-0000-0000-000000000002",
      className: "Cycle Éveil — CE1",
      subject_name: "Français & Lecture",
      title: "Jeux Pédagogiques & Découverte Vocabulaire",
      dayIndex: 5,
      startH: 10,
      startM: 30,
      endH: 11,
      endM: 30,
      roomName: "francais-ce1-013",
    },
  ];

  return rawSessions.map((s) => {
    const startTimeStr = buildSessionDate(monday, s.dayIndex, s.startH, s.startM);
    const endTimeStr = buildSessionDate(monday, s.dayIndex, s.endH, s.endM);
    const startDate = new Date(startTimeStr);
    const endDate = new Date(endTimeStr);

    let status: "SCHEDULED" | "LIVE" | "ENDED" = "SCHEDULED";
    if (now >= startDate && now <= endDate) {
      status = "LIVE";
    } else if (now > endDate) {
      status = "ENDED";
    }

    return {
      id: s.id,
      subjectId: s.subjectId,
      teacherId: s.teacherId,
      title: s.title,
      startTime: startTimeStr,
      endTime: endTimeStr,
      roomName: s.roomName,
      status,
      replayUrl: status === "ENDED" ? "https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/BigBuckBunny.mp4" : null,
      isReplayPublic: true,
      createdAt: "2026-01-01T00:00:00Z",
      className: s.className,
      subject: {
        id: s.subjectId,
        name: s.subject_name,
        classGroupId: s.classGroupId,
        className: s.className,
        isMandatory: true,
        createdAt: "2026-01-01T00:00:00Z",
      },
      teacher: {
        id: s.teacherId,
        firstName: s.teacherName.split(" ")[0],
        lastName: s.teacherName.split(" ")[1] || "",
        role: "PROF",
        email: `${s.teacherName.toLowerCase().replace(/[^a-z]/g, "")}@monecoleenlive.fr`,
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
      attendance: [
        {
          id: `att-${s.id}-1`,
          sessionId: s.id,
          studentId: "d0000000-0000-0000-0000-000000000004",
          present: status === "ENDED",
          markedAt: startTimeStr,
          student: {
            id: "d0000000-0000-0000-0000-000000000004",
            firstName: "Lucas",
            lastName: "Martin",
            role: "ETUDIANT",
            avatarUrl: null,
            createdAt: "2026-01-01T00:00:00Z",
            updatedAt: "2026-01-01T00:00:00Z",
          },
        },
      ],
    };
  });
}

// ---------------------------------------------------------------------------
// MESSAGERIE & SALONS DE DISCUSSION MOCK
// ---------------------------------------------------------------------------
export const MOCK_CONVERSATIONS: ChatConversation[] = [
  {
    id: "conv-001",
    type: "subject_channel",
    title: "📐 Mathématiques — 3e Collège (Groupe A)",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    subjectId: "s-001",
    channelScope: "subject_channel",
    createdAt: new Date(Date.now() - 3600 * 24 * 7 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
    lastMessage: {
      id: "msg-005",
      conversationId: "conv-001",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Voici la fiche méthode sur les équations pour préparer le direct de ce soir !",
      attachmentUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
      attachmentName: "Fiche_Methode_Equations.pdf",
      createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      sender: {
        id: "d0000000-0000-0000-0000-000000000003",
        firstName: "Claire",
        lastName: "Dupont",
        role: "PROF",
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    },
    unreadCount: 1,
    participants: [
      { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", email: "prof@monecoleenlive.fr", avatarUrl: null, createdAt: "", updatedAt: "" },
      { id: "d0000000-0000-0000-0000-000000000004", firstName: "Lucas", lastName: "Martin", role: "ETUDIANT", email: "eleve@monecoleenlive.fr", avatarUrl: null, createdAt: "", updatedAt: "" },
    ],
  },
  {
    id: "conv-002",
    type: "subject_channel",
    title: "📖 Français & Expression — 3e Collège",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    subjectId: "s-002",
    channelScope: "subject_channel",
    createdAt: new Date(Date.now() - 3600 * 24 * 7 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
    lastMessage: {
      id: "msg-008",
      conversationId: "conv-002",
      senderId: "t-002",
      content: "N'oubliez pas de déposer votre analyse de texte avant vendredi 18h.",
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      sender: {
        id: "t-002",
        firstName: "Marc",
        lastName: "Laurent",
        role: "PROF",
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    },
    unreadCount: 0,
    participants: [
      { id: "t-002", firstName: "Marc", lastName: "Laurent", role: "PROF", email: "m.laurent@monecoleenlive.fr", avatarUrl: null, createdAt: "", updatedAt: "" },
      { id: "d0000000-0000-0000-0000-000000000004", firstName: "Lucas", lastName: "Martin", role: "ETUDIANT", email: "eleve@monecoleenlive.fr", avatarUrl: null, createdAt: "", updatedAt: "" },
    ],
  },
  {
    id: "conv-003",
    type: "announcement",
    title: "📢 Annonces Officielles de la Direction",
    channelScope: "general",
    createdAt: new Date(Date.now() - 3600 * 24 * 14 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 2 * 1000).toISOString(),
    lastMessage: {
      id: "msg-010",
      conversationId: "conv-003",
      senderId: "d0000000-0000-0000-0000-000000000001",
      content: "Les plannings de stages intensifs des vacances d'hiver sont désormais disponibles !",
      createdAt: new Date(Date.now() - 3600 * 2 * 1000).toISOString(),
      sender: {
        id: "d0000000-0000-0000-0000-000000000001",
        firstName: "Directeur",
        lastName: "Général",
        role: "SUPER_ADMIN",
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    },
    unreadCount: 1,
    isReadonlyForMembers: true,
  },
  {
    id: "conv-004",
    type: "direct",
    title: "Claire Dupont (Professeur de Mathématiques)",
    createdAt: new Date(Date.now() - 3600 * 24 * 3 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
    lastMessage: {
      id: "msg-015",
      conversationId: "conv-004",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Très bon travail sur le dernier devoir Lucas, continue comme ça !",
      createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      sender: {
        id: "d0000000-0000-0000-0000-000000000003",
        firstName: "Claire",
        lastName: "Dupont",
        role: "PROF",
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    },
    unreadCount: 0,
    participants: [
      { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", email: "prof@monecoleenlive.fr", avatarUrl: null, createdAt: "", updatedAt: "" },
      { id: "d0000000-0000-0000-0000-000000000004", firstName: "Lucas", lastName: "Martin", role: "ETUDIANT", email: "eleve@monecoleenlive.fr", avatarUrl: null, createdAt: "", updatedAt: "" },
    ],
  },
  {
    id: "conv-005",
    type: "announcement",
    title: "👨‍👩‍👧 Salon d'échange Parents - École SoutienPlus",
    channelScope: "parent_announcements",
    createdAt: new Date(Date.now() - 3600 * 24 * 10 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 5 * 1000).toISOString(),
    lastMessage: {
      id: "msg-020",
      conversationId: "conv-005",
      senderId: "d0000000-0000-0000-0000-000000000001",
      content: "Chers parents, les bilans trimestriels individuels sont consultables dans votre espace.",
      createdAt: new Date(Date.now() - 3600 * 5 * 1000).toISOString(),
      sender: {
        id: "d0000000-0000-0000-0000-000000000001",
        firstName: "Directeur",
        lastName: "Général",
        role: "SUPER_ADMIN",
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    },
    unreadCount: 0,
  },
  {
    id: "conv-006",
    type: "subject_channel",
    title: "🔬 Sciences & Physique-Chimie — 3e",
    classGroupId: "c0000000-0000-0000-0000-000000000001",
    subjectId: "s-003",
    channelScope: "subject_channel",
    createdAt: new Date(Date.now() - 3600 * 24 * 7 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 3600 * 6 * 1000).toISOString(),
    lastMessage: {
      id: "msg-025",
      conversationId: "conv-006",
      senderId: "t-003",
      content: "Le compte-rendu du TP sur le pH est à rendre pour mercredi prochain.",
      createdAt: new Date(Date.now() - 3600 * 6 * 1000).toISOString(),
      sender: {
        id: "t-003",
        firstName: "Julien",
        lastName: "Bernard",
        role: "PROF",
        avatarUrl: null,
        createdAt: "2026-01-01T00:00:00Z",
        updatedAt: "2026-01-01T00:00:00Z",
      },
    },
    unreadCount: 0,
  },
];

export const MOCK_CHAT_MESSAGES_MAP: Record<string, ChatMessage[]> = {
  "conv-001": [
    {
      id: "m-101",
      conversationId: "conv-001",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Bonjour à tous ! Bienvenue sur le salon de mathématiques de l'École SoutienPlus.",
      createdAt: new Date(Date.now() - 3600 * 4 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "m-102",
      conversationId: "conv-001",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Le cours de ce soir à 17h30 portera sur les équations et le calcul littéral. Pensez à préparer vos questions !",
      createdAt: new Date(Date.now() - 3600 * 3 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "m-103",
      conversationId: "conv-001",
      senderId: "d0000000-0000-0000-0000-000000000004",
      content: "Merci Madame Dupont ! Est-ce que nous verrons aussi la factorisation avec les identités remarquables ?",
      createdAt: new Date(Date.now() - 3600 * 2 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000004", firstName: "Lucas", lastName: "Martin", role: "ETUDIANT", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "m-104",
      conversationId: "conv-001",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Exactement Lucas, nous ferons 3 exercices progressifs dessus en direct.",
      createdAt: new Date(Date.now() - 3600 * 1 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "msg-005",
      conversationId: "conv-001",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Voici la fiche méthode sur les équations pour préparer le direct de ce soir !",
      attachmentUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
      attachmentName: "Fiche_Methode_Equations.pdf",
      createdAt: new Date(Date.now() - 15 * 60 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
  ],
  "conv-002": [
    {
      id: "m-201",
      conversationId: "conv-002",
      senderId: "t-002",
      content: "Bonjour à tous, bienvenue dans le salon de français.",
      createdAt: new Date(Date.now() - 3600 * 5 * 1000).toISOString(),
      sender: { id: "t-002", firstName: "Marc", lastName: "Laurent", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "m-202",
      conversationId: "conv-002",
      senderId: "msg-008",
      content: "N'oubliez pas de déposer votre analyse de texte avant vendredi 18h.",
      createdAt: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      sender: { id: "t-002", firstName: "Marc", lastName: "Laurent", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
  ],
  "conv-003": [
    {
      id: "m-301",
      conversationId: "conv-003",
      senderId: "d0000000-0000-0000-0000-000000000001",
      content: "Bienvenue sur la plateforme officielle de l'École SoutienPlus. Les plannings et cours en direct sont ouverts.",
      createdAt: new Date(Date.now() - 3600 * 24 * 2 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000001", firstName: "Directeur", lastName: "Général", role: "SUPER_ADMIN", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "msg-010",
      conversationId: "conv-003",
      senderId: "d0000000-0000-0000-0000-000000000001",
      content: "Les plannings de stages intensifs des vacances d'hiver sont désormais disponibles !",
      createdAt: new Date(Date.now() - 3600 * 2 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000001", firstName: "Directeur", lastName: "Général", role: "SUPER_ADMIN", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
  ],
  "conv-004": [
    {
      id: "m-401",
      conversationId: "conv-004",
      senderId: "d0000000-0000-0000-0000-000000000004",
      content: "Bonjour Madame Dupont, j'ai une question sur l'exercice 3 du devoir maison.",
      createdAt: new Date(Date.now() - 3600 * 2 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000004", firstName: "Lucas", lastName: "Martin", role: "ETUDIANT", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "m-402",
      conversationId: "conv-004",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Bonjour Lucas ! Tu peux m'envoyer ta démarche, je te guide pas à pas.",
      createdAt: new Date(Date.now() - 3600 * 1 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
    {
      id: "msg-015",
      conversationId: "conv-004",
      senderId: "d0000000-0000-0000-0000-000000000003",
      content: "Très bon travail sur le dernier devoir Lucas, continue comme ça !",
      createdAt: new Date(Date.now() - 25 * 60 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000003", firstName: "Claire", lastName: "Dupont", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
  ],
  "conv-005": [
    {
      id: "msg-020",
      conversationId: "conv-005",
      senderId: "d0000000-0000-0000-0000-000000000001",
      content: "Chers parents, les bilans trimestriels individuels sont consultables dans votre espace.",
      createdAt: new Date(Date.now() - 3600 * 5 * 1000).toISOString(),
      sender: { id: "d0000000-0000-0000-0000-000000000001", firstName: "Directeur", lastName: "Général", role: "SUPER_ADMIN", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
  ],
  "conv-006": [
    {
      id: "msg-025",
      conversationId: "conv-006",
      senderId: "t-003",
      content: "Le compte-rendu du TP sur le pH est à rendre pour mercredi prochain.",
      createdAt: new Date(Date.now() - 3600 * 6 * 1000).toISOString(),
      sender: { id: "t-003", firstName: "Julien", lastName: "Bernard", role: "PROF", avatarUrl: null, createdAt: "", updatedAt: "" },
    },
  ],
};

export function getMockConversations(role?: Role | string): ChatConversation[] {
  if (role === "PARENT") {
    return MOCK_CONVERSATIONS.filter(
      (c) =>
        c.channelScope === "parent_announcements" ||
        c.type === "announcement" ||
        c.id === "conv-004"
    );
  }
  return MOCK_CONVERSATIONS;
}

export function getMockMessages(conversationId: string): ChatMessage[] {
  return MOCK_CHAT_MESSAGES_MAP[conversationId] || MOCK_CHAT_MESSAGES_MAP["conv-001"] || [];
}

// ---------------------------------------------------------------------------
// DEVOIRS & ÉVALUATIONS MOCK
// ---------------------------------------------------------------------------
export const MOCK_ASSIGNMENTS: Assignment[] = [
  {
    id: "asg-001",
    title: "Devoir Maison n°4 : Théorème de Pythagore & Équations",
    subjectId: "s-001",
    teacherId: "d0000000-0000-0000-0000-000000000003",
    description: "Résoudre les 4 exercices de la fiche jointe. Détailler toutes les étapes de calcul et soigner la rédaction géométrique.",
    dueDate: new Date(Date.now() + 3 * 24 * 3600 * 1000).toISOString(),
    attachmentUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    attachmentName: "DM4_Pythagore_Equations.pdf",
    maxPoints: 20,
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-001",
      name: "Mathématiques",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    teacher: {
      id: "d0000000-0000-0000-0000-000000000003",
      firstName: "Claire",
      lastName: "Dupont",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      email: "prof@monecoleenlive.fr",
    },
    submissionsCount: 24,
    gradedCount: 18,
    submissions: [
      {
        id: "sub-001",
        assignmentId: "asg-001",
        studentId: "d0000000-0000-0000-0000-000000000004",
        fileUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
        fileName: "Copie_Lucas_Martin_DM4.pdf",
        studentComment: "J'ai bien vérifié les étapes de calcul de l'exercice 3.",
        submittedAt: new Date(Date.now() - 12 * 3600 * 1000).toISOString(),
        grade: null,
        feedback: null,
        status: "submitted",
        student: {
          id: "d0000000-0000-0000-0000-000000000004",
          firstName: "Lucas",
          lastName: "Martin",
          role: "ETUDIANT",
          avatarUrl: null,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      },
    ],
  },
  {
    id: "asg-002",
    title: "Fiche de lecture & Analyse : Les Misérables de Victor Hugo",
    subjectId: "s-002",
    teacherId: "t-002",
    description: "Rédiger une synthèse argumentée sur le personnage de Jean Valjean en s'appuyant sur les extraits étudiés en classe.",
    dueDate: new Date(Date.now() + 5 * 24 * 3600 * 1000).toISOString(),
    attachmentUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    attachmentName: "Fiche_Lecture_Victor_Hugo.pdf",
    maxPoints: 20,
    createdAt: new Date(Date.now() - 72 * 3600 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-002",
      name: "Français & Expression",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    teacher: {
      id: "t-002",
      firstName: "Marc",
      lastName: "Laurent",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      email: "m.laurent@monecoleenlive.fr",
    },
    submissionsCount: 24,
    gradedCount: 24,
    submissions: [
      {
        id: "sub-002",
        assignmentId: "asg-002",
        studentId: "d0000000-0000-0000-0000-000000000004",
        fileUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
        fileName: "Analyse_Les_Miserables_Lucas.pdf",
        studentComment: "Travail terminé avec citations d'extraits.",
        submittedAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
        grade: 17.5,
        feedback: "Excellente analyse littéraire ! Réflexion approfondie et vocabulaire soigné. Félicitations.",
        gradedAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
        status: "graded",
        student: {
          id: "d0000000-0000-0000-0000-000000000004",
          firstName: "Lucas",
          lastName: "Martin",
          role: "ETUDIANT",
          avatarUrl: null,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      },
    ],
  },
  {
    id: "asg-003",
    title: "TP Noté : Réactions Acido-Basiques et Mesure du pH",
    subjectId: "s-003",
    teacherId: "t-003",
    description: "Compléter le compte-rendu d'expérience avec les courbes de neutralisation et interprétation des résultats.",
    dueDate: new Date(Date.now() + 7 * 24 * 3600 * 1000).toISOString(),
    attachmentUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    attachmentName: "Protocole_TP_Chimie.pdf",
    maxPoints: 20,
    createdAt: new Date(Date.now() - 24 * 3600 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-003",
      name: "Physique-Chimie",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    teacher: {
      id: "t-003",
      firstName: "Julien",
      lastName: "Bernard",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      email: "j.bernard@monecoleenlive.fr",
    },
    submissionsCount: 22,
    gradedCount: 8,
    submissions: [],
  },
  {
    id: "asg-004",
    title: "Writing Task : My Ideal School of Tomorrow",
    subjectId: "s-004",
    teacherId: "t-004",
    description: "Write an argumentative essay (150-200 words) using conditional tense and modern education vocabulary.",
    dueDate: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    attachmentUrl: null,
    attachmentName: null,
    maxPoints: 20,
    createdAt: new Date(Date.now() - 120 * 3600 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-004",
      name: "Anglais & LV1",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    teacher: {
      id: "t-004",
      firstName: "Sarah",
      lastName: "Wilson",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      email: "s.wilson@monecoleenlive.fr",
    },
    submissionsCount: 24,
    gradedCount: 24,
    submissions: [
      {
        id: "sub-004",
        assignmentId: "asg-004",
        studentId: "d0000000-0000-0000-0000-000000000004",
        fileUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
        fileName: "Essay_Lucas_Martin.pdf",
        studentComment: "Uploaded on time.",
        submittedAt: new Date(Date.now() - 60 * 3600 * 1000).toISOString(),
        grade: 18,
        feedback: "Brilliant essay! Creative ideas, accurate grammar and great use of linking words.",
        gradedAt: new Date(Date.now() - 36 * 3600 * 1000).toISOString(),
        status: "graded",
        student: {
          id: "d0000000-0000-0000-0000-000000000004",
          firstName: "Lucas",
          lastName: "Martin",
          role: "ETUDIANT",
          avatarUrl: null,
          createdAt: "2026-01-01T00:00:00Z",
          updatedAt: "2026-01-01T00:00:00Z",
        },
      },
    ],
  },
  {
    id: "asg-005",
    title: "Frise Chronologique : Les Grandes Inventions du XIXe Siècle",
    subjectId: "s-005",
    teacherId: "t-005",
    description: "Placer sur la frise les inventions majeures (machine à vapeur, chemin de fer, télégraphe) et expliquer leur impact économique.",
    dueDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString(),
    attachmentUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    attachmentName: "Frise_Inventions_XIXe.pdf",
    maxPoints: 20,
    createdAt: new Date(Date.now() - 48 * 3600 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-005",
      name: "Histoire-Géographie",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    teacher: {
      id: "t-005",
      firstName: "David",
      lastName: "Simon",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
      email: "d.simon@monecoleenlive.fr",
    },
    submissionsCount: 24,
    gradedCount: 14,
    submissions: [],
  },
];

export function getMockAssignments(role?: Role | string): Assignment[] {
  if (role === "PROF") {
    return MOCK_ASSIGNMENTS.filter(
      (a) => a.teacherId === "d0000000-0000-0000-0000-000000000003" || a.subjectId === "s-001"
    );
  }
  return MOCK_ASSIGNMENTS;
}

// ---------------------------------------------------------------------------
// SUPPORTS DE COURS MOCK
// ---------------------------------------------------------------------------
export const MOCK_COURSE_MATERIALS: CourseMaterial[] = [
  {
    id: "mat-001",
    subjectId: "s-001",
    authorId: "d0000000-0000-0000-0000-000000000003",
    title: "Fiche Récapitulative : Calcul Littéral & Identités Remarquables",
    description: "Formulaire complet avec 10 exemples corrigés pas-à-pas.",
    materialType: "document",
    fileUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    fileName: "Fiche_Calcul_Litteral.pdf",
    fileSize: 1024 * 450,
    externalUrl: null,
    createdAt: new Date(Date.now() - 86400 * 3 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-001",
      name: "Mathématiques",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    author: {
      id: "d0000000-0000-0000-0000-000000000003",
      firstName: "Claire",
      lastName: "Dupont",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  },
  {
    id: "mat-002",
    subjectId: "s-002",
    authorId: "t-002",
    title: "Guide Méthodologique : Réussir son Commentaire Littéraire",
    description: "Structure du plan, introduction, transitions et conclusion rédigées.",
    materialType: "document",
    fileUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    fileName: "Methode_Commentaire_Francais.pdf",
    fileSize: 1024 * 680,
    externalUrl: null,
    createdAt: new Date(Date.now() - 86400 * 5 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-002",
      name: "Français & Expression",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    author: {
      id: "t-002",
      firstName: "Marc",
      lastName: "Laurent",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  },
  {
    id: "mat-003",
    subjectId: "s-003",
    authorId: "t-003",
    title: "Schéma d'Expérience : Dosage Acido-Basique",
    description: "Schéma annoté du montage expérimental de titration avec pH-mètre.",
    materialType: "document",
    fileUrl: "https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf",
    fileName: "Schema_Dosage_pH.pdf",
    fileSize: 1024 * 320,
    externalUrl: null,
    createdAt: new Date(Date.now() - 86400 * 2 * 1000).toISOString(),
    className: "Cycle Découverte — Groupe A",
    subject: {
      id: "s-003",
      name: "Physique-Chimie",
      classGroupId: "c0000000-0000-0000-0000-000000000001",
      className: "Cycle Découverte — Groupe A",
      isMandatory: true,
      createdAt: "2026-01-01T00:00:00Z",
    },
    author: {
      id: "t-003",
      firstName: "Julien",
      lastName: "Bernard",
      role: "PROF",
      avatarUrl: null,
      createdAt: "2026-01-01T00:00:00Z",
      updatedAt: "2026-01-01T00:00:00Z",
    },
  },
];

export function getMockCourseMaterials(subjectId?: string): CourseMaterial[] {
  if (subjectId && subjectId !== "all") {
    return MOCK_COURSE_MATERIALS.filter((m) => m.subjectId === subjectId);
  }
  return MOCK_COURSE_MATERIALS;
}
