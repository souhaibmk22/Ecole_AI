import { RpcException } from '@nestjs/microservices';
import { AccessStatus, PaymentStatus } from '@prisma/client';
import { PedagogieService } from './pedagogie.service';

describe('PedagogieService (MinIO, Cadenas DA, QCM/Vrai-Faux Auto-corrigés /20 & Protection Mineurs)', () => {
  const createMockPrisma = () => ({
    profile: {
      findUnique: jest.fn(),
      findMany: jest.fn(),
    },
    enrollment: {
      findMany: jest.fn(),
    },
    courseMaterial: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    materialPurchase: {
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
    materialProgress: {
      findMany: jest.fn(),
      upsert: jest.fn(),
    },
    assignment: {
      count: jest.fn(),
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    submission: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      upsert: jest.fn(),
      update: jest.fn(),
    },
    parentStudent: {
      findMany: jest.fn(),
    },
    notification: {
      create: jest.fn(),
      createMany: jest.fn(),
    },
    auditLog: {
      create: jest.fn(),
    },
    chatConversation: {
      count: jest.fn(),
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    chatParticipant: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    chatMessage: {
      count: jest.fn(),
      findMany: jest.fn(),
      create: jest.fn(),
    },
  });

  it('bloque la consultation des cours (F02.6) pour un élève NON_VALIDE_NON_AUTORISE', async () => {
    const prisma: any = createMockPrisma();
    prisma.profile.findUnique.mockResolvedValue({ id: 'stu-blocked', levelCode: '3AS' });
    prisma.enrollment.findMany.mockResolvedValue([
      {
        accessStatus: AccessStatus.NON_VALIDE_NON_AUTORISE,
        classGroupId: 'cls-1',
        items: [],
      },
    ]);

    const service = new PedagogieService(prisma);
    const res = await service.listMaterials({ studentId: 'stu-blocked', page: 1, limit: 9 });

    expect(res.accessGranted).toBe(false);
    expect(res.items).toHaveLength(0);
  });

  it('masque fileKey et externalUrl sur une ressource supplémentaire payante (cadenas DA) non achetée', async () => {
    const prisma: any = createMockPrisma();
    prisma.profile.findUnique.mockResolvedValue({ id: 'stu-ok', levelCode: '3AS' });
    prisma.enrollment.findMany.mockResolvedValue([
      {
        accessStatus: AccessStatus.VALIDE_AUTORISE,
        classGroupId: 'cls-3as',
        items: [{ offer: { levelCode: '3AS', offerSubjects: [{ subjectId: 'sub-math' }] } }],
      },
    ]);
    prisma.courseMaterial.count.mockResolvedValue(1);
    prisma.courseMaterial.findMany.mockResolvedValue([
      {
        id: 'mat-paid',
        title: 'Annales BAC Corrigées Premium',
        isPreSession: false,
        isPaidExtra: true,
        extraPriceDa: 800,
        fileKey: 'ecole-courses/annales-premium.pdf',
        externalUrl: 'https://secret-link.dz/annales',
      },
    ]);
    prisma.materialPurchase.findMany.mockResolvedValue([]);
    prisma.materialProgress.findMany.mockResolvedValue([]);

    const service = new PedagogieService(prisma);
    const res = await service.listMaterials({ studentId: 'stu-ok', page: 1, limit: 9 });

    expect(res.items[0].isLockedExtra).toBe(true);
    expect(res.items[0].fileKey).toBeNull();
    expect(res.items[0].externalUrl).toBeNull();
  });

  it('masque correctIndex avant remise et corrige automatiquement un QCM / Vrai-Faux sur /20 avec notification Parent + Élève', async () => {
    const prisma: any = createMockPrisma();
    prisma.profile.findUnique.mockResolvedValue({ id: 'stu-ok', levelCode: '3AS' });
    prisma.enrollment.findMany.mockResolvedValue([
      { accessStatus: AccessStatus.VALIDE_AUTORISE, classGroupId: 'cls-3as', items: [] },
    ]);

    const quizQuestions = [
      { id: 'q-1', type: 'QCM', prompt: 'Limite de (1/2)^n ?', options: ['0', '1', '+∞'], correctIndex: 0, points: 10, explanation: 'Car |1/2| < 1' },
      { id: 'q-2', type: 'TRUE_FALSE', prompt: 'Un catalyseur modifie l’équilibre ?', options: ['Vrai', 'Faux'], correctIndex: 1, points: 10, explanation: 'Il accélère seulement' },
    ];

    prisma.assignment.count.mockResolvedValue(1);
    prisma.assignment.findMany.mockResolvedValue([
      {
        id: 'quiz-1',
        assignmentType: 'QCM',
        title: 'QCM Suites & Cinétique',
        maxPoints: 20,
        questions: quizQuestions,
        solutionPublished: false,
      },
    ]);
    prisma.submission.findMany.mockResolvedValue([]);

    const service = new PedagogieService(prisma);
    const beforeSub = await service.listAssignments({ studentId: 'stu-ok', page: 1, limit: 10 });
    // Avant remise : correctIndex ne doit pas être exposé à l'élève
    expect(beforeSub.items[0].questions[0].correctIndex).toBeUndefined();

    // Soumission QCM par l'élève (1 bonne réponse sur 2 => 10/20)
    prisma.assignment.findUnique.mockResolvedValue({
      id: 'quiz-1',
      assignmentType: 'QCM',
      title: 'QCM Suites & Cinétique',
      maxPoints: 20,
      teacherId: 'prof-1',
      subject: { name: 'Mathématiques' },
      questions: quizQuestions,
    });
    prisma.parentStudent.findMany.mockResolvedValue([{ parentId: 'par-1' }]);
    prisma.submission.upsert.mockImplementation(({ create }: any) =>
      Promise.resolve({
        id: 'sub-quiz-1',
        ...create,
        student: { id: 'stu-ok', firstName: 'Yanis', lastName: 'Zerrouki', pseudo: 'zerrouki.yanis1' },
      }),
    );

    const graded = await service.submitAssignment({
      assignmentId: 'quiz-1',
      studentId: 'stu-ok',
      answers: { 'q-1': 0, 'q-2': 0 }, // q-1 juste (10 pts), q-2 faux (0 pt) => 10/20
    });

    expect(graded.isAutoGraded).toBe(true);
    expect(graded.status).toBe('graded');
    expect(graded.grade).toBe(10);
    expect(prisma.notification.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ userId: 'stu-ok', type: 'grade' }),
        expect.objectContaining({ userId: 'par-1', type: 'grade' }),
      ]),
    });
  });

  it('interdit les messages privés directs Prof <-> Élève (protection des mineurs) et crée un canal supervisé incluant Admin & Parent', async () => {
    const prisma: any = createMockPrisma();
    prisma.profile.findUnique
      .mockResolvedValueOnce({ id: 'stu-minor', role: 'ETUDIANT', firstName: 'Yanis', lastName: 'Zerrouki' })
      .mockResolvedValueOnce({ id: 'prof-1', role: 'PROF', firstName: 'Amine', lastName: 'Boudjemaa' });

    const service = new PedagogieService(prisma);
    await expect(
      service.getOrCreateDirectConversation({
        userId: 'stu-minor',
        targetUserId: 'prof-1',
      }),
    ).rejects.toThrow(RpcException);

    // Canal supervisé incluant automatiquement Administration/Vie Scolaire et Parent
    prisma.profile.findUnique
      .mockResolvedValueOnce({ id: 'stu-minor', role: 'ETUDIANT', firstName: 'Yanis', lastName: 'Zerrouki', pseudo: 'zerrouki.yanis1' })
      .mockResolvedValueOnce({ id: 'prof-1', role: 'PROF', firstName: 'Amine', lastName: 'Boudjemaa', pseudo: 'boudjemaa.amine1' });
    prisma.chatConversation.findFirst.mockResolvedValue(null);
    prisma.profile.findMany.mockResolvedValue([{ id: 'admin-1' }, { id: 'viesco-1' }]);
    prisma.parentStudent.findMany.mockResolvedValue([{ parentId: 'parent-1' }]);
    prisma.chatConversation.create.mockImplementation(({ data }: any) =>
      Promise.resolve({ id: 'conv-sup-1', ...data }),
    );

    const supConv = await service.createSupervisedConversation({
      actorId: 'stu-minor',
      studentId: 'stu-minor',
      teacherId: 'prof-1',
    });

    expect(supConv.type).toBe('supervised');
    expect((supConv as any).participants.create).toEqual(
      expect.arrayContaining([
        { userId: 'stu-minor' },
        { userId: 'prof-1' },
        { userId: 'admin-1' },
        { userId: 'parent-1' },
      ]),
    );
  });

  it('permet à l’Administration de consulter tous les échanges mineurs via listSupervisedConversations', async () => {
    const prisma: any = createMockPrisma();
    prisma.profile.findUnique.mockResolvedValue({ id: 'admin-1', role: 'ADMIN' });
    prisma.chatConversation.count.mockResolvedValue(1);
    prisma.chatConversation.findMany.mockResolvedValue([
      {
        id: 'conv-sup-1',
        type: 'supervised',
        studentId: 'stu-minor',
        title: 'Échange encadré — Yanis & Pr. Boudjemaa',
        participants: [{ user: { id: 'stu-minor', firstName: 'Yanis', lastName: 'Zerrouki', role: 'ETUDIANT' } }],
        messages: [],
        _count: { messages: 2 },
        updatedAt: new Date(),
      },
    ]);

    const service = new PedagogieService(prisma);
    const res = await service.listSupervisedConversations({ actorId: 'admin-1' });
    expect(res.total).toBe(1);
    expect(res.items[0].type).toBe('supervised');
  });
});
