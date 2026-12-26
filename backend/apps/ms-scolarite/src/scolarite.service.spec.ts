import { ScolariteService } from './scolarite.service';
import { RpcException } from '@nestjs/microservices';
import { SessionMode, SessionStatus, AttendanceStatus } from '@prisma/client';

describe('ScolariteService', () => {
  let service: ScolariteService;
  let mockPrisma: any;

  beforeEach(() => {
    mockPrisma = {
      liveSession: {
        findFirst: jest.fn(),
        findUnique: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        delete: jest.fn(),
        findMany: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      classGroup: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      room: {
        findUnique: jest.fn(),
      },
      enrollment: {
        findFirst: jest.fn(),
        findMany: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
        updateMany: jest.fn(),
      },
      attendance: {
        createMany: jest.fn(),
        findMany: jest.fn(),
        upsert: jest.fn(),
        count: jest.fn(),
        groupBy: jest.fn(),
      },
      parentStudent: {
        findMany: jest.fn(),
      },
      profile: {
        findMany: jest.fn(),
      },
      notification: {
        create: jest.fn(),
        createMany: jest.fn(),
      },
      teacherAvailability: {
        findMany: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        delete: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
    };
    service = new ScolariteService(mockPrisma);
  });

  it('rejette une séance planifiée dans le passé', async () => {
    const pastStart = new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString();
    const pastEnd = new Date(Date.now() - 1 * 60 * 60 * 1000).toISOString();

    await expect(
      service.createSession({
        subjectId: 'sub-1',
        teacherId: 'prof-1',
        title: 'Séance passée',
        startTime: pastStart,
        endTime: pastEnd,
      }),
    ).rejects.toThrow(RpcException);
  });

  it('rejette un chevauchement horaire pour le même enseignant', async () => {
    const futureStart = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString();

    mockPrisma.liveSession.findFirst.mockResolvedValueOnce({
      id: 'existing-1',
      title: 'Maths BAC A',
    });

    await expect(
      service.createSession({
        subjectId: 'sub-1',
        teacherId: 'prof-1',
        title: 'Conflit Prof',
        startTime: futureStart,
        endTime: futureEnd,
      }),
    ).rejects.toThrow(RpcException);
  });

  it('rejette un conflit de salle physique sur le même créneau', async () => {
    const futureStart = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 26 * 60 * 60 * 1000).toISOString();

    mockPrisma.liveSession.findFirst
      .mockResolvedValueOnce(null) // teacher ok
      .mockResolvedValueOnce({ id: 'room-busy', title: 'Physique 3AS' }); // room busy

    mockPrisma.room.findUnique.mockResolvedValueOnce({
      id: 'room-101',
      name: 'Salle Ibn Khaldoun',
      isVirtual: false,
    });

    await expect(
      service.createSession({
        subjectId: 'sub-1',
        teacherId: 'prof-1',
        roomId: 'room-101',
        title: 'Conflit Salle',
        startTime: futureStart,
        endTime: futureEnd,
      }),
    ).rejects.toThrow(RpcException);
  });

  it('crée la séance, initialise l’émargement F02.6, notifie et journalise l’audit', async () => {
    const futureStart = new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString();
    const futureEnd = new Date(Date.now() + 50 * 60 * 60 * 1000).toISOString();

    mockPrisma.liveSession.findFirst.mockResolvedValue(null);
    mockPrisma.room.findUnique.mockResolvedValueOnce({
      id: 'room-101',
      name: 'Salle Ibn Khaldoun',
      isVirtual: false,
    });
    mockPrisma.liveSession.create.mockResolvedValueOnce({
      id: 'sess-new',
      title: 'Algèbre Linéaire',
      classGroupId: 'class-1',
      teacherId: 'prof-1',
      mode: SessionMode.PRESENTIEL,
      status: SessionStatus.SCHEDULED,
    });
    mockPrisma.enrollment.findMany.mockResolvedValueOnce([
      { studentId: 'stu-allowed', accessStatus: 'VALIDE_AUTORISE' },
      { studentId: 'stu-blocked', accessStatus: 'VALIDE_NON_AUTORISE' },
    ]);

    const res = await service.createSession({
      subjectId: 'sub-1',
      classGroupId: 'class-1',
      teacherId: 'prof-1',
      roomId: 'room-101',
      title: 'Algèbre Linéaire',
      startTime: futureStart,
      endTime: futureEnd,
      actorId: 'dir-1',
    });

    expect(res.id).toBe('sess-new');
    expect(mockPrisma.attendance.createMany).toHaveBeenCalledWith({
      data: [{ sessionId: 'sess-new', studentId: 'stu-allowed', status: AttendanceStatus.ABSENT }],
      skipDuplicates: true,
    });
    expect(mockPrisma.notification.createMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledTimes(1);
  });

  it('enregistre les présences, notifie automatiquement Parent + Élève en cas d’ABSENCE et journalise l’appel', async () => {
    mockPrisma.liveSession.findUnique
      .mockResolvedValueOnce({ id: 'sess-1', title: 'Maths 3AS', startTime: new Date(), subject: { name: 'Mathématiques' } })
      .mockResolvedValueOnce({ id: 'sess-1', classGroupId: null });
    mockPrisma.profile.findMany.mockResolvedValueOnce([
      { id: 'stu-1', firstName: 'Yanis', lastName: 'Zerrouki' },
    ]);
    mockPrisma.parentStudent.findMany.mockResolvedValueOnce([
      { parentId: 'par-1', studentId: 'stu-1' },
    ]);
    mockPrisma.attendance.findMany.mockResolvedValueOnce([
      { id: 'att-1', sessionId: 'sess-1', studentId: 'stu-1', status: AttendanceStatus.ABSENT },
    ]);

    const updated = await service.markAttendance({
      sessionId: 'sess-1',
      records: [{ studentId: 'stu-1', status: AttendanceStatus.ABSENT }],
      actorId: 'prof-1',
    });

    expect(mockPrisma.attendance.upsert).toHaveBeenCalledTimes(1);
    expect(mockPrisma.notification.createMany).toHaveBeenCalledWith({
      data: expect.arrayContaining([
        expect.objectContaining({ userId: 'stu-1', type: 'absence' }),
        expect.objectContaining({ userId: 'par-1', type: 'absence' }),
      ]),
    });
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'ATTENDANCE_MARKED' }),
      }),
    );
    expect(updated).toHaveLength(1);
  });

  it('ajoute manuellement un élève dans une classe et initialise son émargement', async () => {
    mockPrisma.classGroup.findUnique
      .mockResolvedValueOnce({
        id: 'cls-1',
        name: '3AS Maths',
        maxCapacity: 20,
        enrollments: [],
      })
      .mockResolvedValueOnce({
        id: 'cls-1',
        name: '3AS Maths',
        enrollments: [{ id: 'enr-1', studentId: 'stu-new' }],
      });
    mockPrisma.enrollment.findFirst.mockResolvedValueOnce(null);
    mockPrisma.enrollment.create.mockResolvedValueOnce({
      id: 'enr-1',
      accessStatus: 'VALIDE_AUTORISE',
    });
    mockPrisma.liveSession.findMany.mockResolvedValueOnce([{ id: 'sess-1' }]);

    const res = await service.addClassMember({
      classGroupId: 'cls-1',
      studentId: 'stu-new',
      actorId: 'dir-1',
    });

    expect(res.enrollments).toHaveLength(1);
    expect(mockPrisma.attendance.createMany).toHaveBeenCalledWith({
      data: [{ sessionId: 'sess-1', studentId: 'stu-new', status: AttendanceStatus.ABSENT }],
      skipDuplicates: true,
    });
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'CLASS_MEMBER_ADDED' }),
      }),
    );
  });

  it('pointe l’absence d’un professeur et alerte la Direction/Administration', async () => {
    mockPrisma.liveSession.findUnique.mockResolvedValueOnce({
      id: 'sess-1',
      title: 'Maths 3AS',
      teacherId: 'prof-1',
      teacher: { id: 'prof-1', firstName: 'Amine', lastName: 'Boudjemaa' },
    });
    mockPrisma.liveSession.update.mockResolvedValueOnce({
      id: 'sess-1',
      teacherPresence: AttendanceStatus.ABSENT,
      teacherPresenceNote: 'Absence justifiée',
    });
    mockPrisma.profile.findMany.mockResolvedValueOnce([{ id: 'dir-1' }]);

    const res = await service.markTeacherPresence({
      sessionId: 'sess-1',
      status: AttendanceStatus.ABSENT,
      note: 'Absence justifiée',
      actorId: 'vie-1',
    });

    expect(res.teacherPresence).toBe(AttendanceStatus.ABSENT);
    expect(mockPrisma.notification.createMany).toHaveBeenCalledTimes(1);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'TEACHER_PRESENCE_MARKED' }),
      }),
    );
  });

  it('calcule l’historique et le taux de présence d’un élève', async () => {
    mockPrisma.enrollment.findMany.mockResolvedValueOnce([{ accessStatus: 'VALIDE_AUTORISE' }]);
    mockPrisma.attendance.findMany.mockResolvedValueOnce([
      { id: '1', status: AttendanceStatus.PRESENT },
      { id: '2', status: AttendanceStatus.PRESENT },
      { id: '3', status: AttendanceStatus.ABSENT },
      { id: '4', status: AttendanceStatus.RETARD },
    ]);

    const res = await service.getStudentAttendance('stu-1');
    expect(res.accessGranted).toBe(true);
    expect(res.stats.total).toBe(4);
    expect(res.stats.present).toBe(2);
    expect(res.stats.absent).toBe(1);
    expect(res.stats.retard).toBe(1);
    expect(res.stats.presenceRate).toBe(75);
  });

  it('filtre l’historique global des présences par statut, date et recherche', async () => {
    mockPrisma.attendance.findMany.mockResolvedValueOnce([
      { id: 'att-99', status: AttendanceStatus.ABSENT },
    ]);

    const res = await service.getAttendanceHistory({
      classGroupId: 'cls-1',
      status: AttendanceStatus.ABSENT,
      from: '2026-12-01',
      to: '2026-12-31',
      search: 'zerrouki',
    });

    expect(mockPrisma.attendance.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          status: AttendanceStatus.ABSENT,
          session: expect.objectContaining({ classGroupId: 'cls-1' }),
        }),
      }),
    );
    expect(res).toHaveLength(1);
  });

  it('rejette un créneau de disponibilité enseignant qui chevauche un créneau existant', async () => {
    mockPrisma.teacherAvailability.findMany.mockResolvedValueOnce([
      { id: 'av-1', dayOfWeek: 6, startTime: '09:00', endTime: '12:00' },
    ]);

    await expect(
      service.createAvailability({
        teacherId: 'prof-1',
        dayOfWeek: 6,
        startTime: '11:00',
        endTime: '14:00',
      }),
    ).rejects.toThrow(RpcException);
  });

  it('pagine côté serveur les présences haute volumétrie avec agrégation SQL groupBy', async () => {
    mockPrisma.attendance.count.mockResolvedValueOnce(25);
    mockPrisma.attendance.findMany.mockResolvedValueOnce([
      {
        id: 'att-p1',
        status: AttendanceStatus.PRESENT,
        markedAt: new Date(),
        student: { id: 'stu-1', firstName: 'Yanis', lastName: 'Zerrouki', pseudo: 'zerrouki.yanis1', levelCode: '3AS' },
        session: { id: 'sess-1', title: 'Maths 3AS', startTime: new Date(), subject: { name: 'Mathématiques' } },
      },
    ]);
    mockPrisma.attendance.groupBy.mockResolvedValueOnce([
      { status: AttendanceStatus.PRESENT, _count: { _all: 20 } },
      { status: AttendanceStatus.ABSENT, _count: { _all: 5 } },
    ]);

    const res = await service.getAttendancePaginated({ target: 'STUDENTS', page: 1, limit: 10 });
    expect(res.total).toBe(25);
    expect(res.totalPages).toBe(3);
    expect(res.stats.total).toBe(25);
    expect(res.stats.presenceRate).toBe(80);
  });
});
