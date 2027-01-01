import { Injectable, OnModuleInit, OnModuleDestroy, Optional } from '@nestjs/common';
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
import { randomUUID, randomBytes } from 'crypto';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';

@Injectable()
export class ScolariteService implements OnModuleInit, OnModuleDestroy {
  private sessionReminderTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: RedisCacheService,
  ) {}

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    // Rappels automatiques 24h avant les séances (vérification toutes les 15 min)
    this.sessionReminderTimer = setInterval(() => {
      void this.sendUpcomingSessionReminders().catch(() => {});
    }, 15 * 60 * 1000);
  }

  onModuleDestroy() {
    if (this.sessionReminderTimer) clearInterval(this.sessionReminderTimer);
  }

  async sendUpcomingSessionReminders() {
    const now = new Date();
    const in24h = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const sessions = await this.prisma.liveSession.findMany({
      where: {
        status: 'SCHEDULED',
        startTime: { gte: now, lte: in24h },
      },
      include: {
        subject: { select: { name: true } },
        classGroup: {
          include: {
            enrollments: { select: { studentId: true, parentId: true } },
          },
        },
      },
      take: 30,
    });

    for (const sess of sessions) {
      const markerKey = `SESSION_REMINDER_24H:${sess.id}`;
      const already = await this.prisma.auditLog.findFirst({
        where: { action: 'SESSION_REMINDER_SENT', targetResource: markerKey },
      });
      if (already) continue;

      const userIds = new Set<string>();
      if (sess.teacherId) userIds.add(sess.teacherId);
      for (const e of sess.classGroup?.enrollments || []) {
        if (e.studentId) userIds.add(e.studentId);
        if (e.parentId) userIds.add(e.parentId);
      }

      if (userIds.size > 0) {
        const when = new Date(sess.startTime).toLocaleString('fr-FR', {
          day: '2-digit',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        });
        await this.prisma.notification.createMany({
          data: Array.from(userIds).map((uid) => ({
            userId: uid,
            type: 'SESSION_REMINDER',
            title: `Rappel de séance — ${sess.subject?.name || sess.title}`,
            message: `Votre séance "${sess.title}" débute le ${when}.`,
            linkUrl: uid === sess.teacherId ? '/prof/planning' : '/etudiant/planning',
          })),
        });
      }

      await this.prisma.auditLog.create({
        data: {
          actorId: null,
          action: 'SESSION_REMINDER_SENT',
          targetResource: markerKey,
          details: { sessionId: sess.id, notifiedUsers: userIds.size },
        },
      });
    }
  }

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
    const rooms = await this.prisma.room.findMany({
      orderBy: { name: 'asc' },
      include: {
        liveSessions: {
          select: { id: true, startTime: true, endTime: true, status: true },
        },
      },
    });
    // Capacité horaire de référence hebdomadaire d'une salle (Dim-Sam : 42h)
    const WEEKLY_CAPACITY_HOURS = 42;
    const now = new Date();
    const startOfWeek = new Date(now.getFullYear(), now.getMonth(), now.getDate() - now.getDay(), 0, 0, 0, 0);
    const endOfWeek = new Date(startOfWeek.getTime() + 7 * 86400000);

    return rooms.map((r) => {
      const totalSessions = r.liveSessions.length;
      const weekSessions = r.liveSessions.filter((s) => {
        const t = new Date(s.startTime).getTime();
        return t >= startOfWeek.getTime() && t < endOfWeek.getTime() && s.status !== 'CANCELLED';
      });
      const weekHours = Math.round(
        weekSessions.reduce((acc, s) => {
          const h = Math.max(0.5, (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 3600000);
          return acc + h;
        }, 0) * 10,
      ) / 10;
      const occupancyRate = Math.min(100, Math.round((weekHours / WEEKLY_CAPACITY_HOURS) * 100));
      return {
        id: r.id,
        name: r.name,
        campus: r.campus,
        capacity: r.capacity,
        isVirtual: r.isVirtual,
        totalSessions,
        weekSessionsCount: weekSessions.length,
        weekHours,
        occupancyRate,
      };
    });
  }

  async createRoom(dto: { name: string; campus?: string; capacity?: number; isVirtual?: boolean }) {
    return this.prisma.room.create({
      data: {
        name: dto.name.trim(),
        campus: dto.campus?.trim() || 'Campus Sidi Bel Abbès',
        capacity: Math.max(1, Number(dto.capacity || 30)),
        isVirtual: Boolean(dto.isVirtual),
      },
    });
  }

  async updateRoom(dto: { id: string; name?: string; campus?: string; capacity?: number; isVirtual?: boolean }) {
    return this.prisma.room.update({
      where: { id: dto.id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
        ...(dto.campus !== undefined ? { campus: dto.campus.trim() } : {}),
        ...(dto.capacity !== undefined ? { capacity: Math.max(1, Number(dto.capacity)) } : {}),
        ...(dto.isVirtual !== undefined ? { isVirtual: Boolean(dto.isVirtual) } : {}),
      },
    });
  }

  async deleteRoom(id: string) {
    const activeCount = await this.prisma.liveSession.count({
      where: { roomId: id, status: { in: ['SCHEDULED', 'LIVE'] } },
    });
    if (activeCount > 0) {
      throw new RpcException({
        statusCode: 409,
        message: `Impossible de supprimer cette salle : ${activeCount} séance(s) planifiée(s) ou en direct y sont rattachées.`,
      });
    }
    return this.prisma.room.delete({ where: { id } });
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
        attendances: {
          include: {
            student: {
              select: { id: true, firstName: true, lastName: true, email: true, pseudo: true, role: true },
            },
          },
        },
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
    replayUrl?: string | null;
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
        replayUrl:
          dto.replayUrl !== undefined ? (dto.replayUrl?.trim() || null) : existing.replayUrl,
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

    // Auto-émargement de l'enseignant : si l'appel des élèves est validé et que le prof n'est pas encore pointé,
    // on le marque automatiquement PRÉSENT (un Admin/Vie Scolaire peut toujours le modifier manuellement ensuite).
    try {
      const sess = await this.prisma.liveSession.findUnique({
        where: { id: dto.sessionId },
        select: { teacherId: true },
      });
      if (sess?.teacherId && (dto.records || []).length > 0) {
        const alreadyIncluded = (dto.records || []).some((r) => r.studentId === sess.teacherId);
        if (!alreadyIncluded) {
          const existingTeacherAtt = await this.prisma.attendance.findUnique({
            where: {
              sessionId_studentId: { sessionId: dto.sessionId, studentId: sess.teacherId },
            },
          });
          if (!existingTeacherAtt) {
            await this.prisma.attendance.create({
              data: {
                sessionId: dto.sessionId,
                studentId: sess.teacherId,
                status: AttendanceStatus.PRESENT,
                note: 'Présence automatique (appel des élèves validé)',
              },
            });
          }
          await this.prisma.liveSession.update({
            where: { id: dto.sessionId },
            data: {
              teacherPresence: AttendanceStatus.PRESENT,
              teacherPresenceNote: 'Présence automatique (appel des élèves validé)',
            },
          });
        }
      }
    } catch {
      // Non bloquant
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
            linkUrl: '/parent/planning?tab=presences',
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

      const where: any = { student: { role: 'ETUDIANT' } };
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
    specificDate?: string;
    startTime: string;
    endTime: string;
    mode?: SessionMode;
    note?: string;
  }) {
    let specificDateObj: Date | null = null;
    if (dto.specificDate) {
      const parsed = new Date(`${dto.specificDate.slice(0, 10)}T00:00:00.000Z`);
      if (!Number.isNaN(parsed.getTime())) {
        specificDateObj = parsed;
      }
    }
    const day = specificDateObj ? specificDateObj.getUTCDay() : Number(dto.dayOfWeek);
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
      where: specificDateObj
        ? { teacherId: dto.teacherId, specificDate: specificDateObj }
        : { teacherId: dto.teacherId, dayOfWeek: day, specificDate: null },
    });
    const overlap = existingSlots.some(
      (s) => dto.startTime < s.endTime && dto.endTime > s.startTime,
    );
    if (overlap) {
      throw new RpcException({
        statusCode: 409,
        message: specificDateObj
          ? 'Ce créneau chevauche une disponibilité déjà enregistrée à cette date.'
          : 'Ce créneau chevauche une disponibilité déjà enregistrée sur ce jour.',
      });
    }

    const created = await this.prisma.teacherAvailability.create({
      data: {
        teacherId: dto.teacherId,
        dayOfWeek: day,
        specificDate: specificDateObj,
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
          linkUrl: '/admin/demandes?tab=cours',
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
          linkUrl: '/admin/demandes?tab=rdv',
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

  /**
   * Déclaration urgente d'absence / retard par l'enseignant lui-même
   * Notifie immédiatement la Vie Scolaire, l'Administration et la Direction.
   */
  async reportTeacherAbsenceAlert(dto: {
    teacherId: string;
    kind: 'ABSENT' | 'RETARD';
    date?: string;
    estimatedDelayMinutes?: number;
    reason: string;
  }) {
    if (!dto.teacherId || !dto.reason?.trim()) {
      throw new RpcException({
        statusCode: 400,
        message: 'Le motif de la déclaration est obligatoire.',
      });
    }

    const teacher = await this.prisma.profile.findUnique({
      where: { id: dto.teacherId },
      select: { id: true, firstName: true, lastName: true, pseudo: true },
    });
    const teacherName = teacher
      ? `${teacher.firstName || ''} ${teacher.lastName || ''}`.trim() || teacher.pseudo
      : 'Un enseignant';
    const label = dto.kind === 'RETARD' ? 'Retard urgent' : 'Absence urgente';
    const delayInfo =
      dto.kind === 'RETARD' && dto.estimatedDelayMinutes
        ? ` (estimé : ${dto.estimatedDelayMinutes} min)`
        : '';
    const dateStr = dto.date || new Date().toISOString().slice(0, 10);

    const staff = await this.prisma.profile.findMany({
      where: { role: { in: ['VIE_SCOLAIRE', 'ADMIN', 'DIRECTION', 'SUPER_ADMIN'] as any } },
      select: { id: true },
    });

    if (staff.length > 0 && this.prisma.notification?.createMany) {
      await this.prisma.notification.createMany({
        data: staff.map((s) => ({
          userId: s.id,
          type: 'TEACHER_URGENT_ABSENCE',
          title: `${label} — ${teacherName}`,
          message: `${teacherName} signale un(e) ${dto.kind.toLowerCase()} le ${dateStr}${delayInfo}. Motif : ${dto.reason.trim()}`,
          linkUrl: '/admin/presences',
        })),
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.teacherId,
        action: 'TEACHER_URGENT_ABSENCE_DECLARED',
        targetResource: dto.teacherId,
        details: {
          kind: dto.kind,
          date: dateStr,
          estimatedDelayMinutes: dto.estimatedDelayMinutes || null,
          reason: dto.reason.trim(),
        },
      },
    });

    return {
      success: true,
      notifiedCount: staff.length,
      message: `${label} transmis immédiatement à la Vie Scolaire et à l'Administration (${staff.length} responsable(s) notifié(s)).`,
    };
  }

  // ==================== CONTRATS & PAIE ENSEIGNANTS (DA) ====================

  async getTeacherPayrollSummary(teacherId: string) {
    const [contract, payments, sessions] = await Promise.all([
      this.prisma.teacherContract.findFirst({
        where: { teacherId, active: true },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.teacherPayment.findMany({
        where: { teacherId },
        orderBy: { periodLabel: 'desc' },
      }),
      this.prisma.liveSession.findMany({
        where: { teacherId },
        include: {
          subject: { select: { id: true, name: true } },
          classGroup: { select: { id: true, name: true } },
        },
        orderBy: { startTime: 'desc' },
        take: 100,
      }),
    ]);

    const hourlyRateDa = contract?.hourlyRateDa ?? 1500;
    const now = new Date();
    const currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;

    const countedSessions = sessions.map((s) => {
      const start = new Date(s.startTime).getTime();
      const end = new Date(s.endTime).getTime();
      const durationHours = Math.max(0.5, Math.round(((end - start) / 3600000) * 100) / 100);
      const isPaidPresence =
        s.teacherPresence === 'PRESENT' || s.teacherPresence === 'RETARD';
      const d = new Date(s.startTime);
      const monthKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      return {
        id: s.id,
        title: s.title,
        subjectName: s.subject?.name || '—',
        className: s.classGroup?.name || '—',
        startTime: s.startTime,
        durationHours,
        teacherPresence: s.teacherPresence,
        isRemunerated: isPaidPresence,
        estimatedDa: isPaidPresence ? Math.round(durationHours * hourlyRateDa) : 0,
        monthKey,
      };
    });

    const currentMonthHours = Math.round(
      countedSessions
        .filter((s) => s.isRemunerated && s.monthKey === currentMonthKey)
        .reduce((acc, s) => acc + s.durationHours, 0) * 100,
    ) / 100;

    const totalRemuneratedHours = Math.round(
      countedSessions
        .filter((s) => s.isRemunerated)
        .reduce((acc, s) => acc + s.durationHours, 0) * 100,
    ) / 100;

    const currentMonthEstimatedDa = Math.round(currentMonthHours * hourlyRateDa);
    const totalPaidDa = payments
      .filter((p) => p.status === 'PAYE')
      .reduce((acc, p) => acc + p.netAmountDa, 0);

    return {
      teacherId,
      currentMonthKey,
      contract: contract || {
        contractType: 'VACATAIRE',
        hourlyRateDa,
        active: true,
        isDefault: true,
      },
      hourlyRateDa,
      currentMonthHours,
      currentMonthEstimatedDa,
      totalRemuneratedHours,
      totalPaidDa,
      payments,
      sessions: countedSessions,
    };
  }

  async upsertTeacherContract(dto: {
    teacherId: string;
    contractType?: string;
    hourlyRateDa: number;
    note?: string;
  }) {
    await this.prisma.teacherContract.updateMany({
      where: { teacherId: dto.teacherId, active: true },
      data: { active: false },
    });
    return this.prisma.teacherContract.create({
      data: {
        teacherId: dto.teacherId,
        contractType: dto.contractType || 'VACATAIRE',
        hourlyRateDa: Math.max(0, Math.round(dto.hourlyRateDa || 1500)),
        note: dto.note || null,
        active: true,
      },
    });
  }

  async createTeacherPayment(dto: {
    teacherId: string;
    periodLabel: string;
    hoursWorked: number;
    hourlyRateDa: number;
    bonusOrDeductionDa?: number;
    note?: string;
    recordedById?: string;
  }) {
    const gross = Math.round((dto.hoursWorked || 0) * (dto.hourlyRateDa || 0));
    const adj = Math.round(dto.bonusOrDeductionDa || 0);
    const net = Math.max(0, gross + adj);
    return this.prisma.teacherPayment.create({
      data: {
        teacherId: dto.teacherId,
        periodLabel: dto.periodLabel,
        hoursWorked: dto.hoursWorked || 0,
        hourlyRateDa: Math.round(dto.hourlyRateDa || 0),
        grossAmountDa: gross,
        bonusOrDeductionDa: adj,
        netAmountDa: net,
        status: 'EN_ATTENTE',
        note: dto.note || null,
        recordedById: dto.recordedById || null,
      },
    });
  }

  async markTeacherPaymentPaid(dto: {
    id: string;
    method?: string;
    reference?: string;
    recordedById?: string;
  }) {
    return this.prisma.teacherPayment.update({
      where: { id: dto.id },
      data: {
        status: 'PAYE',
        method: (dto.method as any) || 'VIREMENT',
        reference: dto.reference || `PAIE-${Date.now().toString().slice(-6)}`,
        paidAt: new Date(),
        recordedById: dto.recordedById || null,
      },
    });
  }

  // ==================== TABLEAU BI DIRECTION AVANCÉ ====================

  async getDirectionBi() {
    const [enrollments, materials, assignments, teachers, availabilities, sessions, rooms] =
      await Promise.all([
        this.prisma.enrollment.findMany({
          select: { createdAt: true, totalAmountDa: true, discountAmountDa: true },
          orderBy: { createdAt: 'asc' },
        }),
        this.prisma.courseMaterial.findMany({
          include: {
            subject: { select: { name: true } },
          },
        }),
        this.prisma.assignment.findMany({
          include: {
            subject: { select: { name: true } },
          },
        }),
        this.prisma.profile.findMany({
          where: { role: 'PROF', isActive: true },
          select: { id: true, firstName: true, lastName: true },
        }),
        this.prisma.teacherAvailability.findMany({
          select: { teacherId: true, startTime: true, endTime: true },
        }),
        this.prisma.liveSession.findMany({
          select: { teacherId: true, startTime: true, endTime: true, status: true },
        }),
        this.listRooms(),
      ]);

    // 1. Évolution des inscriptions par semaine / mois / année
    const enrollByWeekMap = new Map<string, { label: string; count: number; revenueDa: number }>();
    const enrollByMonthMap = new Map<string, { label: string; count: number; revenueDa: number }>();
    const enrollByYearMap = new Map<string, { label: string; count: number; revenueDa: number }>();

    for (const e of enrollments) {
      const d = new Date(e.createdAt);
      const net = Math.max(0, (e.totalAmountDa || 0) - (e.discountAmountDa || 0));

      // Semaine (ISO approx)
      const startOfYear = new Date(d.getFullYear(), 0, 1);
      const weekNum = Math.ceil((((d.getTime() - startOfYear.getTime()) / 86400000) + startOfYear.getDay() + 1) / 7);
      const wKey = `${d.getFullYear()}-S${String(weekNum).padStart(2, '0')}`;
      const wPrev = enrollByWeekMap.get(wKey) || { label: `S${weekNum} · ${d.getFullYear()}`, count: 0, revenueDa: 0 };
      wPrev.count += 1;
      wPrev.revenueDa += net;
      enrollByWeekMap.set(wKey, wPrev);

      // Mois
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = d.toLocaleDateString('fr-FR', { month: 'short', year: '2-digit' });
      const prev = enrollByMonthMap.get(key) || { label, count: 0, revenueDa: 0 };
      prev.count += 1;
      prev.revenueDa += net;
      enrollByMonthMap.set(key, prev);

      // Année
      const yKey = String(d.getFullYear());
      const yPrev = enrollByYearMap.get(yKey) || { label: yKey, count: 0, revenueDa: 0 };
      yPrev.count += 1;
      yPrev.revenueDa += net;
      enrollByYearMap.set(yKey, yPrev);
    }

    // 1b. État & évolution du catalogue
    const offersList = await this.prisma.offer.findMany({
      include: { _count: { select: { enrollmentItems: true } } },
      orderBy: { createdAt: 'desc' },
    });
    const catalogueStats = {
      total: offersList.length,
      active: offersList.filter((o) => o.status === 'ACTIF').length,
      archived: offersList.filter((o) => o.status === 'ARCHIVE').length,
      draft: offersList.filter((o) => o.status === 'BROUILLON').length,
      topOffers: [...offersList]
        .sort((a, b) => (b._count?.enrollmentItems || 0) - (a._count?.enrollmentItems || 0))
        .slice(0, 5)
        .map((o) => ({
          id: o.id,
          title: o.title,
          priceDa: o.priceDa,
          status: o.status,
          enrollmentsCount: o._count?.enrollmentItems || 0,
        })),
    };

    // 2. Ressources pédagogiques (supports + devoirs) par matière
    const resBySubjectMap = new Map<string, { subject: string; materials: number; assignments: number; total: number }>();
    for (const m of materials) {
      const name = m.subject?.name || 'Autre';
      const cur = resBySubjectMap.get(name) || { subject: name, materials: 0, assignments: 0, total: 0 };
      cur.materials += 1;
      cur.total += 1;
      resBySubjectMap.set(name, cur);
    }
    for (const a of assignments) {
      const name = a.subject?.name || 'Autre';
      const cur = resBySubjectMap.get(name) || { subject: name, materials: 0, assignments: 0, total: 0 };
      cur.assignments += 1;
      cur.total += 1;
      resBySubjectMap.set(name, cur);
    }

    // 3. Charge vs disponibilités enseignants
    const parseMinutes = (hhmm: string) => {
      const [h, m] = String(hhmm || '0:0').split(':').map(Number);
      return (h || 0) * 60 + (m || 0);
    };
    const teacherLoad = teachers.map((t) => {
      const availHours = Math.round(
        availabilities
          .filter((a) => a.teacherId === t.id)
          .reduce((acc, a) => acc + Math.max(0, (parseMinutes(a.endTime) - parseMinutes(a.startTime)) / 60), 0) * 10,
      ) / 10;
      const scheduledHours = Math.round(
        sessions
          .filter((s) => s.teacherId === t.id && s.status !== 'CANCELLED')
          .reduce((acc, s) => acc + Math.max(0.5, (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 3600000), 0) * 10,
      ) / 10;
      return {
        id: t.id,
        name: `${t.firstName || ''} ${t.lastName || ''}`.trim() || 'Prof',
        availableHours: availHours,
        scheduledHours,
      };
    });

    // 4. Occupation globale des salles
    const avgRoomOccupancy =
      rooms.length > 0
        ? Math.round(rooms.reduce((acc, r) => acc + r.occupancyRate, 0) / rooms.length)
        : 0;

    return {
      totalEnrollments: enrollments.length,
      totalResources: materials.length + assignments.length,
      totalMaterials: materials.length,
      totalAssignments: assignments.length,
      avgRoomOccupancy,
      enrollmentsByWeek: Array.from(enrollByWeekMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, v]) => ({ key, ...v })),
      enrollmentsByMonth: Array.from(enrollByMonthMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, v]) => ({ key, ...v })),
      enrollmentsByYear: Array.from(enrollByYearMap.entries())
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, v]) => ({ key, ...v })),
      catalogueStats,
      resourcesBySubject: Array.from(resBySubjectMap.values())
        .sort((a, b) => b.total - a.total)
        .slice(0, 8),
      teacherLoad: teacherLoad.sort((a, b) => b.scheduledHours - a.scheduledHours).slice(0, 8),
      topRooms: [...rooms].sort((a, b) => b.occupancyRate - a.occupancyRate).slice(0, 6),
    };
  }

  async recordSiteVisit() {
    const todayKey = new Date().toISOString().slice(0, 10);
    await this.prisma.auditLog.create({
      data: {
        actorId: null,
        action: 'PUBLIC_SITE_VISIT',
        targetResource: todayKey,
        details: { path: '/' },
      },
    });
    return { ok: true };
  }

  async getSiteVisits() {
    const [total, todayCount] = await Promise.all([
      this.prisma.auditLog.count({ where: { action: 'PUBLIC_SITE_VISIT' } }),
      this.prisma.auditLog.count({
        where: { action: 'PUBLIC_SITE_VISIT', targetResource: new Date().toISOString().slice(0, 10) },
      }),
    ]);
    return { total, todayCount };
  }

  // ==================== VITRINE PUBLIQUE (CONTACT & CANDIDATURES PROF) ====================

  private async notifyStaffPublicInquiry(title: string, message: string, type: string) {
    const staff = await this.prisma.profile.findMany({
      where: { role: { in: ['ADMIN', 'DIRECTION', 'SUPER_ADMIN'] }, isActive: true },
      select: { id: true },
    });
    if (staff.length > 0) {
      await this.prisma.notification.createMany({
        data: staff.map((s) => ({
          userId: s.id,
          type,
          title,
          message,
          linkUrl: '/admin/demandes?tab=vitrine',
        })),
      });
    }
    return staff.length;
  }

  async submitPublicContact(dto: {
    fullName: string;
    email?: string;
    phone?: string;
    subject?: string;
    message: string;
  }) {
    const fullName = String(dto.fullName || '').trim();
    const message = String(dto.message || '').trim();
    if (!fullName || !message) {
      throw new RpcException({ statusCode: 400, message: 'Nom complet et message obligatoires.' });
    }
    const created = await this.prisma.auditLog.create({
      data: {
        actorId: null,
        action: 'PUBLIC_CONTACT',
        targetResource: fullName,
        details: {
          fullName,
          email: dto.email?.trim() || null,
          phone: dto.phone?.trim() || null,
          subject: dto.subject?.trim() || 'Demande d’information',
          message,
        },
      },
    });
    await this.notifyStaffPublicInquiry(
      `Nouveau message vitrine — ${fullName}`,
      `${dto.subject || 'Contact'} : ${message.slice(0, 140)}`,
      'PUBLIC_CONTACT',
    );
    return { success: true, id: created.id, message: 'Votre message a bien été envoyé à l’équipe.' };
  }

  async submitTeacherApplication(dto: {
    fullName: string;
    email?: string;
    phone: string;
    whatsapp?: string;
    specialty: string;
    experience?: string;
    message?: string;
  }) {
    const fullName = String(dto.fullName || '').trim();
    const phone = String(dto.phone || '').trim();
    const specialty = String(dto.specialty || '').trim();
    if (!fullName || !phone || !specialty) {
      throw new RpcException({ statusCode: 400, message: 'Nom, téléphone et spécialité obligatoires.' });
    }
    const created = await this.prisma.auditLog.create({
      data: {
        actorId: null,
        action: 'PUBLIC_TEACHER_APPLICATION',
        targetResource: fullName,
        details: {
          fullName,
          email: dto.email?.trim() || null,
          phone,
          whatsapp: dto.whatsapp?.trim() || phone,
          specialty,
          experience: dto.experience?.trim() || null,
          message: dto.message?.trim() || null,
        },
      },
    });
    await this.notifyStaffPublicInquiry(
      `Candidature Enseignant — ${fullName} (${specialty})`,
      `Tél : ${phone}${dto.experience ? ` • Exp : ${dto.experience}` : ''}`,
      'PUBLIC_TEACHER_APPLICATION',
    );
    return { success: true, id: created.id, message: 'Votre candidature a bien été transmise à la Direction.' };
  }

  async listPublicInquiries() {
    const rows = await this.prisma.auditLog.findMany({
      where: {
        action: {
          in: ['PUBLIC_CONTACT', 'PUBLIC_TEACHER_APPLICATION', 'PUBLIC_PRE_ENROLLMENT'],
        },
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    });
    return rows.map((r) => ({
      id: r.id,
      type: r.action,
      createdAt: r.createdAt,
      ...(typeof r.details === 'object' && r.details ? (r.details as Record<string, any>) : {}),
    }));
  }

  async submitPreEnrollment(dto: {
    enrollmentType?: string;
    studentFirstName: string;
    studentLastName: string;
    studentLevel: string;
    parentFirstName?: string;
    parentLastName?: string;
    parentEmail: string;
    parentPhone: string;
    campus?: string;
    paymentMode?: string;
    offerIds?: string[];
    offerTitles?: string[];
    totalAmountDa?: number;
  }) {
    const enrollmentType =
      dto.enrollmentType === 'STUDENT_ONLY' ? 'STUDENT_ONLY' : 'PARENT_AND_CHILD';
    const sFirst = String(dto.studentFirstName || '').trim();
    const sLast = String(dto.studentLastName || '').trim();
    const pEmail = String(dto.parentEmail || '').trim().toLowerCase();
    const pPhone = String(dto.parentPhone || '').trim();
    if (!sFirst || !sLast || !pEmail || !pPhone) {
      throw new RpcException({
        statusCode: 400,
        message: 'Nom/prénom, email et téléphone obligatoires.',
      });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(pEmail)) {
      throw new RpcException({
        statusCode: 400,
        message: 'Adresse email invalide (ex : nom@gmail.com).',
      });
    }
    if (
      enrollmentType === 'PARENT_AND_CHILD' &&
      (!String(dto.parentFirstName || '').trim() || !String(dto.parentLastName || '').trim())
    ) {
      throw new RpcException({
        statusCode: 400,
        message: 'Nom et prénom du parent obligatoires.',
      });
    }
    const reference = `PRE-${new Date().getFullYear()}-${Date.now().toString().slice(-6)}`;
    const created = await this.prisma.auditLog.create({
      data: {
        actorId: null,
        action: 'PUBLIC_PRE_ENROLLMENT',
        targetResource: reference,
        details: {
          reference,
          enrollmentType,
          status: 'EN_ATTENTE_VALIDATION',
          studentFirstName: sFirst,
          studentLastName: sLast,
          studentLevel: dto.studentLevel || '3AS',
          parentFirstName:
            enrollmentType === 'PARENT_AND_CHILD'
              ? String(dto.parentFirstName || '').trim()
              : null,
          parentLastName:
            enrollmentType === 'PARENT_AND_CHILD'
              ? String(dto.parentLastName || '').trim()
              : null,
          parentEmail: pEmail,
          parentPhone: pPhone,
          campus: dto.campus || 'Campus Sidi Bel Abbès',
          paymentMode: dto.paymentMode || 'GUICHET',
          offerIds: Array.isArray(dto.offerIds) ? dto.offerIds : [],
          offerTitles: Array.isArray(dto.offerTitles) ? dto.offerTitles : [],
          totalAmountDa: Math.max(0, Math.round(Number(dto.totalAmountDa || 0))),
        },
      },
    });
    const labelType = enrollmentType === 'STUDENT_ONLY' ? 'Élève seul' : 'Parent + Enfant';
    await this.notifyStaffPublicInquiry(
      `Pré-inscription ${reference} (${labelType}) — ${sFirst} ${sLast}`,
      `Email : ${pEmail} (${pPhone}) • Total : ${Math.round(Number(dto.totalAmountDa || 0)).toLocaleString('fr-FR')} DA`,
      'PUBLIC_PRE_ENROLLMENT',
    );
    return {
      success: true,
      id: created.id,
      reference,
      status: 'EN_ATTENTE_VALIDATION',
      message:
        'Votre demande de pré-inscription est enregistrée et en attente de validation par l’administration.',
    };
  }

  private async makeUniquePseudo(firstName: string, lastName: string) {
    const clean = (s: string) =>
      s
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase()
        .replace(/[^a-z0-9]/g, '');
    const base = `${clean(firstName)}.${clean(lastName)}` || 'user';
    for (let i = 1; i <= 999; i++) {
      const candidate = `${base}${i}`;
      const exists = await this.prisma.profile.findUnique({ where: { pseudo: candidate } });
      if (!exists) return candidate;
    }
    return `${base}${Date.now().toString().slice(-4)}`;
  }

  private generateTempPassword() {
    return `Ec@${randomBytes(3).toString('hex').toUpperCase()}!`;
  }

  async approvePreEnrollment(dto: { id: string; adminId?: string; classGroupId?: string }) {
    const row = await this.prisma.auditLog.findUnique({ where: { id: dto.id } });
    if (!row || row.action !== 'PUBLIC_PRE_ENROLLMENT') {
      throw new RpcException({ statusCode: 404, message: 'Pré-inscription introuvable.' });
    }
    const details = (row.details || {}) as Record<string, any>;
    if (details.status === 'VALIDEE') {
      throw new RpcException({ statusCode: 409, message: 'Cette pré-inscription est déjà validée.' });
    }

    const isStudentOnly = details.enrollmentType === 'STUDENT_ONLY';
    const recipientEmail = String(details.parentEmail || '').trim().toLowerCase();
    const studentFirst = String(details.studentFirstName || 'Élève');
    const studentLast = String(details.studentLastName || '');
    const parentFirst = String(details.parentFirstName || 'Parent');
    const parentLast = String(details.parentLastName || studentLast);

    // 1. Créer ou récupérer le compte Parent uniquement si Parent + Enfant
    let parent: any = null;
    let parentTempPassword: string | null = null;
    if (!isStudentOnly) {
      parent = recipientEmail
        ? await this.prisma.profile.findUnique({ where: { email: recipientEmail } })
        : null;
      if (!parent) {
        const parentPseudo = await this.makeUniquePseudo(parentFirst, parentLast);
        parentTempPassword = this.generateTempPassword();
        const parentHash = await bcrypt.hash(parentTempPassword, 10);
        parent = await this.prisma.profile.create({
          data: {
            pseudo: parentPseudo,
            email: recipientEmail || `${parentPseudo}@ecole-ai.dz`,
            phone: details.parentPhone || null,
            passwordHash: parentHash,
            role: 'PARENT',
            firstName: parentFirst,
            lastName: parentLast,
            isActive: true,
          },
        });
      }
    }

    // 2. Créer le compte Élève avec email institutionnel @ecole-ai.dz
    const studentPseudo = await this.makeUniquePseudo(studentFirst, studentLast);
    const studentEmail = `${studentPseudo}@ecole-ai.dz`;
    const studentTempPassword = this.generateTempPassword();
    const studentHash = await bcrypt.hash(studentTempPassword, 10);
    const student = await this.prisma.profile.create({
      data: {
        pseudo: studentPseudo,
        email: studentEmail,
        phone: details.parentPhone || null,
        passwordHash: studentHash,
        role: 'ETUDIANT',
        firstName: studentFirst,
        lastName: studentLast,
        levelCode: null,
        canStudentViewFinance: isStudentOnly,
        isActive: true,
      },
    });

    // 3. Lier Parent ↔ Élève (uniquement si Parent + Enfant)
    if (parent) {
      await this.prisma.parentStudent.create({
        data: { parentId: parent.id, studentId: student.id },
      });
    }

    // 3b. Créer automatiquement le dossier Enrollment (+ items + échéance + affectation groupe auto) si des offres étaient dans le panier
    let createdEnrollmentRef: string | null = null;
    let assignedClassGroup: { id: string; name: string; levelCode: string } | null = null;
    try {
      const offerIds: string[] = Array.isArray(details.offerIds)
        ? details.offerIds.filter((id: any) => typeof id === 'string' && id.trim().length > 0)
        : [];
      const offerTitles: string[] = Array.isArray(details.offerTitles)
        ? details.offerTitles.filter((t: any) => typeof t === 'string' && t.trim().length > 0)
        : [];
      let matchedOffers =
        offerIds.length > 0
          ? await this.prisma.offer.findMany({ where: { id: { in: offerIds } } })
          : [];
      if (matchedOffers.length === 0 && offerTitles.length > 0) {
        matchedOffers = await this.prisma.offer.findMany({
          where: { title: { in: offerTitles } },
        });
      }

      // Déterminer le niveau et affecter automatiquement le groupe correspondant
      const targetLevelCode = String(
        matchedOffers[0]?.levelCode || details.studentLevel || '',
      )
        .trim()
        .toUpperCase();
      if (dto.classGroupId) {
        const chosen = await this.prisma.classGroup.findUnique({
          where: { id: dto.classGroupId },
          select: { id: true, name: true, levelCode: true },
        });
        if (chosen) assignedClassGroup = chosen;
      } else if (targetLevelCode) {
        const matchingGroups = await this.prisma.classGroup.findMany({
          where: { levelCode: targetLevelCode },
          include: { _count: { select: { enrollments: true } } },
        });
        if (matchingGroups.length === 1) {
          assignedClassGroup = {
            id: matchingGroups[0].id,
            name: matchingGroups[0].name,
            levelCode: matchingGroups[0].levelCode,
          };
        } else if (matchingGroups.length > 1) {
          // Choisir le groupe ayant le plus de places libres
          matchingGroups.sort(
            (a, b) =>
              b.maxCapacity - b._count.enrollments - (a.maxCapacity - a._count.enrollments),
          );
          assignedClassGroup = {
            id: matchingGroups[0].id,
            name: matchingGroups[0].name,
            levelCode: matchingGroups[0].levelCode,
          };
        }
      }

      if (assignedClassGroup) {
        await this.prisma.profile.update({
          where: { id: student.id },
          data: { levelCode: assignedClassGroup.levelCode },
        });
      } else if (targetLevelCode) {
        await this.prisma.profile.update({
          where: { id: student.id },
          data: { levelCode: targetLevelCode },
        });
      }

      if (matchedOffers.length > 0) {
        const count = await this.prisma.enrollment.count();
        const year = new Date().getFullYear();
        createdEnrollmentRef = `INS-${year}-${String(count + 1).padStart(4, '0')}`;
        const totalDa = matchedOffers.reduce((s, o) => s + Number(o.priceDa || 0), 0);
        const dueDate = new Date(Date.now() + 7 * 86400000);
        await this.prisma.enrollment.create({
          data: {
            reference: createdEnrollmentRef,
            studentId: student.id,
            parentId: parent?.id || null,
            classGroupId: assignedClassGroup?.id || null,
            inscriptionStatus: 'EN_ATTENTE_PAIEMENT',
            accessStatus: 'NON_VALIDE_NON_AUTORISE',
            totalAmountDa: totalDa,
            paymentMode: 'COMPTANT',
            items: {
              create: matchedOffers.map((o) => ({
                offerId: o.id,
                unitPriceDa: Number(o.priceDa || 0),
                quantity: 1,
                accessStatus: 'NON_VALIDE_NON_AUTORISE',
              })),
            },
            payments: {
              create: [
                {
                  installmentNum: 1,
                  amountDa: totalDa,
                  dueDate,
                  status: 'EN_ATTENTE',
                },
              ],
            },
          },
        });
      }
    } catch (enrErr) {
      console.warn(
        `Création automatique Enrollment échouée pour ${details.reference}: ${(enrErr as any)?.message}`,
      );
    }

    // 4. Envoyer les identifiants par email via Mailtrap / SMTP
    let emailSent = false;
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (smtpHost && smtpUser && smtpPass && recipientEmail) {
      try {
        const smtpPort = Number(process.env.SMTP_PORT || 2525);
        const fromAddr = process.env.SMTP_FROM || 'École SoutienPlus <no-reply@ecole-ai.dz>';
        const loginUrl = process.env.FRONTEND_URL
          ? `${process.env.FRONTEND_URL.replace(/\/$/, '')}/login`
          : 'http://localhost:3005/login';
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: smtpPort,
          secure: smtpPort === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        const emailLines = [
          `Bonjour ${isStudentOnly ? `${studentFirst} ${studentLast}` : `${parentFirst} ${parentLast}`},`,
          ``,
          `Votre demande de pré-inscription (${details.reference}) a été VALIDÉE par notre administration.`,
          ``,
        ];
        if (parent) {
          emailLines.push(
            `=== ESPACE PARENT ===`,
            `Email / Identifiant : ${parent.email} (ou pseudo : ${parent.pseudo})`,
            parentTempPassword
              ? `Mot de passe temporaire : ${parentTempPassword}`
              : `Mot de passe : (utilisez votre mot de passe existant)`,
            ``,
          );
        }
        emailLines.push(
          `=== ESPACE ÉLÈVE ===`,
          `Pseudo de connexion : ${student.pseudo}`,
          `Email officiel : ${student.email}`,
          `Mot de passe temporaire : ${studentTempPassword}`,
          ``,
          `Offre(s) demandée(s) : ${(details.offerTitles || []).join(', ') || '—'}`,
          assignedClassGroup ? `Classe / Groupe affecté : ${assignedClassGroup.name}` : ``,
          createdEnrollmentRef ? `Dossier d'inscription : ${createdEnrollmentRef}` : ``,
          `Montant : ${Number(details.totalAmountDa || 0).toLocaleString('fr-FR')} DA`,
          `Connexion : ${loginUrl}`,
          ``,
          `Merci de changer vos mots de passe dès la première connexion.`,
          `École SoutienPlus`,
        );
        await transporter.sendMail({
          from: fromAddr,
          to: recipientEmail,
          subject: `Vos accès École SoutienPlus — Dossier ${details.reference}`,
          text: emailLines.join('\n'),
        });
        emailSent = true;
      } catch (err) {
        console.warn('Pre-enrollment approval email failed:', (err as any)?.message);
      }
    }

    // 5. Mettre à jour le statut de la pré-inscription
    await this.prisma.auditLog.update({
      where: { id: dto.id },
      data: {
        details: {
          ...details,
          status: 'VALIDEE',
          validatedAt: new Date().toISOString(),
          validatedById: dto.adminId || null,
          createdParentPseudo: parent?.pseudo || null,
          createdStudentPseudo: student.pseudo,
          createdStudentEmail: student.email,
          createdEnrollmentRef,
          assignedClassGroupId: assignedClassGroup?.id || null,
          assignedClassGroupName: assignedClassGroup?.name || null,
          emailSent,
        },
      },
    });

    return {
      success: true,
      emailSent,
      createdEnrollmentRef,
      assignedClassGroup,
      parent: parent
        ? { pseudo: parent.pseudo, email: parent.email, isNew: Boolean(parentTempPassword) }
        : null,
      student: { pseudo: student.pseudo, email: student.email },
      message:
        (emailSent
          ? `${isStudentOnly ? 'Compte Élève créé' : 'Comptes Parent & Élève créés'} et identifiants envoyés par email à ${recipientEmail}.`
          : `${isStudentOnly ? 'Compte Élève créé' : 'Comptes Parent & Élève créés'} (${student.pseudo} / ${student.email}). SMTP non configuré.`) +
        (assignedClassGroup ? ` Élève affecté automatiquement au groupe : ${assignedClassGroup.name}.` : ''),
    };
  }

  async rejectPreEnrollment(dto: { id: string; adminId?: string }) {
    const row = await this.prisma.auditLog.findUnique({ where: { id: dto.id } });
    if (!row || row.action !== 'PUBLIC_PRE_ENROLLMENT') {
      throw new RpcException({ statusCode: 404, message: 'Pré-inscription introuvable.' });
    }
    const details = (row.details || {}) as Record<string, any>;
    await this.prisma.auditLog.update({
      where: { id: dto.id },
      data: {
        details: {
          ...details,
          status: 'REFUSEE',
          rejectedAt: new Date().toISOString(),
          rejectedById: dto.adminId || null,
        },
      },
    });
    return { success: true };
  }
}
