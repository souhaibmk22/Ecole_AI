import { Injectable, Optional } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import {
  PrismaService,
  RedisCacheService,
  buildPaginatedResult,
  isAccessGranted,
  normalizePagination,
} from '@app/common';
import {
  AccessStatus,
  AttendanceStatus,
  InscriptionStatus,
  SessionMode,
  SessionStatus,
  TrainingType,
  UnitFormat,
  UserRole,
} from '@prisma/client';
import { randomUUID } from 'crypto';

@Injectable()
export class ScolariteService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: RedisCacheService,
  ) {}

  async getStats() {
    const [
      superAdminCount,
      adminCount,
      vieScolaireCount,
      profCount,
      studentCount,
      parentCount,
      classCount,
      sessionCount,
      enrollmentCount,
    ] = await Promise.all([
      this.prisma.profile.count({ where: { role: { in: [UserRole.SUPER_ADMIN, UserRole.DIRECTION] } } }),
      this.prisma.profile.count({ where: { role: UserRole.ADMIN } }),
      this.prisma.profile.count({ where: { role: UserRole.VIE_SCOLAIRE } }),
      this.prisma.profile.count({ where: { role: UserRole.PROF } }),
      this.prisma.profile.count({ where: { role: UserRole.ETUDIANT } }),
      this.prisma.profile.count({ where: { role: UserRole.PARENT } }),
      this.prisma.classGroup.count(),
      this.prisma.liveSession.count(),
      this.prisma.enrollment.count(),
    ]);

    return {
      superAdminCount,
      adminCount,
      vieScolaireCount,
      profCount,
      studentCount,
      parentCount,
      classCount,
      sessionCount,
      enrollmentCount,
    };
  }

  async listClasses() {
    return this.prisma.classGroup.findMany({
      include: {
        level: true,
        _count: { select: { enrollments: true, liveSessions: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async createClass(dto: {
    name: string;
    levelCode: string;
    trainingType?: TrainingType;
    academicYear?: string;
    maxCapacity?: number;
    actorId?: string;
  }) {
    if (!dto.name?.trim() || !dto.levelCode) {
      throw new RpcException({ statusCode: 400, message: 'Nom et niveau scolaire obligatoires' });
    }

    const created = await this.prisma.classGroup.create({
      data: {
        name: dto.name.trim(),
        levelCode: dto.levelCode,
        trainingType: dto.trainingType || TrainingType.SOUTIEN,
        academicYear: dto.academicYear || '2026-2027',
        maxCapacity: dto.maxCapacity || 25,
      },
      include: { level: true },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'CLASS_CREATED',
        targetResource: created.id,
        details: { name: created.name, levelCode: created.levelCode },
      },
    });

    return created;
  }

  async updateClass(dto: {
    id: string;
    name?: string;
    levelCode?: string;
    trainingType?: TrainingType;
    academicYear?: string;
    maxCapacity?: number;
    actorId?: string;
  }) {
    const existing = await this.prisma.classGroup.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Classe introuvable' });
    }
    const updated = await this.prisma.classGroup.update({
      where: { id: dto.id },
      data: {
        name: dto.name !== undefined ? dto.name.trim() : existing.name,
        levelCode: dto.levelCode || existing.levelCode,
        trainingType: dto.trainingType || existing.trainingType,
        academicYear: dto.academicYear || existing.academicYear,
        maxCapacity: dto.maxCapacity !== undefined ? Number(dto.maxCapacity) : existing.maxCapacity,
      },
      include: { level: true, _count: { select: { enrollments: true, liveSessions: true } } },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'CLASS_UPDATED',
        targetResource: updated.id,
        details: { name: updated.name, levelCode: updated.levelCode, maxCapacity: updated.maxCapacity },
      },
    });
    return updated;
  }

  async deleteClass(id: string, actorId?: string) {
    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action: 'CLASS_DELETED',
        targetResource: id,
      },
    });
    return this.prisma.classGroup.delete({ where: { id } });
  }

  async getClassMembers(classGroupId: string) {
    const classGroup = await this.prisma.classGroup.findUnique({
      where: { id: classGroupId },
      include: {
        level: true,
        enrollments: {
          include: {
            student: {
              select: {
                id: true,
                pseudo: true,
                firstName: true,
                lastName: true,
                email: true,
                phone: true,
                levelCode: true,
              },
            },
            items: { include: { offer: true } },
          },
          orderBy: { createdAt: 'desc' },
        },
      },
    });
    if (!classGroup) {
      throw new RpcException({ statusCode: 404, message: 'Classe introuvable' });
    }
    return classGroup;
  }

  async addClassMember(dto: { classGroupId: string; studentId: string; actorId?: string }) {
    const cls = await this.prisma.classGroup.findUnique({
      where: { id: dto.classGroupId },
      include: { enrollments: { select: { id: true, studentId: true } } },
    });
    if (!cls) {
      throw new RpcException({ statusCode: 404, message: 'Classe introuvable' });
    }

    const alreadyInClass = cls.enrollments.some((e) => e.studentId === dto.studentId);
    if (alreadyInClass) {
      throw new RpcException({ statusCode: 409, message: 'Cet élève appartient déjà à ce groupe.' });
    }

    if (cls.enrollments.length >= cls.maxCapacity) {
      throw new RpcException({ statusCode: 400, message: `Capacité maximale atteinte (${cls.maxCapacity} élèves).` });
    }

    const existingEnrollment = await this.prisma.enrollment.findFirst({
      where: { studentId: dto.studentId },
      orderBy: { createdAt: 'desc' },
    });

    let memberEnrollment;
    if (existingEnrollment) {
      memberEnrollment = await this.prisma.enrollment.update({
        where: { id: existingEnrollment.id },
        data: { classGroupId: dto.classGroupId },
      });
    } else {
      const ref = `INS-MAN-${Date.now().toString().slice(-6)}`;
      memberEnrollment = await this.prisma.enrollment.create({
        data: {
          reference: ref,
          studentId: dto.studentId,
          classGroupId: dto.classGroupId,
          inscriptionStatus: InscriptionStatus.VALIDEE,
          accessStatus: AccessStatus.VALIDE_AUTORISE,
          authorizedById: dto.actorId || null,
          validatedById: dto.actorId || null,
          validatedAt: new Date(),
          authorizationNote: 'Affectation manuelle dans le groupe par Administration / Direction',
          totalAmountDa: 0,
        },
      });
    }

    if (isAccessGranted(memberEnrollment.accessStatus)) {
      const upcomingSessions = await this.prisma.liveSession.findMany({
        where: { classGroupId: dto.classGroupId, status: { not: SessionStatus.CANCELLED } },
        select: { id: true },
      });
      if (upcomingSessions.length > 0) {
        await this.prisma.attendance.createMany({
          data: upcomingSessions.map((s) => ({
            sessionId: s.id,
            studentId: dto.studentId,
            status: AttendanceStatus.ABSENT,
          })),
          skipDuplicates: true,
        });
      }
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'CLASS_MEMBER_ADDED',
        targetResource: dto.classGroupId,
        details: { studentId: dto.studentId, enrollmentId: memberEnrollment.id },
      },
    });

    return this.getClassMembers(dto.classGroupId);
  }

  async removeClassMember(dto: { classGroupId: string; studentId: string; actorId?: string }) {
    await this.prisma.enrollment.updateMany({
      where: { classGroupId: dto.classGroupId, studentId: dto.studentId },
      data: { classGroupId: null },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'CLASS_MEMBER_REMOVED',
        targetResource: dto.classGroupId,
        details: { studentId: dto.studentId },
      },
    });

    return this.getClassMembers(dto.classGroupId);
  }

  async listRooms() {
    return this.prisma.room.findMany({ orderBy: { name: 'asc' } });
  }

  async listTeacherSubjects(teacherId?: string) {
    return this.prisma.teacherSubject.findMany({
      where: teacherId ? { teacherId } : undefined,
      include: {
        teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        subject: { include: { level: true } },
      },
    });
  }

  async assignTeacherSubject(dto: { teacherId: string; subjectId: string; actorId?: string }) {
    const res = await this.prisma.teacherSubject.upsert({
      where: { teacherId_subjectId: { teacherId: dto.teacherId, subjectId: dto.subjectId } },
      update: {},
      create: { teacherId: dto.teacherId, subjectId: dto.subjectId },
      include: { teacher: true, subject: true },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'TEACHER_SUBJECT_ASSIGNED',
        targetResource: res.id,
        details: { teacherId: dto.teacherId, subjectId: dto.subjectId },
      },
    });
    return res;
  }

  async removeTeacherSubject(dto: { id: string; actorId?: string }) {
    await this.prisma.teacherSubject.delete({ where: { id: dto.id } });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'TEACHER_SUBJECT_REMOVED',
        targetResource: dto.id,
      },
    });
    return { deleted: true, id: dto.id };
  }

  /**
   * Lister les séances (EDT) filtrables par classe, prof, salle ou élève
   */
  async listSessions(filters: {
    classGroupId?: string;
    teacherId?: string;
    roomId?: string;
    studentId?: string;
  }) {
    let classGroupIds: string[] | undefined;

    if (filters.studentId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { studentId: filters.studentId },
        select: { classGroupId: true, accessStatus: true },
      });
      const allowedGroupIds = enrollments
        .filter((e) => e.classGroupId && isAccessGranted(e.accessStatus))
        .map((e) => e.classGroupId as string);
      classGroupIds = allowedGroupIds;
    }

    return this.prisma.liveSession.findMany({
      where: {
        classGroupId: classGroupIds
          ? { in: classGroupIds }
          : filters.classGroupId || undefined,
        teacherId: filters.teacherId || undefined,
        roomId: filters.roomId || undefined,
      },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        room: true,
        _count: { select: { attendances: true } },
      },
      orderBy: { startTime: 'asc' },
    });
  }

  /**
   * Logique reprise de monecolenlive/admin/planning/actions.ts :
   * 1. Vérifier que endTime > startTime et pas dans le passé
   * 2. Détecter conflit horaire prof ou salle
   * 3. Créer la séance avec roomName Jitsi auto-généré
   * 4. Initialiser automatiquement les feuilles d'émargement + notifications
   */
  async createSession(dto: {
    subjectId: string;
    classGroupId?: string;
    teacherId: string;
    roomId?: string;
    title: string;
    sessionFormat?: UnitFormat;
    mode?: SessionMode;
    startTime: string;
    endTime: string;
    isFlippedClassroom?: boolean;
    actorId?: string;
  }) {
    const startObj = new Date(dto.startTime);
    const endObj = new Date(dto.endTime);
    const now = new Date();

    if (Number.isNaN(startObj.getTime()) || Number.isNaN(endObj.getTime())) {
      throw new RpcException({ statusCode: 400, message: 'Dates de séance invalides.' });
    }
    if (startObj.getTime() < now.getTime() - 5 * 60 * 1000) {
      throw new RpcException({
        statusCode: 400,
        message: 'Impossible de programmer une séance dans le passé.',
      });
    }
    if (endObj.getTime() <= startObj.getTime()) {
      throw new RpcException({
        statusCode: 400,
        message: "L'heure de fin doit être postérieure à l'heure de début.",
      });
    }

    // Détection conflit professeur sur le créneau
    const teacherConflict = await this.prisma.liveSession.findFirst({
      where: {
        teacherId: dto.teacherId,
        status: { not: SessionStatus.CANCELLED },
        startTime: { lt: endObj },
        endTime: { gt: startObj },
      },
    });
    if (teacherConflict) {
      throw new RpcException({
        statusCode: 409,
        message: `Conflit horaire : cet enseignant a déjà la séance « ${teacherConflict.title} » sur ce créneau.`,
      });
    }

    // Détection conflit salle physique
    if (dto.roomId) {
      const room = await this.prisma.room.findUnique({ where: { id: dto.roomId } });
      if (room && !room.isVirtual) {
        const roomConflict = await this.prisma.liveSession.findFirst({
          where: {
            roomId: dto.roomId,
            status: { not: SessionStatus.CANCELLED },
            startTime: { lt: endObj },
            endTime: { gt: startObj },
          },
        });
        if (roomConflict) {
          throw new RpcException({
            statusCode: 409,
            message: `Conflit de salle : « ${room.name} » est déjà occupée sur ce créneau.`,
          });
        }
      }
    }

    const roomName = `session-${randomUUID().toLowerCase()}`;

    const created = await this.prisma.liveSession.create({
      data: {
        subjectId: dto.subjectId,
        classGroupId: dto.classGroupId || null,
        teacherId: dto.teacherId,
        roomId: dto.roomId || null,
        title: dto.title.trim(),
        sessionFormat: dto.sessionFormat || UnitFormat.COURS_TD,
        mode: dto.mode || SessionMode.PRESENTIEL,
        startTime: startObj,
        endTime: endObj,
        roomName,
        status: SessionStatus.SCHEDULED,
        isFlippedClassroom: Boolean(dto.isFlippedClassroom),
      },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        room: true,
      },
    });

    // Initialisation automatique des émargements & notifications pour les élèves du groupe
    if (dto.classGroupId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { classGroupId: dto.classGroupId },
        select: { studentId: true, accessStatus: true },
      });

      const authorizedStudents = enrollments.filter((e) => isAccessGranted(e.accessStatus));
      if (authorizedStudents.length > 0) {
        await this.prisma.attendance.createMany({
          data: authorizedStudents.map((e) => ({
            sessionId: created.id,
            studentId: e.studentId,
            status: AttendanceStatus.ABSENT,
          })),
          skipDuplicates: true,
        });

        await this.prisma.notification.createMany({
          data: authorizedStudents.map((e) => ({
            userId: e.studentId,
            type: 'live',
            title: 'Nouvelle séance programmée',
            message: `${created.title} le ${startObj.toLocaleDateString('fr-FR')} à ${startObj.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}`,
            linkUrl: '/etudiant/planning',
          })),
        });
      }
    }

    await this.prisma.notification.create({
      data: {
        userId: dto.teacherId,
        type: 'live',
        title: 'Séance ajoutée à votre EDT',
        message: `${created.title} (${startObj.toLocaleDateString('fr-FR')})`,
        linkUrl: '/prof/planning',
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'SESSION_CREATED',
        targetResource: created.id,
        details: { title: created.title, teacherId: dto.teacherId, startTime: dto.startTime },
      },
    });

    return created;
  }

  /**
   * Modification d'une séance / édition de l'emploi du temps par la Direction/Admin
   */
  async updateSession(dto: {
    id: string;
    title?: string;
    subjectId?: string;
    classGroupId?: string;
    teacherId?: string;
    roomId?: string;
    sessionFormat?: UnitFormat;
    mode?: SessionMode;
    status?: SessionStatus;
    startTime?: string;
    endTime?: string;
    isFlippedClassroom?: boolean;
    actorId?: string;
  }) {
    const existing = await this.prisma.liveSession.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Séance introuvable' });
    }

    const startObj = dto.startTime ? new Date(dto.startTime) : existing.startTime;
    const endObj = dto.endTime ? new Date(dto.endTime) : existing.endTime;
    if (endObj.getTime() <= startObj.getTime()) {
      throw new RpcException({
        statusCode: 400,
        message: "L'heure de fin doit être postérieure à l'heure de début.",
      });
    }

    const nextTeacherId = dto.teacherId || existing.teacherId;
    const nextRoomId = dto.roomId !== undefined ? dto.roomId : existing.roomId;

    const teacherConflict = await this.prisma.liveSession.findFirst({
      where: {
        id: { not: dto.id },
        teacherId: nextTeacherId,
        status: { not: SessionStatus.CANCELLED },
        startTime: { lt: endObj },
        endTime: { gt: startObj },
      },
    });
    if (teacherConflict) {
      throw new RpcException({
        statusCode: 409,
        message: `Conflit horaire : cet enseignant a déjà la séance « ${teacherConflict.title} » sur ce créneau.`,
      });
    }

    if (nextRoomId) {
      const room = await this.prisma.room.findUnique({ where: { id: nextRoomId } });
      if (room && !room.isVirtual) {
        const roomConflict = await this.prisma.liveSession.findFirst({
          where: {
            id: { not: dto.id },
            roomId: nextRoomId,
            status: { not: SessionStatus.CANCELLED },
            startTime: { lt: endObj },
            endTime: { gt: startObj },
          },
        });
        if (roomConflict) {
          throw new RpcException({
            statusCode: 409,
            message: `Conflit de salle : « ${room.name} » est déjà occupée sur ce créneau.`,
          });
        }
      }
    }

    const updated = await this.prisma.liveSession.update({
      where: { id: dto.id },
      data: {
        title: dto.title !== undefined ? dto.title.trim() : existing.title,
        subjectId: dto.subjectId || existing.subjectId,
        classGroupId: dto.classGroupId !== undefined ? dto.classGroupId : existing.classGroupId,
        teacherId: dto.teacherId || existing.teacherId,
        roomId: dto.roomId !== undefined ? dto.roomId : existing.roomId,
        sessionFormat: dto.sessionFormat || existing.sessionFormat,
        mode: dto.mode || existing.mode,
        status: dto.status || existing.status,
        startTime: startObj,
        endTime: endObj,
        isFlippedClassroom:
          dto.isFlippedClassroom !== undefined ? dto.isFlippedClassroom : existing.isFlippedClassroom,
      },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        room: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'SESSION_UPDATED',
        targetResource: updated.id,
        details: { title: updated.title, status: updated.status, startTime: startObj.toISOString() },
      },
    });

    return updated;
  }

  async deleteSession(id: string, actorId?: string) {
    const existing = await this.prisma.liveSession.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Séance introuvable' });
    }
    await this.prisma.liveSession.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action: 'SESSION_DELETED',
        targetResource: id,
        details: { title: existing.title },
      },
    });
    return { deleted: true, id };
  }

  async getSessionAttendance(sessionId: string) {
    const session = await this.prisma.liveSession.findUnique({
      where: { id: sessionId },
      select: { id: true, classGroupId: true },
    });

    if (session?.classGroupId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { classGroupId: session.classGroupId },
        select: { studentId: true, accessStatus: true },
      });
      const authorized = enrollments.filter((e) => isAccessGranted(e.accessStatus));
      if (authorized.length > 0) {
        await this.prisma.attendance.createMany({
          data: authorized.map((e) => ({
            sessionId,
            studentId: e.studentId,
            status: AttendanceStatus.ABSENT,
          })),
          skipDuplicates: true,
        });
      }
    }

    return this.prisma.attendance.findMany({
      where: { sessionId },
      include: {
        student: {
          select: { id: true, pseudo: true, firstName: true, lastName: true, levelCode: true },
        },
      },
      orderBy: { student: { lastName: 'asc' } },
    });
  }

  async markAttendance(dto: {
    sessionId: string;
    records: { studentId: string; status: AttendanceStatus; note?: string }[];
    actorId?: string;
  }) {
    for (const rec of dto.records || []) {
      await this.prisma.attendance.upsert({
        where: { sessionId_studentId: { sessionId: dto.sessionId, studentId: rec.studentId } },
        update: {
          status: rec.status,
          ...(rec.note !== undefined ? { note: rec.note?.trim() || null } : {}),
          markedAt: new Date(),
        },
        create: {
          sessionId: dto.sessionId,
          studentId: rec.studentId,
          status: rec.status,
          ...(rec.note ? { note: rec.note.trim() } : {}),
        },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'ATTENDANCE_MARKED',
        targetResource: dto.sessionId,
        details: { count: (dto.records || []).length },
      },
    });

    // Notifications automatiques aux élèves et parents en cas d'ABSENCE ou de RETARD
    const alertRecords = (dto.records || []).filter(
      (r) => r.status === AttendanceStatus.ABSENT || r.status === AttendanceStatus.RETARD,
    );
    if (alertRecords.length > 0 && this.prisma.parentStudent?.findMany) {
      const alertStudentIds = alertRecords.map((r) => r.studentId);
      const [sessionInfo, studentsInfo, parentLinks] = await Promise.all([
        this.prisma.liveSession.findUnique({
          where: { id: dto.sessionId },
          include: { subject: true },
        }),
        this.prisma.profile.findMany({
          where: { id: { in: alertStudentIds } },
          select: { id: true, firstName: true, lastName: true },
        }),
        this.prisma.parentStudent.findMany({
          where: { studentId: { in: alertStudentIds } },
          select: { parentId: true, studentId: true },
        }),
      ]);

      const studentMap = new Map(
        (studentsInfo || []).map((s) => [s.id, `${s.firstName} ${s.lastName}`]),
      );
      const sessTitle = sessionInfo?.title || 'Séance de cours';
      const subName = sessionInfo?.subject?.name || '';
      const dateStr = sessionInfo?.startTime
        ? new Date(sessionInfo.startTime).toLocaleDateString('fr-FR')
        : new Date().toLocaleDateString('fr-FR');

      const notifs: any[] = [];
      for (const rec of alertRecords) {
        const label = rec.status === AttendanceStatus.ABSENT ? 'ABSENT(E)' : 'EN RETARD';
        const sName = studentMap.get(rec.studentId) || 'Élève';
        notifs.push({
          userId: rec.studentId,
          type: 'absence',
          title: `Signalement Assiduité : ${label}`,
          message: `Vous avez été pointé(e) ${label} lors de « ${sessTitle} »${subName ? ` (${subName})` : ''} du ${dateStr}.`,
          linkUrl: '/etudiant/presences',
        });
        for (const pl of parentLinks.filter((p) => p.studentId === rec.studentId)) {
          notifs.push({
            userId: pl.parentId,
            type: 'absence',
            title: `Alerte Assiduité (${sName}) : ${label}`,
            message: `${sName} a été pointé(e) ${label} en « ${sessTitle} »${subName ? ` (${subName})` : ''} le ${dateStr}.`,
            linkUrl: '/parent/presences',
          });
        }
      }

      if (notifs.length > 0) {
        await this.prisma.notification.createMany({ data: notifs });
      }
    }

    await this.cache?.invalidatePrefix('scolarite:attendance:');
    await this.cache?.invalidatePrefix('scolarite:notifications:');
    return this.getSessionAttendance(dto.sessionId);
  }

  async markTeacherPresence(dto: {
    sessionId: string;
    status: AttendanceStatus;
    note?: string;
    actorId?: string;
  }) {
    const existing = await this.prisma.liveSession.findUnique({
      where: { id: dto.sessionId },
      include: { teacher: { select: { id: true, firstName: true, lastName: true } } },
    });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Séance introuvable' });
    }

    const updated = await this.prisma.liveSession.update({
      where: { id: dto.sessionId },
      data: {
        teacherPresence: dto.status,
        teacherPresenceNote: dto.note?.trim() || null,
      },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        room: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'TEACHER_PRESENCE_MARKED',
        targetResource: dto.sessionId,
        details: {
          teacherId: existing.teacherId,
          status: dto.status,
          note: dto.note || null,
        },
      },
    });

    if (dto.status === AttendanceStatus.ABSENT || dto.status === AttendanceStatus.RETARD) {
      const managers = await this.prisma.profile.findMany({
        where: { role: { in: [UserRole.DIRECTION, UserRole.ADMIN, UserRole.SUPER_ADMIN] } },
        select: { id: true },
      });
      if (managers.length > 0) {
        await this.prisma.notification.createMany({
          data: managers.map((m) => ({
            userId: m.id,
            type: 'alert',
            title: `Signalement Professeur (${dto.status})`,
            message: `Prof. ${existing.teacher.firstName} ${existing.teacher.lastName} signalé(e) ${dto.status} pour « ${existing.title} »${dto.note ? ` — ${dto.note}` : ''}`,
            linkUrl: '/admin/presences',
          })),
        });
      }
    }

    await this.cache?.invalidatePrefix('scolarite:attendance:');
    await this.cache?.invalidatePrefix('scolarite:notifications:');
    return updated;
  }

  async getVieScolaireSummary() {
    const [
      sessionsCount,
      studentPresentCount,
      studentAbsentCount,
      studentLateCount,
      studentExcusedCount,
      teacherAlertSessions,
      recentAbsences,
    ] = await Promise.all([
      this.prisma.liveSession.count({ where: { status: { not: SessionStatus.CANCELLED } } }),
      this.prisma.attendance.count({ where: { status: AttendanceStatus.PRESENT } }),
      this.prisma.attendance.count({ where: { status: AttendanceStatus.ABSENT } }),
      this.prisma.attendance.count({ where: { status: AttendanceStatus.RETARD } }),
      this.prisma.attendance.count({ where: { status: AttendanceStatus.EXCUSE } }),
      this.prisma.liveSession.findMany({
        where: { teacherPresence: { in: [AttendanceStatus.ABSENT, AttendanceStatus.RETARD] } },
        include: {
          subject: true,
          classGroup: true,
          teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
          room: true,
        },
        orderBy: { startTime: 'desc' },
        take: 10,
      }),
      this.prisma.attendance.findMany({
        where: { status: { in: [AttendanceStatus.ABSENT, AttendanceStatus.RETARD] } },
        include: {
          student: { select: { id: true, firstName: true, lastName: true, pseudo: true, levelCode: true } },
          session: {
            include: {
              subject: true,
              classGroup: true,
            },
          },
        },
        orderBy: { markedAt: 'desc' },
        take: 15,
      }),
    ]);

    return {
      sessionsCount,
      studentPresentCount,
      studentAbsentCount,
      studentLateCount,
      studentExcusedCount,
      teacherAlertSessions,
      recentAbsences,
    };
  }

  async getStudentAttendance(studentId: string) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { studentId },
      select: { accessStatus: true },
    });
    const accessGranted = enrollments.some((e) => isAccessGranted(e.accessStatus));

    const records = await this.prisma.attendance.findMany({
      where: { studentId },
      include: {
        session: {
          include: {
            subject: true,
            classGroup: true,
            room: true,
            teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
          },
        },
      },
      orderBy: { session: { startTime: 'desc' } },
    });

    const present = records.filter((r) => r.status === AttendanceStatus.PRESENT).length;
    const absent = records.filter((r) => r.status === AttendanceStatus.ABSENT).length;
    const retard = records.filter((r) => r.status === AttendanceStatus.RETARD).length;
    const excuse = records.filter((r) => r.status === AttendanceStatus.EXCUSE).length;
    const total = records.length;
    const presenceRate = total > 0 ? Math.round(((present + retard) / total) * 100) : 100;

    return {
      accessGranted,
      stats: { total, present, absent, retard, excuse, presenceRate },
      records,
    };
  }

  async getTeacherAttendance(teacherId: string) {
    const sessions = await this.prisma.liveSession.findMany({
      where: { teacherId },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        room: true,
        attendances: {
          include: {
            student: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
          },
        },
      },
      orderBy: { startTime: 'desc' },
    });

    const summary = {
      totalSessions: sessions.length,
      present: sessions.filter((s) => s.teacherPresence === AttendanceStatus.PRESENT).length,
      absent: sessions.filter((s) => s.teacherPresence === AttendanceStatus.ABSENT).length,
      retard: sessions.filter((s) => s.teacherPresence === AttendanceStatus.RETARD).length,
      excuse: sessions.filter((s) => s.teacherPresence === AttendanceStatus.EXCUSE).length,
    };

    return { summary, sessions };
  }

  async getAttendanceHistory(filters: {
    classGroupId?: string;
    subjectId?: string;
    status?: AttendanceStatus;
    from?: string;
    to?: string;
    search?: string;
    limit?: number;
  }) {
    const where: any = {};
    if (filters.status) {
      where.status = filters.status;
    }

    const sessionWhere: any = {};
    if (filters.classGroupId) sessionWhere.classGroupId = filters.classGroupId;
    if (filters.subjectId) sessionWhere.subjectId = filters.subjectId;
    if (filters.from || filters.to) {
      sessionWhere.startTime = {};
      if (filters.from) sessionWhere.startTime.gte = new Date(filters.from);
      if (filters.to) {
        const endDate = new Date(filters.to);
        endDate.setHours(23, 59, 59, 999);
        sessionWhere.startTime.lte = endDate;
      }
    }
    if (Object.keys(sessionWhere).length > 0) {
      where.session = sessionWhere;
    }

    if (filters.search?.trim()) {
      const q = filters.search.trim();
      where.OR = [
        { student: { firstName: { contains: q, mode: 'insensitive' } } },
        { student: { lastName: { contains: q, mode: 'insensitive' } } },
        { student: { pseudo: { contains: q, mode: 'insensitive' } } },
        { session: { title: { contains: q, mode: 'insensitive' } } },
      ];
    }

    return this.prisma.attendance.findMany({
      where,
      take: filters.limit ? Math.min(Number(filters.limit), 200) : 100,
      include: {
        student: {
          select: { id: true, firstName: true, lastName: true, pseudo: true, levelCode: true },
        },
        session: {
          include: {
            subject: true,
            classGroup: true,
            room: true,
            teacher: { select: { id: true, firstName: true, lastName: true } },
          },
        },
      },
      orderBy: { session: { startTime: 'desc' } },
    });
  }

  async listAuditLogs(limit = 50) {
    return this.prisma.auditLog.findMany({
      take: limit,
      orderBy: { createdAt: 'desc' },
      include: {
        actor: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
      },
    });
  }

  /**
   * Historique haute volumétrie paginé côté serveur + statistiques SQL agrégées (groupBy) + cache Redis
   */
  async getAttendancePaginated(filters: {
    target?: 'STUDENTS' | 'TEACHERS';
    studentId?: string;
    parentId?: string;
    teacherId?: string;
    classGroupId?: string;
    subjectId?: string;
    status?: AttendanceStatus | string;
    from?: string;
    to?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const target = filters.target === 'TEACHERS' ? 'TEACHERS' : 'STUDENTS';
    const { page, limit, skip } = normalizePagination(filters.page, filters.limit || 12, 100);

    if (target === 'STUDENTS' && filters.studentId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { studentId: filters.studentId },
        select: { accessStatus: true },
      });
      const accessGranted = enrollments.some((e) => isAccessGranted(e.accessStatus));
      if (!accessGranted) {
        return {
          ...buildPaginatedResult([], 0, page, limit),
          accessGranted: false,
          stats: { total: 0, present: 0, absent: 0, retard: 0, excuse: 0, presenceRate: 100 },
        };
      }
    }

    const cacheKey = `scolarite:attendance:paginated:${JSON.stringify({ ...filters, target, page, limit })}`;
    const loadFn = async () => {
      if (target === 'TEACHERS') {
        const where: any = {};
        if (filters.teacherId) where.teacherId = filters.teacherId;
        if (filters.classGroupId) where.classGroupId = filters.classGroupId;
        if (filters.subjectId) where.subjectId = filters.subjectId;
        if (filters.status && filters.status !== 'ALL') {
          where.teacherPresence = filters.status as AttendanceStatus;
        }
        if (filters.from || filters.to) {
          where.startTime = {};
          if (filters.from) where.startTime.gte = new Date(filters.from);
          if (filters.to) {
            const endDate = new Date(filters.to);
            endDate.setHours(23, 59, 59, 999);
            where.startTime.lte = endDate;
          }
        }
        if (filters.search?.trim()) {
          const q = filters.search.trim();
          where.OR = [
            { title: { contains: q, mode: 'insensitive' } },
            { teacher: { firstName: { contains: q, mode: 'insensitive' } } },
            { teacher: { lastName: { contains: q, mode: 'insensitive' } } },
            { teacher: { pseudo: { contains: q, mode: 'insensitive' } } },
            { subject: { name: { contains: q, mode: 'insensitive' } } },
          ];
        }

        const statsWhere = { ...where };
        delete statsWhere.teacherPresence;

        const [total, sessions, grouped] = await Promise.all([
          this.prisma.liveSession.count({ where }),
          this.prisma.liveSession.findMany({
            where,
            skip,
            take: limit,
            include: {
              subject: true,
              classGroup: true,
              room: true,
              teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
              _count: { select: { attendances: true } },
            },
            orderBy: { startTime: 'desc' },
          }),
          this.prisma.liveSession.groupBy({
            by: ['teacherPresence'],
            where: statsWhere,
            _count: { _all: true },
          }),
        ]);

        const counts: Record<string, number> = { PRESENT: 0, ABSENT: 0, RETARD: 0, EXCUSE: 0 };
        for (const g of grouped) {
          counts[g.teacherPresence] = g._count._all;
        }
        const statTotal = counts.PRESENT + counts.ABSENT + counts.RETARD + counts.EXCUSE;
        const presenceRate =
          statTotal > 0 ? Math.round(((counts.PRESENT + counts.RETARD) / statTotal) * 100) : 100;

        const items = sessions.map((s) => ({
          id: s.id,
          recordType: 'TEACHER',
          sessionTitle: s.title,
          subjectName: s.subject?.name,
          className: s.classGroup?.name,
          teacherName: s.teacher ? `${s.teacher.firstName} ${s.teacher.lastName}` : undefined,
          teacherPseudo: s.teacher?.pseudo,
          roomName: s.room?.name || s.roomName,
          dateIso: s.startTime,
          status: s.teacherPresence,
          note: s.teacherPresenceNote,
          studentsCount: s._count?.attendances || 0,
        }));

        return {
          ...buildPaginatedResult(items, total, page, limit),
          accessGranted: true,
          stats: {
            total: statTotal,
            present: counts.PRESENT,
            absent: counts.ABSENT,
            retard: counts.RETARD,
            excuse: counts.EXCUSE,
            presenceRate,
          },
        };
      }

      const where: any = {};
      if (filters.studentId) {
        where.studentId = filters.studentId;
      } else if (filters.parentId) {
        const links = await this.prisma.parentStudent.findMany({
          where: { parentId: filters.parentId },
          select: { studentId: true },
        });
        where.studentId = { in: links.map((l) => l.studentId) };
      }

      if (filters.status && filters.status !== 'ALL') {
        where.status = filters.status as AttendanceStatus;
      }

      const sessionWhere: any = {};
      if (filters.teacherId) sessionWhere.teacherId = filters.teacherId;
      if (filters.classGroupId) sessionWhere.classGroupId = filters.classGroupId;
      if (filters.subjectId) sessionWhere.subjectId = filters.subjectId;
      if (filters.from || filters.to) {
        sessionWhere.startTime = {};
        if (filters.from) sessionWhere.startTime.gte = new Date(filters.from);
        if (filters.to) {
          const endDate = new Date(filters.to);
          endDate.setHours(23, 59, 59, 999);
          sessionWhere.startTime.lte = endDate;
        }
      }
      if (Object.keys(sessionWhere).length > 0) {
        where.session = sessionWhere;
      }

      if (filters.search?.trim()) {
        const q = filters.search.trim();
        where.OR = [
          { student: { firstName: { contains: q, mode: 'insensitive' } } },
          { student: { lastName: { contains: q, mode: 'insensitive' } } },
          { student: { pseudo: { contains: q, mode: 'insensitive' } } },
          { session: { title: { contains: q, mode: 'insensitive' } } },
          { session: { subject: { name: { contains: q, mode: 'insensitive' } } } },
        ];
      }

      const statsWhere = { ...where };
      delete statsWhere.status;

      const [total, rows, grouped] = await Promise.all([
        this.prisma.attendance.count({ where }),
        this.prisma.attendance.findMany({
          where,
          skip,
          take: limit,
          include: {
            student: {
              select: { id: true, firstName: true, lastName: true, pseudo: true, levelCode: true },
            },
            session: {
              include: {
                subject: true,
                classGroup: true,
                room: true,
                teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
              },
            },
          },
          orderBy: [{ session: { startTime: 'desc' } }, { markedAt: 'desc' }],
        }),
        this.prisma.attendance.groupBy({
          by: ['status'],
          where: statsWhere,
          _count: { _all: true },
        }),
      ]);

      const counts: Record<string, number> = { PRESENT: 0, ABSENT: 0, RETARD: 0, EXCUSE: 0 };
      for (const g of grouped) {
        counts[g.status] = g._count._all;
      }
      const statTotal = counts.PRESENT + counts.ABSENT + counts.RETARD + counts.EXCUSE;
      const presenceRate =
        statTotal > 0 ? Math.round(((counts.PRESENT + counts.RETARD) / statTotal) * 100) : 100;

      const items = rows.map((att) => ({
        id: att.id,
        recordType: 'STUDENT',
        sessionTitle: att.session?.title || 'Séance',
        subjectName: att.session?.subject?.name,
        className: att.session?.classGroup?.name,
        teacherName: att.session?.teacher
          ? `${att.session.teacher.firstName} ${att.session.teacher.lastName}`
          : undefined,
        studentName: att.student ? `${att.student.firstName} ${att.student.lastName}` : undefined,
        studentPseudo: att.student?.pseudo,
        studentLevel: att.student?.levelCode,
        roomName: att.session?.room?.name || att.session?.roomName,
        dateIso: att.session?.startTime || att.markedAt,
        status: att.status,
        note: att.note,
      }));

      return {
        ...buildPaginatedResult(items, total, page, limit),
        accessGranted: true,
        stats: {
          total: statTotal,
          present: counts.PRESENT,
          absent: counts.ABSENT,
          retard: counts.RETARD,
          excuse: counts.EXCUSE,
          presenceRate,
        },
      };
    };

    return this.cache ? this.cache.getOrSet(cacheKey, 30, loadFn) : loadFn();
  }

  async listNotifications(userId: string) {
    const cacheKey = `scolarite:notifications:${userId}`;
    const loadFn = async () =>
      this.prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 30,
      });
    return this.cache ? this.cache.getOrSet(cacheKey, 15, loadFn) : loadFn();
  }

  async markNotificationRead(id: string, userId?: string) {
    const notif = await this.prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });
    await this.cache?.invalidatePrefix(`scolarite:notifications:${userId || notif.userId}`);
    return notif;
  }

  async markAllNotificationsRead(userId: string) {
    await this.prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });
    await this.cache?.invalidatePrefix(`scolarite:notifications:${userId}`);
    return { updated: true };
  }

  // ==================== DISPONIBILITÉS ENSEIGNANTS (DIMANCHE -> SAMEDI) ====================

  async listAvailabilities(teacherId?: string) {
    const cacheKey = `scolarite:availabilities:${teacherId || 'all'}`;
    const loadFn = () =>
      this.prisma.teacherAvailability.findMany({
        where: teacherId ? { teacherId } : undefined,
        include: {
          teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        },
        orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
      });
    return this.cache ? this.cache.getOrSet(cacheKey, 60, loadFn) : loadFn();
  }

  async createAvailability(dto: {
    teacherId: string;
    dayOfWeek: number;
    startTime: string;
    endTime: string;
    mode?: SessionMode;
    note?: string;
  }) {
    const day = Number(dto.dayOfWeek);
    if (!dto.teacherId || Number.isNaN(day) || day < 0 || day > 6) {
      throw new RpcException({ statusCode: 400, message: 'Jour de semaine invalide (0=Dimanche .. 6=Samedi).' });
    }
    if (!dto.startTime || !dto.endTime || dto.endTime <= dto.startTime) {
      throw new RpcException({
        statusCode: 400,
        message: "L'heure de fin doit être postérieure à l'heure de début.",
      });
    }

    const existingSlots = await this.prisma.teacherAvailability.findMany({
      where: { teacherId: dto.teacherId, dayOfWeek: day },
    });
    const overlap = existingSlots.some(
      (s) => dto.startTime < s.endTime && dto.endTime > s.startTime,
    );
    if (overlap) {
      throw new RpcException({
        statusCode: 409,
        message: 'Ce créneau chevauche une disponibilité déjà enregistrée sur ce jour.',
      });
    }

    const created = await this.prisma.teacherAvailability.create({
      data: {
        teacherId: dto.teacherId,
        dayOfWeek: day,
        startTime: dto.startTime,
        endTime: dto.endTime,
        mode: dto.mode || SessionMode.PRESENTIEL,
        note: dto.note?.trim() || null,
      },
      include: {
        teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.teacherId,
        action: 'TEACHER_AVAILABILITY_ADDED',
        targetResource: created.id,
        details: { dayOfWeek: day, startTime: dto.startTime, endTime: dto.endTime },
      },
    });

    await this.cache?.invalidatePrefix('scolarite:availabilities:');
    return created;
  }

  async deleteAvailability(id: string, actorId?: string) {
    const existing = await this.prisma.teacherAvailability.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Créneau introuvable.' });
    }
    await this.prisma.teacherAvailability.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || existing.teacherId,
        action: 'TEACHER_AVAILABILITY_REMOVED',
        targetResource: id,
      },
    });
    await this.cache?.invalidatePrefix('scolarite:availabilities:');
    return { deleted: true, id };
  }

  // ==================== RÉUNIONS ADMINISTRATIVES ====================

  async listMeetings(targetAudience?: string) {
    const where: any = {};
    if (targetAudience) where.targetAudience = targetAudience;
    return this.prisma.adminMeeting.findMany({
      where,
      orderBy: { startTime: 'desc' },
    });
  }

  async createMeeting(dto: {
    title: string;
    description?: string;
    createdBy: string;
    targetAudience?: string;
    classGroupId?: string;
    startTime: string;
    endTime?: string;
  }) {
    if (!dto.title?.trim() || !dto.startTime) {
      throw new RpcException({ statusCode: 400, message: 'Titre et date de réunion obligatoires.' });
    }
    const created = await this.prisma.adminMeeting.create({
      data: {
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        createdBy: dto.createdBy || 'system',
        targetAudience: dto.targetAudience || 'all_parents',
        classGroupId: dto.classGroupId || null,
        roomName: `meeting-${randomUUID().slice(0, 8)}`,
        startTime: new Date(dto.startTime),
        endTime: dto.endTime ? new Date(dto.endTime) : null,
        status: 'SCHEDULED',
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.createdBy || null,
        action: 'MEETING_CREATED',
        targetResource: created.id,
        details: { title: created.title, targetAudience: created.targetAudience },
      },
    });
    return created;
  }

  async updateMeeting(dto: {
    id: string;
    title?: string;
    description?: string;
    targetAudience?: string;
    classGroupId?: string;
    startTime?: string;
    endTime?: string;
    status?: string;
    replayUrl?: string | null;
    isReplayPublic?: boolean;
    actorId?: string;
  }) {
    const existing = await this.prisma.adminMeeting.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Réunion introuvable.' });
    }
    return this.prisma.adminMeeting.update({
      where: { id: dto.id },
      data: {
        title: dto.title?.trim() ?? existing.title,
        description: dto.description !== undefined ? dto.description?.trim() || null : existing.description,
        targetAudience: dto.targetAudience ?? existing.targetAudience,
        classGroupId: dto.classGroupId !== undefined ? dto.classGroupId || null : existing.classGroupId,
        startTime: dto.startTime ? new Date(dto.startTime) : existing.startTime,
        endTime: dto.endTime !== undefined ? (dto.endTime ? new Date(dto.endTime) : null) : existing.endTime,
        status: dto.status ? dto.status.toUpperCase() : existing.status,
        replayUrl: dto.replayUrl !== undefined ? dto.replayUrl || null : existing.replayUrl,
        isReplayPublic: dto.isReplayPublic !== undefined ? Boolean(dto.isReplayPublic) : existing.isReplayPublic,
      },
    });
  }

  async deleteMeeting(id: string, actorId?: string) {
    const existing = await this.prisma.adminMeeting.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Réunion introuvable.' });
    }
    await this.prisma.adminMeeting.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action: 'MEETING_DELETED',
        targetResource: id,
        details: { title: existing.title },
      },
    });
    return { deleted: true, id };
  }

  // ==================== DEMANDES DE COURS PARTICULIERS ====================

  async listPrivateRequests(filters: { requesterId?: string; studentId?: string; status?: string }) {
    const where: any = {};
    if (filters.requesterId) where.requesterId = filters.requesterId;
    if (filters.studentId) where.studentId = filters.studentId;
    if (filters.status && filters.status !== 'ALL') where.status = filters.status;
    const items = await this.prisma.privateCourseRequest.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    const userIds = Array.from(
      new Set(items.flatMap((i) => [i.requesterId, i.studentId, i.teacherId]).filter(Boolean) as string[]),
    );
    const profiles =
      userIds.length > 0
        ? await this.prisma.profile.findMany({
            where: { id: { in: userIds } },
            select: { id: true, firstName: true, lastName: true, role: true, pseudo: true },
          })
        : [];
    const byId = new Map(profiles.map((p) => [p.id, p]));
    return items.map((i) => ({
      ...i,
      requester: byId.get(i.requesterId) || null,
      student: byId.get(i.studentId) || null,
      teacher: i.teacherId ? byId.get(i.teacherId) || null : null,
    }));
  }

  async createPrivateRequest(dto: {
    requesterId: string;
    studentId?: string;
    subjectName: string;
    teacherId?: string;
    objective: string;
    preferredDate: string;
    hoursCount?: number;
    notes?: string;
  }) {
    if (!dto.requesterId || !dto.subjectName?.trim() || !dto.objective?.trim() || !dto.preferredDate?.trim()) {
      throw new RpcException({ statusCode: 400, message: 'Matière, objectif et créneau souhaité obligatoires.' });
    }
    const created = await this.prisma.privateCourseRequest.create({
      data: {
        requesterId: dto.requesterId,
        studentId: dto.studentId || dto.requesterId,
        subjectName: dto.subjectName.trim(),
        teacherId: dto.teacherId || null,
        objective: dto.objective.trim(),
        preferredDate: dto.preferredDate.trim(),
        hoursCount: Math.max(1, Number(dto.hoursCount) || 2),
        notes: dto.notes?.trim() || null,
        status: 'EN_ATTENTE',
      },
    });
    const admins = await this.prisma.profile.findMany({
      where: { role: { in: [UserRole.ADMIN, UserRole.DIRECTION, UserRole.SUPER_ADMIN] } },
      select: { id: true },
    });
    if (admins.length > 0) {
      await this.prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          type: 'alert',
          title: 'Nouvelle demande de cours particulier',
          message: `${created.subjectName} (${created.hoursCount}h) — ${created.preferredDate}`,
          linkUrl: '/admin/demandes',
        })),
      });
    }
    return created;
  }

  async updatePrivateRequestStatus(dto: {
    id: string;
    status: 'EN_ATTENTE' | 'ACCEPTEE' | 'REFUSEE';
    adminNote?: string;
    actorId?: string;
  }) {
    const existing = await this.prisma.privateCourseRequest.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Demande introuvable.' });
    }
    const updated = await this.prisma.privateCourseRequest.update({
      where: { id: dto.id },
      data: {
        status: dto.status,
        adminNote: dto.adminNote !== undefined ? dto.adminNote?.trim() || null : existing.adminNote,
      },
    });
    await this.prisma.notification.create({
      data: {
        userId: existing.requesterId,
        type: 'announcement',
        title: `Demande de cours particulier : ${dto.status}`,
        message: `${existing.subjectName}${dto.adminNote ? ` — ${dto.adminNote}` : ''}`,
        linkUrl: '/demandes',
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'PRIVATE_REQUEST_UPDATED',
        targetResource: dto.id,
        details: { status: dto.status, subjectName: existing.subjectName },
      },
    });
    return updated;
  }

  // ==================== PRISE DE RDV ADMINISTRATION ====================

  async listAppointments(filters: { requesterId?: string; status?: string }) {
    const where: any = {};
    if (filters.requesterId) where.requesterId = filters.requesterId;
    if (filters.status && filters.status !== 'ALL') where.status = filters.status;
    const items = await this.prisma.appointment.findMany({
      where,
      orderBy: { createdAt: 'desc' },
    });
    const userIds = Array.from(new Set(items.map((i) => i.requesterId)));
    const profiles =
      userIds.length > 0
        ? await this.prisma.profile.findMany({
            where: { id: { in: userIds } },
            select: { id: true, firstName: true, lastName: true, role: true, pseudo: true },
          })
        : [];
    const byId = new Map(profiles.map((p) => [p.id, p]));
    return items.map((i) => ({ ...i, requester: byId.get(i.requesterId) || null }));
  }

  async createAppointment(dto: {
    requesterId: string;
    subject: string;
    message?: string;
    preferredDate: string;
  }) {
    if (!dto.requesterId || !dto.subject?.trim() || !dto.preferredDate?.trim()) {
      throw new RpcException({ statusCode: 400, message: 'Objet et date souhaitée obligatoires.' });
    }
    const created = await this.prisma.appointment.create({
      data: {
        requesterId: dto.requesterId,
        subject: dto.subject.trim(),
        message: dto.message?.trim() || null,
        preferredDate: dto.preferredDate.trim(),
        status: 'EN_ATTENTE',
      },
    });
    const admins = await this.prisma.profile.findMany({
      where: { role: { in: [UserRole.ADMIN, UserRole.DIRECTION, UserRole.SUPER_ADMIN] } },
      select: { id: true },
    });
    if (admins.length > 0) {
      await this.prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          type: 'alert',
          title: 'Nouvelle demande de RDV',
          message: `${created.subject} — souhaité : ${created.preferredDate}`,
          linkUrl: '/admin/demandes',
        })),
      });
    }
    return created;
  }

  async updateAppointmentStatus(dto: {
    id: string;
    status: 'EN_ATTENTE' | 'CONFIRME' | 'ANNULE';
    confirmedSlot?: string;
    adminNote?: string;
    actorId?: string;
  }) {
    const existing = await this.prisma.appointment.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'RDV introuvable.' });
    }
    const updated = await this.prisma.appointment.update({
      where: { id: dto.id },
      data: {
        status: dto.status,
        confirmedSlot: dto.confirmedSlot !== undefined ? dto.confirmedSlot?.trim() || null : existing.confirmedSlot,
        adminNote: dto.adminNote !== undefined ? dto.adminNote?.trim() || null : existing.adminNote,
      },
    });
    await this.prisma.notification.create({
      data: {
        userId: existing.requesterId,
        type: 'announcement',
        title: `Rendez-vous administration : ${dto.status}`,
        message: `${existing.subject}${dto.confirmedSlot ? ` — Créneau : ${dto.confirmedSlot}` : ''}`,
        linkUrl: '/demandes',
      },
    });
    return updated;
  }

  // ==================== ÉVALUATIONS DE COURS / ENSEIGNANTS ====================

  async listEvaluations(filters: { subjectId?: string; studentId?: string }) {
    const where: any = {};
    if (filters.subjectId) where.subjectId = filters.subjectId;
    if (filters.studentId) where.studentId = filters.studentId;
    return this.prisma.courseEvaluation.findMany({
      where,
      include: {
        subject: { select: { id: true, name: true, levelCode: true } },
        student: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async createEvaluation(dto: {
    subjectId: string;
    studentId: string;
    rating: number;
    comment?: string;
  }) {
    const rating = Math.min(5, Math.max(1, Math.round(Number(dto.rating) || 0)));
    if (!dto.subjectId || !dto.studentId || rating < 1) {
      throw new RpcException({ statusCode: 400, message: 'Matière, élève et note (1 à 5) obligatoires.' });
    }
    return this.prisma.courseEvaluation.upsert({
      where: {
        subjectId_studentId: { subjectId: dto.subjectId, studentId: dto.studentId },
      },
      update: { rating, comment: dto.comment?.trim() || null },
      create: {
        subjectId: dto.subjectId,
        studentId: dto.studentId,
        rating,
        comment: dto.comment?.trim() || null,
      },
      include: {
        subject: { select: { id: true, name: true, levelCode: true } },
        student: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
      },
    });
  }
}
