import { Injectable, Optional } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import {
  PrismaService,
  RedisCacheService,
  buildPaginatedResult,
  isAccessGranted,
  normalizePagination,
} from '@app/common';
import { AccessStatus, PaymentStatus } from '@prisma/client';

@Injectable()
export class PedagogieService {
  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: RedisCacheService,
  ) {}

  private async getStudentAccessContext(studentId: string) {
    const [profile, enrollments] = await Promise.all([
      this.prisma.profile.findUnique({
        where: { id: studentId },
        select: { id: true, levelCode: true },
      }),
      this.prisma.enrollment.findMany({
        where: { studentId },
        select: {
          accessStatus: true,
          classGroupId: true,
          items: {
            select: {
              offer: {
                select: {
                  levelCode: true,
                  offerSubjects: { select: { subjectId: true } },
                },
              },
            },
          },
        },
      }),
    ]);

    const active = enrollments.find((e) => isAccessGranted(e.accessStatus));
    const accessGranted = Boolean(active);
    const accessStatus = active?.accessStatus || enrollments[0]?.accessStatus || AccessStatus.NON_VALIDE_NON_AUTORISE;
    const classGroupIds = enrollments
      .filter((e) => e.classGroupId && isAccessGranted(e.accessStatus))
      .map((e) => e.classGroupId as string);
    const subjectIds = Array.from(
      new Set(
        enrollments
          .filter((e) => isAccessGranted(e.accessStatus))
          .flatMap((e) => e.items.flatMap((it) => it.offer.offerSubjects.map((os) => os.subjectId))),
      ),
    );

    return {
      accessGranted,
      accessStatus,
      levelCode: profile?.levelCode || null,
      classGroupIds,
      subjectIds,
    };
  }

  // ===========================================================================
  // 1. COURS, CLASSE INVERSÉE & CADENAS RESSOURCES PAYANTES (EPIC E09)
  // ===========================================================================

  async listMaterials(filters: {
    subjectId?: string;
    classGroupId?: string;
    authorId?: string;
    studentId?: string;
    materialType?: string;
    isPreSession?: boolean | string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { page, limit, skip } = normalizePagination(filters.page, filters.limit, 50);

    // Contrôle d'accès F02.6 strict pour l'élève
    let studentCtx: Awaited<ReturnType<typeof this.getStudentAccessContext>> | null = null;
    if (filters.studentId) {
      studentCtx = await this.getStudentAccessContext(filters.studentId);
      if (!studentCtx.accessGranted) {
        return {
          ...buildPaginatedResult([], 0, page, limit),
          accessGranted: false,
          accessStatus: studentCtx.accessStatus,
        };
      }
    }

    const cacheKey = `pedagogie:materials:${JSON.stringify({ ...filters, page, limit })}`;
    const loadFn = async () => {
      const where: any = {};
      if (filters.subjectId) where.subjectId = filters.subjectId;
      if (filters.classGroupId) where.classGroupId = filters.classGroupId;
      if (filters.authorId) where.authorId = filters.authorId;
      if (filters.materialType && filters.materialType !== 'all') {
        where.materialType = filters.materialType;
      }
      if (filters.isPreSession === true || filters.isPreSession === 'true') {
        where.isPreSession = true;
      }

      if (studentCtx) {
        const orClauses: any[] = [];
        if (studentCtx.classGroupIds.length > 0) {
          orClauses.push({ classGroupId: { in: studentCtx.classGroupIds } });
        }
        if (studentCtx.subjectIds.length > 0) {
          orClauses.push({ classGroupId: null, subjectId: { in: studentCtx.subjectIds } });
        }
        if (studentCtx.levelCode) {
          orClauses.push({ classGroupId: null, subject: { levelCode: studentCtx.levelCode } });
        }
        if (orClauses.length > 0) {
          where.AND = [...(where.AND || []), { OR: orClauses }];
        }
      }

      if (filters.search?.trim()) {
        const q = filters.search.trim();
        where.AND = [
          ...(where.AND || []),
          {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
              { subject: { name: { contains: q, mode: 'insensitive' } } },
            ],
          },
        ];
      }

      const [total, rawItems, studentPurchases, studentViews] = await Promise.all([
        this.prisma.courseMaterial.count({ where }),
        this.prisma.courseMaterial.findMany({
          where,
          skip,
          take: limit,
          include: {
            subject: { include: { level: true } },
            classGroup: { select: { id: true, name: true, levelCode: true } },
            author: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
            _count: { select: { views: true, purchases: true } },
          },
          orderBy: [{ isPreSession: 'desc' }, { createdAt: 'desc' }],
        }),
        filters.studentId
          ? this.prisma.materialPurchase.findMany({
              where: { studentId: filters.studentId, status: PaymentStatus.PAYE },
              select: { materialId: true },
            })
          : Promise.resolve([]),
        filters.studentId
          ? this.prisma.materialProgress.findMany({
              where: { studentId: filters.studentId },
              select: { materialId: true, viewedAt: true },
            })
          : Promise.resolve([]),
      ]);

      const purchasedSet = new Set(studentPurchases.map((p) => p.materialId));
      const viewedMap = new Map(studentViews.map((v) => [v.materialId, v.viewedAt]));

      const items = rawItems.map((m) => {
        const isLockedExtra = Boolean(
          filters.studentId && m.isPaidExtra && !purchasedSet.has(m.id),
        );
        return {
          ...m,
          // Masquage sécurité : un élève n'ayant pas payé l'option ne reçoit ni fileKey ni externalUrl
          fileKey: isLockedExtra ? null : m.fileKey,
          externalUrl: isLockedExtra ? null : m.externalUrl,
          isLockedExtra,
          isUnlockedExtra: Boolean(m.isPaidExtra && purchasedSet.has(m.id)),
          viewedAt: viewedMap.get(m.id) || null,
        };
      });

      return {
        ...buildPaginatedResult(items, total, page, limit),
        accessGranted: true,
        accessStatus: studentCtx?.accessStatus || AccessStatus.VALIDE_AUTORISE,
      };
    };

    return this.cache ? this.cache.getOrSet(cacheKey, 45, loadFn) : loadFn();
  }

  async createMaterial(dto: {
    subjectId: string;
    classGroupId?: string;
    authorId?: string;
    title: string;
    description?: string;
    materialType?: string;
    fileKey?: string;
    fileName?: string;
    fileSize?: number;
    externalUrl?: string;
    isPreSession?: boolean;
    isPaidExtra?: boolean;
    extraPriceDa?: number;
  }) {
    if (!dto.title?.trim() || !dto.subjectId) {
      throw new RpcException({ statusCode: 400, message: 'Titre et matière obligatoires.' });
    }
    if (dto.isPaidExtra && (!dto.extraPriceDa || Number(dto.extraPriceDa) <= 0)) {
      throw new RpcException({
        statusCode: 400,
        message: 'Veuillez indiquer un tarif positif en Dinars (DA) pour une ressource payante.',
      });
    }

    const created = await this.prisma.courseMaterial.create({
      data: {
        subjectId: dto.subjectId,
        classGroupId: dto.classGroupId || null,
        authorId: dto.authorId || null,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        materialType: dto.materialType || 'document',
        fileKey: dto.fileKey || null,
        fileName: dto.fileName || null,
        fileSize: dto.fileSize ? Number(dto.fileSize) : null,
        externalUrl: dto.externalUrl?.trim() || null,
        isPreSession: Boolean(dto.isPreSession),
        isPaidExtra: Boolean(dto.isPaidExtra),
        extraPriceDa: dto.isPaidExtra ? Number(dto.extraPriceDa) : null,
      },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        author: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.authorId || null,
        action: 'MATERIAL_CREATED',
        targetResource: created.id,
        details: {
          title: created.title,
          isPreSession: created.isPreSession,
          isPaidExtra: created.isPaidExtra,
          extraPriceDa: created.extraPriceDa,
        },
      },
    });

    await this.cache?.invalidatePrefix('pedagogie:materials:');

    // F07.9 : Notification automatique si la ressource est taguée pré-séance (classe inversée)
    if (created.isPreSession) {
      try {
        let studentIds: string[] = [];
        if (created.classGroupId) {
          const enrollments = await this.prisma.enrollment.findMany({
            where: { classGroupId: created.classGroupId },
            select: { studentId: true },
          });
          studentIds = Array.from(new Set(enrollments.map((e) => e.studentId)));
        } else if (created.subject?.levelCode) {
          const studs = await this.prisma.profile.findMany({
            where: { role: 'ETUDIANT' as any, levelCode: created.subject.levelCode },
            select: { id: true },
          });
          studentIds = studs.map((s) => s.id);
        }

        if (studentIds.length > 0 && this.prisma.notification?.createMany) {
          const links = await this.prisma.parentStudent.findMany({
            where: { studentId: { in: studentIds } },
            select: { parentId: true },
          });
          const notifRows: any[] = studentIds.map((uid) => ({
            userId: uid,
            type: 'PRE_SESSION_PUBLISHED',
            title: 'Nouvelle ressource pré-séance',
            message: `"${created.title}" (${created.subject?.name || 'Cours'}) est disponible. Consultez-la avant la prochaine séance !`,
            linkUrl: '/etudiant/cours',
          }));
          const parentSet = new Set(links.map((l) => l.parentId));
          for (const pid of parentSet) {
            notifRows.push({
              userId: pid,
              type: 'PRE_SESSION_PUBLISHED',
              title: 'Classe inversée — Ressource publiée',
              message: `Une ressource pré-séance "${created.title}" (${created.subject?.name || 'Cours'}) a été ajoutée pour votre enfant.`,
              linkUrl: '/parent/cours',
            });
          }
          await this.prisma.notification.createMany({ data: notifRows });
        }
      } catch {
        // Ne bloque jamais la publication du support
      }
    }

    return created;
  }

  async updateMaterial(dto: any) {
    const existing = await this.prisma.courseMaterial.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Support de cours introuvable.' });
    }

    const isPaidExtra = dto.isPaidExtra !== undefined ? Boolean(dto.isPaidExtra) : existing.isPaidExtra;
    const updated = await this.prisma.courseMaterial.update({
      where: { id: dto.id },
      data: {
        title: dto.title !== undefined ? String(dto.title).trim() : existing.title,
        description: dto.description !== undefined ? dto.description : existing.description,
        subjectId: dto.subjectId || existing.subjectId,
        classGroupId: dto.classGroupId !== undefined ? dto.classGroupId || null : existing.classGroupId,
        materialType: dto.materialType || existing.materialType,
        fileKey: dto.fileKey !== undefined ? dto.fileKey : existing.fileKey,
        fileName: dto.fileName !== undefined ? dto.fileName : existing.fileName,
        fileSize: dto.fileSize !== undefined ? dto.fileSize : existing.fileSize,
        externalUrl: dto.externalUrl !== undefined ? dto.externalUrl : existing.externalUrl,
        isPreSession: dto.isPreSession !== undefined ? Boolean(dto.isPreSession) : existing.isPreSession,
        isPaidExtra,
        extraPriceDa: isPaidExtra ? Number(dto.extraPriceDa ?? existing.extraPriceDa ?? 500) : null,
      },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        author: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
      },
    });

    await this.cache?.invalidatePrefix('pedagogie:materials:');
    return updated;
  }

  async deleteMaterial(id: string, actorId?: string) {
    const existing = await this.prisma.courseMaterial.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Support introuvable.' });
    }
    await this.prisma.courseMaterial.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action: 'MATERIAL_DELETED',
        targetResource: id,
        details: { title: existing.title },
      },
    });
    await this.cache?.invalidatePrefix('pedagogie:materials:');
    return { deleted: true, id };
  }

  async recordMaterialView(materialId: string, studentId: string) {
    if (!materialId || !studentId) return { ok: false };
    const view = await this.prisma.materialProgress.upsert({
      where: { materialId_studentId: { materialId, studentId } },
      update: { viewedAt: new Date() },
      create: { materialId, studentId },
    });
    await this.cache?.invalidatePrefix('pedagogie:materials:');
    return view;
  }

  /**
   * F09.8 : Suivi de consultation pré-séance (Prof / Admin / Direction / Vie Scolaire)
   */
  async getMaterialProgress(materialId: string) {
    const material = await this.prisma.courseMaterial.findUnique({
      where: { id: materialId },
      include: {
        subject: { select: { id: true, name: true, levelCode: true } },
        classGroup: { select: { id: true, name: true, levelCode: true } },
      },
    });
    if (!material) {
      throw new RpcException({ statusCode: 404, message: 'Ressource introuvable.' });
    }

    let students: { id: string; firstName: string | null; lastName: string | null; pseudo: string }[] = [];
    if (material.classGroupId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { classGroupId: material.classGroupId },
        include: {
          student: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        },
      });
      const seen = new Set<string>();
      for (const e of enrollments) {
        if (e.student && !seen.has(e.student.id)) {
          seen.add(e.student.id);
          students.push(e.student);
        }
      }
    } else if (material.subject?.levelCode) {
      students = await this.prisma.profile.findMany({
        where: { role: 'ETUDIANT' as any, levelCode: material.subject.levelCode },
        select: { id: true, firstName: true, lastName: true, pseudo: true },
        orderBy: [{ lastName: 'asc' }, { firstName: 'asc' }],
      });
    }

    const progressRows = await this.prisma.materialProgress.findMany({
      where: { materialId },
      select: { studentId: true, viewedAt: true },
    });
    const progressMap = new Map(progressRows.map((p) => [p.studentId, p]));

    const studentItems = students.map((s) => {
      const prog = progressMap.get(s.id);
      return {
        studentId: s.id,
        firstName: s.firstName,
        lastName: s.lastName,
        pseudo: s.pseudo,
        viewed: Boolean(prog),
        viewedAt: prog?.viewedAt || null,
        completed: Boolean(prog),
      };
    });

    const viewedCount = studentItems.filter((s) => s.viewed).length;
    const totalStudents = studentItems.length;
    const notViewedCount = totalStudents - viewedCount;
    const completionRate = totalStudents > 0 ? Math.round((viewedCount / totalStudents) * 100) : 0;

    return {
      material: {
        id: material.id,
        title: material.title,
        isPreSession: material.isPreSession,
        subjectName: material.subject?.name || '',
        className: material.classGroup?.name || material.subject?.levelCode || '',
      },
      summary: { totalStudents, viewedCount, notViewedCount, completionRate },
      students: studentItems.sort((a, b) => Number(a.viewed) - Number(b.viewed)),
    };
  }

  /**
   * F09.8 : Relancer les élèves n'ayant pas encore consulté la ressource pré-séance
   */
  async notifyUnviewedStudents(dto: { materialId: string; actorId?: string }) {
    const progress = await this.getMaterialProgress(dto.materialId);
    const unviewed = progress.students.filter((s) => !s.viewed);
    if (unviewed.length === 0) {
      return { notifiedCount: 0 };
    }

    const studentIds = unviewed.map((s) => s.studentId);
    const parentLinks = await this.prisma.parentStudent.findMany({
      where: { studentId: { in: studentIds } },
      select: { parentId: true, studentId: true },
    });

    const notifData: any[] = [];
    for (const s of unviewed) {
      notifData.push({
        userId: s.studentId,
        type: 'PRE_SESSION_REMINDER',
        title: 'Ressource pré-séance à consulter',
        message: `Pensez à consulter "${progress.material.title}" (${progress.material.subjectName}) avant la prochaine séance.`,
        linkUrl: '/etudiant/cours',
      });
    }
    const notifiedParents = new Set<string>();
    for (const link of parentLinks) {
      if (!notifiedParents.has(link.parentId)) {
        notifiedParents.add(link.parentId);
        notifData.push({
          userId: link.parentId,
          type: 'PRE_SESSION_REMINDER',
          title: 'Rappel classe inversée',
          message: `Votre enfant n'a pas encore consulté la ressource "${progress.material.title}" (${progress.material.subjectName}).`,
          linkUrl: '/parent/cours',
        });
      }
    }

    if (notifData.length > 0) {
      await this.prisma.notification.createMany({ data: notifData });
    }
    return { notifiedCount: unviewed.length, parentsNotified: notifiedParents.size };
  }

  async unlockPaidMaterial(dto: { materialId: string; studentId: string; actorId?: string }) {
    const material = await this.prisma.courseMaterial.findUnique({ where: { id: dto.materialId } });
    if (!material) {
      throw new RpcException({ statusCode: 404, message: 'Ressource introuvable.' });
    }
    const ctx = await this.getStudentAccessContext(dto.studentId);
    if (!ctx.accessGranted) {
      throw new RpcException({
        statusCode: 403,
        message: 'Dossier élève non autorisé (F02.6). Veuillez régulariser l’inscription principale.',
      });
    }

    const purchase = await this.prisma.materialPurchase.upsert({
      where: { materialId_studentId: { materialId: dto.materialId, studentId: dto.studentId } },
      update: { status: PaymentStatus.PAYE, amountDa: material.extraPriceDa || 0 },
      create: {
        materialId: dto.materialId,
        studentId: dto.studentId,
        amountDa: material.extraPriceDa || 0,
        status: PaymentStatus.PAYE,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || dto.studentId,
        action: 'PAID_MATERIAL_UNLOCKED',
        targetResource: dto.materialId,
        details: { studentId: dto.studentId, amountDa: purchase.amountDa },
      },
    });

    await this.cache?.invalidatePrefix('pedagogie:materials:');
    return { unlocked: true, purchase };
  }

  // ===========================================================================
  // 2. DEVOIRS, REMISES, CORRECTIONS & NOTES /20 (EPIC E10)
  // ===========================================================================

  async listAssignments(filters: {
    subjectId?: string;
    classGroupId?: string;
    teacherId?: string;
    studentId?: string;
    assignmentType?: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const { page, limit, skip } = normalizePagination(filters.page, filters.limit, 50);

    let studentCtx: Awaited<ReturnType<typeof this.getStudentAccessContext>> | null = null;
    if (filters.studentId) {
      studentCtx = await this.getStudentAccessContext(filters.studentId);
      if (!studentCtx.accessGranted) {
        return {
          ...buildPaginatedResult([], 0, page, limit),
          accessGranted: false,
          accessStatus: studentCtx.accessStatus,
        };
      }
    }

    const cacheKey = `pedagogie:assignments:${JSON.stringify({ ...filters, page, limit })}`;
    const loadFn = async () => {
      const where: any = {};
      if (filters.subjectId) where.subjectId = filters.subjectId;
      if (filters.classGroupId) where.classGroupId = filters.classGroupId;
      if (filters.teacherId) where.teacherId = filters.teacherId;
      if (filters.assignmentType && filters.assignmentType !== 'all') {
        where.assignmentType = filters.assignmentType;
      }

      if (studentCtx) {
        const orClauses: any[] = [];
        if (studentCtx.classGroupIds.length > 0) {
          orClauses.push({ classGroupId: { in: studentCtx.classGroupIds } });
        }
        if (studentCtx.subjectIds.length > 0) {
          orClauses.push({ classGroupId: null, subjectId: { in: studentCtx.subjectIds } });
        }
        if (studentCtx.levelCode) {
          orClauses.push({ classGroupId: null, subject: { levelCode: studentCtx.levelCode } });
        }
        if (orClauses.length > 0) {
          where.AND = [...(where.AND || []), { OR: orClauses }];
        }
      }

      if (filters.search?.trim()) {
        const q = filters.search.trim();
        where.AND = [
          ...(where.AND || []),
          {
            OR: [
              { title: { contains: q, mode: 'insensitive' } },
              { description: { contains: q, mode: 'insensitive' } },
              { subject: { name: { contains: q, mode: 'insensitive' } } },
            ],
          },
        ];
      }

      const [total, rawAssignments, mySubs] = await Promise.all([
        this.prisma.assignment.count({ where }),
        this.prisma.assignment.findMany({
          where,
          skip,
          take: limit,
          include: {
            subject: { include: { level: true } },
            classGroup: { select: { id: true, name: true, levelCode: true } },
            teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
            _count: { select: { submissions: true } },
          },
          orderBy: { dueDate: 'asc' },
        }),
        filters.studentId
          ? this.prisma.submission.findMany({
              where: { studentId: filters.studentId },
            })
          : Promise.resolve([]),
      ]);

      const subMap = new Map(mySubs.map((s) => [s.assignmentId, s]));

      const assignmentIds = rawAssignments.map((a) => a.id);
      const gradedGroups =
        assignmentIds.length > 0 && typeof this.prisma.submission?.groupBy === 'function'
          ? await this.prisma.submission
              .groupBy({
                by: ['assignmentId'],
                where: { assignmentId: { in: assignmentIds }, grade: { not: null } },
                _count: { _all: true },
              })
              .catch(() => [])
          : [];
      const gradedCountMap = new Map(
        (gradedGroups as any[]).map((g) => [g.assignmentId, Number(g._count?._all || 0)]),
      );

      const items = rawAssignments.map((a) => {
        const mySub = filters.studentId ? subMap.get(a.id) || null : undefined;
        const hideSolution = Boolean(filters.studentId && !a.solutionPublished);
        const rawQuestions = Array.isArray(a.questions) ? (a.questions as any[]) : null;
        // Masquer les bonnes réponses (correctIndex) et explications tant que l'élève n'a pas soumis son QCM/Vrai-Faux
        const sanitizedQuestions =
          rawQuestions && filters.studentId && !mySub
            ? rawQuestions.map((q) => ({
                id: q.id,
                type: q.type,
                prompt: q.prompt,
                options: q.options,
                points: q.points,
              }))
            : rawQuestions;

        return {
          ...a,
          submissionsCount: a._count?.submissions ?? 0,
          gradedCount: gradedCountMap.get(a.id) ?? 0,
          questions: sanitizedQuestions,
          solutionKey: hideSolution ? null : a.solutionKey,
          solutionName: hideSolution ? null : a.solutionName,
          solutionText: hideSolution ? null : a.solutionText,
          mySubmission: mySub,
        };
      });

      return {
        ...buildPaginatedResult(items, total, page, limit),
        accessGranted: true,
        accessStatus: studentCtx?.accessStatus || AccessStatus.VALIDE_AUTORISE,
      };
    };

    return this.cache ? this.cache.getOrSet(cacheKey, 45, loadFn) : loadFn();
  }

  async createAssignment(dto: {
    subjectId: string;
    classGroupId?: string;
    teacherId?: string;
    assignmentType?: 'FILE' | 'QCM' | 'TRUE_FALSE';
    questions?: Array<{
      id?: string;
      type?: 'QCM' | 'TRUE_FALSE';
      prompt: string;
      options?: string[];
      correctIndex: number;
      points?: number;
      explanation?: string;
    }>;
    title: string;
    description?: string;
    dueDate: string;
    attachmentKey?: string;
    attachmentName?: string;
    maxPoints?: number;
  }) {
    if (!dto.title?.trim() || !dto.subjectId || !dto.dueDate) {
      throw new RpcException({ statusCode: 400, message: 'Titre, matière et date limite obligatoires.' });
    }
    const due = new Date(dto.dueDate);
    if (Number.isNaN(due.getTime())) {
      throw new RpcException({ statusCode: 400, message: 'Date limite invalide.' });
    }

    const assignmentType = dto.assignmentType || 'FILE';
    let normalizedQuestions: any = null;

    if (assignmentType === 'QCM' || assignmentType === 'TRUE_FALSE') {
      if (!Array.isArray(dto.questions) || dto.questions.length === 0) {
        throw new RpcException({
          statusCode: 400,
          message: 'Veuillez définir au moins une question avec sa bonne réponse pour un devoir auto-corrigé.',
        });
      }
      const defaultPts = Number(((Number(dto.maxPoints) || 20) / dto.questions.length).toFixed(2));
      normalizedQuestions = dto.questions.map((q, idx) => {
        if (!q.prompt?.trim()) {
          throw new RpcException({
            statusCode: 400,
            message: `L'énoncé de la question N°${idx + 1} est obligatoire.`,
          });
        }
        const qType = assignmentType === 'TRUE_FALSE' ? 'TRUE_FALSE' : q.type || 'QCM';
        const opts =
          qType === 'TRUE_FALSE'
            ? ['Vrai', 'Faux']
            : (q.options || []).map((o) => String(o).trim()).filter(Boolean);
        if (opts.length < 2) {
          throw new RpcException({
            statusCode: 400,
            message: `La question N°${idx + 1} doit comporter au moins 2 choix.`,
          });
        }
        const cIdx = Number(q.correctIndex);
        if (Number.isNaN(cIdx) || cIdx < 0 || cIdx >= opts.length) {
          throw new RpcException({
            statusCode: 400,
            message: `Veuillez sélectionner la bonne réponse pour la question N°${idx + 1}.`,
          });
        }
        return {
          id: q.id || `q-${idx + 1}`,
          type: qType,
          prompt: q.prompt.trim(),
          options: opts,
          correctIndex: cIdx,
          points: Number(q.points) > 0 ? Number(q.points) : defaultPts,
          explanation: q.explanation?.trim() || null,
        };
      });
    }

    const created = await this.prisma.assignment.create({
      data: {
        subjectId: dto.subjectId,
        classGroupId: dto.classGroupId || null,
        teacherId: dto.teacherId || null,
        assignmentType,
        questions: normalizedQuestions,
        title: dto.title.trim(),
        description: dto.description?.trim() || null,
        dueDate: due,
        attachmentKey: dto.attachmentKey || null,
        attachmentName: dto.attachmentName || null,
        maxPoints: Number(dto.maxPoints) || 20,
      },
      include: {
        subject: { include: { level: true } },
        classGroup: true,
        teacher: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
      },
    });

    if (created.classGroupId) {
      const enrollments = await this.prisma.enrollment.findMany({
        where: { classGroupId: created.classGroupId },
        include: {
          student: { select: { id: true, firstName: true, lastName: true } },
        },
      });
      const allowed = enrollments.filter((e) => isAccessGranted(e.accessStatus));
      if (allowed.length > 0) {
        const studentIds = allowed.map((e) => e.studentId);
        const parentLinks = await this.prisma.parentStudent.findMany({
          where: { studentId: { in: studentIds } },
          select: { parentId: true, studentId: true },
        });
        const studentNameMap = new Map(
          allowed.map((e) => [e.studentId, e.student?.firstName || 'Votre enfant']),
        );
        const typeLabel =
          assignmentType === 'QCM'
            ? 'QCM auto-corrigé'
            : assignmentType === 'TRUE_FALSE'
            ? 'Quiz Vrai/Faux'
            : 'Devoir';

        const notifs = [
          ...allowed.map((e) => ({
            userId: e.studentId,
            type: 'assignment',
            title: `Nouveau ${typeLabel} publié`,
            message: `${created.title} — à faire avant le ${due.toLocaleDateString('fr-FR')}`,
            linkUrl: '/etudiant/devoirs',
          })),
          ...parentLinks.map((pl) => ({
            userId: pl.parentId,
            type: 'assignment',
            title: `Devoir à faire (${studentNameMap.get(pl.studentId)})`,
            message: `${typeLabel} « ${created.title} » (${created.subject.name}) — échéance ${due.toLocaleDateString('fr-FR')}`,
            linkUrl: '/parent/devoirs',
          })),
        ];

        await this.prisma.notification.createMany({ data: notifs });
      }
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.teacherId || null,
        action: 'ASSIGNMENT_CREATED',
        targetResource: created.id,
        details: {
          title: created.title,
          assignmentType,
          questionsCount: Array.isArray(normalizedQuestions) ? normalizedQuestions.length : 0,
          dueDate: due.toISOString(),
          maxPoints: created.maxPoints,
        },
      },
    });

    await this.cache?.invalidatePrefix('pedagogie:assignments:');
    return created;
  }

  async updateAssignment(dto: any) {
    const existing = await this.prisma.assignment.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Devoir introuvable.' });
    }
    const updated = await this.prisma.assignment.update({
      where: { id: dto.id },
      data: {
        title: dto.title !== undefined ? String(dto.title).trim() : existing.title,
        description: dto.description !== undefined ? dto.description : existing.description,
        subjectId: dto.subjectId || existing.subjectId,
        classGroupId: dto.classGroupId !== undefined ? dto.classGroupId || null : existing.classGroupId,
        dueDate: dto.dueDate ? new Date(dto.dueDate) : existing.dueDate,
        attachmentKey: dto.attachmentKey !== undefined ? dto.attachmentKey : existing.attachmentKey,
        attachmentName: dto.attachmentName !== undefined ? dto.attachmentName : existing.attachmentName,
        maxPoints: dto.maxPoints !== undefined ? Number(dto.maxPoints) : existing.maxPoints,
      },
      include: { subject: true, classGroup: true },
    });
    await this.cache?.invalidatePrefix('pedagogie:assignments:');
    return updated;
  }

  async publishSolution(dto: {
    id: string;
    solutionKey?: string;
    solutionName?: string;
    solutionText?: string;
    solutionPublished: boolean;
    actorId?: string;
  }) {
    const existing = await this.prisma.assignment.findUnique({ where: { id: dto.id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Devoir introuvable.' });
    }
    const updated = await this.prisma.assignment.update({
      where: { id: dto.id },
      data: {
        solutionKey: dto.solutionKey !== undefined ? dto.solutionKey : existing.solutionKey,
        solutionName: dto.solutionName !== undefined ? dto.solutionName : existing.solutionName,
        solutionText: dto.solutionText !== undefined ? dto.solutionText : existing.solutionText,
        solutionPublished: Boolean(dto.solutionPublished),
      },
    });
    await this.cache?.invalidatePrefix('pedagogie:assignments:');
    return updated;
  }

  async deleteAssignment(id: string, actorId?: string) {
    const existing = await this.prisma.assignment.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Devoir introuvable.' });
    }
    await this.prisma.assignment.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action: 'ASSIGNMENT_DELETED',
        targetResource: id,
        details: { title: existing.title },
      },
    });
    await this.cache?.invalidatePrefix('pedagogie:assignments:');
    return { deleted: true, id };
  }

  async listSubmissions(assignmentId: string) {
    return this.prisma.submission.findMany({
      where: { assignmentId },
      include: {
        student: {
          select: { id: true, pseudo: true, firstName: true, lastName: true, levelCode: true, email: true },
        },
      },
      orderBy: { submittedAt: 'desc' },
    });
  }

  async submitAssignment(dto: {
    assignmentId: string;
    studentId: string;
    fileKey?: string;
    fileName?: string;
    answers?: Record<string, number>;
    studentComment?: string;
  }) {
    if (!dto.assignmentId || !dto.studentId) {
      throw new RpcException({ statusCode: 400, message: 'Paramètres de remise incomplets.' });
    }

    const ctx = await this.getStudentAccessContext(dto.studentId);
    if (!ctx.accessGranted) {
      throw new RpcException({
        statusCode: 403,
        message: 'Accès bloqué (F02.6) : votre dossier doit être autorisé pour remettre un devoir.',
      });
    }

    const assignment = await this.prisma.assignment.findUnique({
      where: { id: dto.assignmentId },
      include: { subject: true },
    });
    if (!assignment) {
      throw new RpcException({ statusCode: 404, message: 'Devoir introuvable.' });
    }

    // ==================== AUTO-CORRECTION QCM & VRAI / FAUX ====================
    if (assignment.assignmentType === 'QCM' || assignment.assignmentType === 'TRUE_FALSE') {
      const questions = Array.isArray(assignment.questions) ? (assignment.questions as any[]) : [];
      if (questions.length === 0) {
        throw new RpcException({ statusCode: 400, message: 'Ce questionnaire ne contient aucune question.' });
      }
      const selections = dto.answers || {};
      let totalQuestionPts = 0;
      let earnedQuestionPts = 0;
      let correctCount = 0;

      const breakdown = questions.map((q) => {
        const qPts = Number(q.points) > 0 ? Number(q.points) : 1;
        totalQuestionPts += qPts;
        const sel = selections[q.id] !== undefined ? Number(selections[q.id]) : -1;
        const isCorrect = sel === Number(q.correctIndex);
        if (isCorrect) {
          earnedQuestionPts += qPts;
          correctCount += 1;
        }
        return {
          questionId: q.id,
          prompt: q.prompt,
          options: q.options,
          selectedIndex: sel,
          correctIndex: Number(q.correctIndex),
          isCorrect,
          points: qPts,
          earnedPoints: isCorrect ? qPts : 0,
          explanation: q.explanation || null,
        };
      });

      const maxPts = assignment.maxPoints || 20;
      const computedGrade =
        totalQuestionPts > 0
          ? Math.round(((earnedQuestionPts / totalQuestionPts) * maxPts) * 100) / 100
          : 0;
      const autoFeedback = `Correction automatique instantanée : ${correctCount}/${questions.length} bonne(s) réponse(s) — Note : ${computedGrade}/${maxPts}`;

      const answersPayload = {
        selections,
        breakdown,
        correctCount,
        totalQuestions: questions.length,
      };

      const submission = await this.prisma.submission.upsert({
        where: {
          assignmentId_studentId: { assignmentId: dto.assignmentId, studentId: dto.studentId },
        },
        update: {
          answers: answersPayload,
          isAutoGraded: true,
          studentComment: dto.studentComment?.trim() || null,
          submittedAt: new Date(),
          grade: computedGrade,
          feedback: autoFeedback,
          gradedAt: new Date(),
          status: 'graded',
        },
        create: {
          assignmentId: dto.assignmentId,
          studentId: dto.studentId,
          answers: answersPayload,
          isAutoGraded: true,
          studentComment: dto.studentComment?.trim() || null,
          grade: computedGrade,
          feedback: autoFeedback,
          gradedAt: new Date(),
          status: 'graded',
        },
        include: {
          student: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        },
      });

      const parentLinks = await this.prisma.parentStudent.findMany({
        where: { studentId: dto.studentId },
        select: { parentId: true },
      });

      const notifs: any[] = [
        {
          userId: dto.studentId,
          type: 'grade',
          title: `Note automatique : ${computedGrade}/${maxPts}`,
          message: `Votre ${assignment.assignmentType === 'TRUE_FALSE' ? 'Vrai/Faux' : 'QCM'} « ${assignment.title} » a été corrigé automatiquement (${correctCount}/${questions.length}).`,
          linkUrl: '/etudiant/devoirs',
        },
        ...parentLinks.map((pl) => ({
          userId: pl.parentId,
          type: 'grade',
          title: `Devoir auto-corrigé (${submission.student.firstName}) : ${computedGrade}/${maxPts}`,
          message: `${assignment.subject?.name || 'Cours'} — « ${assignment.title} » (${correctCount}/${questions.length} bonnes réponses).`,
          linkUrl: '/parent/devoirs',
        })),
      ];

      if (assignment.teacherId) {
        notifs.push({
          userId: assignment.teacherId,
          type: 'submission',
          title: `QCM auto-corrigé (${computedGrade}/${maxPts})`,
          message: `${submission.student.firstName} ${submission.student.lastName} a complété « ${assignment.title} ».`,
          linkUrl: '/prof/devoirs',
        });
      }

      await this.prisma.notification.createMany({ data: notifs });
      await this.prisma.auditLog.create({
        data: {
          actorId: dto.studentId,
          action: 'QUIZ_AUTO_GRADED',
          targetResource: submission.id,
          details: {
            assignmentId: assignment.id,
            assignmentType: assignment.assignmentType,
            grade: computedGrade,
            maxPoints: maxPts,
            correctCount,
            totalQuestions: questions.length,
          },
        },
      });

      await this.cache?.invalidatePrefix('pedagogie:assignments:');
      await this.cache?.invalidatePrefix('pedagogie:grades:');
      return submission;
    }

    // ==================== REMISE DEVOIR FICHIER CLASSIQUE ====================
    if (!dto.fileKey) {
      throw new RpcException({ statusCode: 400, message: 'Veuillez joindre votre fichier de réponse.' });
    }

    const isLate = Date.now() > new Date(assignment.dueDate).getTime();
    const status = isLate ? 'late' : 'submitted';

    const submission = await this.prisma.submission.upsert({
      where: {
        assignmentId_studentId: { assignmentId: dto.assignmentId, studentId: dto.studentId },
      },
      update: {
        fileKey: dto.fileKey,
        fileName: dto.fileName || 'copie.pdf',
        studentComment: dto.studentComment?.trim() || null,
        submittedAt: new Date(),
        status,
      },
      create: {
        assignmentId: dto.assignmentId,
        studentId: dto.studentId,
        fileKey: dto.fileKey,
        fileName: dto.fileName || 'copie.pdf',
        studentComment: dto.studentComment?.trim() || null,
        status,
      },
      include: {
        student: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
      },
    });

    const parentLinks = await this.prisma.parentStudent.findMany({
      where: { studentId: dto.studentId },
      select: { parentId: true },
    });

    const notifs: any[] = [
      ...parentLinks.map((pl) => ({
        userId: pl.parentId,
        type: 'submission',
        title: `Devoir remis par ${submission.student.firstName}`,
        message: `${submission.student.firstName} a déposé sa copie pour « ${assignment.title} ».`,
        linkUrl: '/parent/devoirs',
      })),
    ];

    if (assignment.teacherId) {
      notifs.push({
        userId: assignment.teacherId,
        type: 'submission',
        title: 'Nouvelle copie remise',
        message: `${submission.student.firstName} ${submission.student.lastName} a remis « ${assignment.title} »`,
        linkUrl: '/prof/devoirs',
      });
    }

    if (notifs.length > 0) {
      await this.prisma.notification.createMany({ data: notifs });
    }

    await this.cache?.invalidatePrefix('pedagogie:assignments:');
    await this.cache?.invalidatePrefix('pedagogie:grades:');
    return submission;
  }

  async gradeSubmission(dto: {
    submissionId: string;
    grade: number;
    feedback?: string;
    actorId?: string;
  }) {
    const existing = await this.prisma.submission.findUnique({
      where: { id: dto.submissionId },
      include: { assignment: true },
    });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Copie introuvable.' });
    }

    const numGrade = Number(dto.grade);
    if (Number.isNaN(numGrade) || numGrade < 0 || numGrade > existing.assignment.maxPoints) {
      throw new RpcException({
        statusCode: 400,
        message: `La note doit être comprise entre 0 et ${existing.assignment.maxPoints}.`,
      });
    }

    const updated = await this.prisma.submission.update({
      where: { id: dto.submissionId },
      data: {
        grade: numGrade,
        feedback: dto.feedback?.trim() || null,
        gradedAt: new Date(),
        status: 'graded',
      },
      include: {
        student: { select: { id: true, firstName: true, lastName: true, pseudo: true } },
        assignment: { include: { subject: true } },
      },
    });

    const parentLinks = await this.prisma.parentStudent.findMany({
      where: { studentId: existing.studentId },
      select: { parentId: true },
    });

    const targets = [
      {
        userId: existing.studentId,
        type: 'grade',
        title: `Devoir corrigé : ${numGrade}/${existing.assignment.maxPoints}`,
        message: `Votre copie pour « ${existing.assignment.title} » a été corrigée.`,
        linkUrl: '/etudiant/notes?tab=notes',
      },
      ...parentLinks.map((pl) => ({
        userId: pl.parentId,
        type: 'grade',
        title: `Nouvelle note (${updated.student.firstName}) : ${numGrade}/${existing.assignment.maxPoints}`,
        message: `${updated.assignment.subject.name} — ${existing.assignment.title}`,
        linkUrl: '/parent/notes?tab=notes',
      })),
    ];

    await this.prisma.notification.createMany({ data: targets });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'SUBMISSION_GRADED',
        targetResource: updated.id,
        details: {
          assignmentId: existing.assignmentId,
          studentId: existing.studentId,
          grade: numGrade,
          maxPoints: existing.assignment.maxPoints,
        },
      },
    });

    await this.cache?.invalidatePrefix('pedagogie:assignments:');
    await this.cache?.invalidatePrefix('pedagogie:grades:');
    return updated;
  }

  async getStudentGrades(studentId: string) {
    const cacheKey = `pedagogie:grades:${studentId}`;
    const loadFn = async () => {
      const ctx = await this.getStudentAccessContext(studentId);
      if (!ctx.accessGranted) {
        return {
          accessGranted: false,
          accessStatus: ctx.accessStatus,
          overallAverage20: null,
          gradedCount: 0,
          bySubject: [],
          submissions: [],
        };
      }

      const submissions = await this.prisma.submission.findMany({
        where: { studentId, grade: { not: null } },
        include: {
          assignment: {
            include: {
              subject: true,
              teacher: { select: { id: true, firstName: true, lastName: true } },
            },
          },
        },
        orderBy: { gradedAt: 'desc' },
      });

      const subjectMap = new Map<
        string,
        { subjectId: string; subjectName: string; grades20: number[]; count: number }
      >();

      const allGrades20: number[] = [];
      for (const s of submissions) {
        const max = s.assignment.maxPoints || 20;
        const g20 = ((s.grade || 0) / max) * 20;
        allGrades20.push(g20);
        const subId = s.assignment.subjectId;
        const cur = subjectMap.get(subId) || {
          subjectId: subId,
          subjectName: s.assignment.subject.name,
          grades20: [],
          count: 0,
        };
        cur.grades20.push(g20);
        cur.count += 1;
        subjectMap.set(subId, cur);
      }

      const bySubject = Array.from(subjectMap.values()).map((entry) => ({
        subjectId: entry.subjectId,
        subjectName: entry.subjectName,
        count: entry.count,
        average20: Number(
          (entry.grades20.reduce((a, b) => a + b, 0) / entry.grades20.length).toFixed(2),
        ),
      }));

      const overallAverage20 =
        allGrades20.length > 0
          ? Number((allGrades20.reduce((a, b) => a + b, 0) / allGrades20.length).toFixed(2))
          : null;

      return {
        accessGranted: true,
        accessStatus: ctx.accessStatus,
        overallAverage20,
        gradedCount: submissions.length,
        bySubject,
        submissions,
      };
    };

    return this.cache ? this.cache.getOrSet(cacheKey, 45, loadFn) : loadFn();
  }

  // ==================== BILANS PÉDAGOGIQUES STRUCTURÉS (LOT 3 ÉLÈVE) ====================

  async listStudentReports(studentId: string) {
    if (!studentId) return [];
    const reports = await this.prisma.studentEvaluationReport.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
    });
    if (reports.length === 0) return [];

    const teacherIds = Array.from(new Set(reports.map((r) => r.teacherId)));
    const subjectIds = Array.from(new Set(reports.map((r) => r.subjectId).filter(Boolean) as string[]));

    const [teachers, subjects] = await Promise.all([
      this.prisma.profile.findMany({
        where: { id: { in: teacherIds } },
        select: { id: true, firstName: true, lastName: true, pseudo: true },
      }),
      subjectIds.length > 0
        ? this.prisma.subject.findMany({
            where: { id: { in: subjectIds } },
            select: { id: true, name: true },
          })
        : Promise.resolve([]),
    ]);

    const teacherMap = new Map(teachers.map((t) => [t.id, t]));
    const subjectMap = new Map(subjects.map((s) => [s.id, s]));

    return reports.map((r) => ({
      ...r,
      teacher: teacherMap.get(r.teacherId) || null,
      subject: r.subjectId ? subjectMap.get(r.subjectId) || null : null,
    }));
  }

  async createStudentReport(dto: {
    studentId: string;
    teacherId: string;
    subjectId?: string;
    period?: string;
    strengths: string;
    weaknesses?: string;
    recommendation?: string;
    score?: number;
  }) {
    if (!dto.studentId || !dto.teacherId || !dto.strengths?.trim()) {
      throw new RpcException({
        statusCode: 400,
        message: 'Élève, enseignant et points forts sont obligatoires.',
      });
    }

    const created = await this.prisma.studentEvaluationReport.create({
      data: {
        studentId: dto.studentId,
        teacherId: dto.teacherId,
        subjectId: dto.subjectId || null,
        period: dto.period?.trim() || 'Trimestre 1',
        strengths: dto.strengths.trim(),
        weaknesses: dto.weaknesses?.trim() || null,
        recommendation: dto.recommendation?.trim() || null,
        score: dto.score !== undefined && dto.score !== null ? Number(dto.score) : null,
      },
    });

    // Notifier l'élève et ses parents liés
    try {
      const links = await this.prisma.parentStudent.findMany({
        where: { studentId: dto.studentId },
        select: { parentId: true },
      });
      if (this.prisma.notification?.createMany) {
        await this.prisma.notification.createMany({
          data: [
            {
              userId: dto.studentId,
              type: 'STUDENT_REPORT',
              title: `Nouveau bilan pédagogique (${created.period})`,
              message: `Un enseignant a publié votre bilan et vos recommandations de progression.`,
              linkUrl: '/etudiant/notes?tab=bilans',
            },
            ...links.map((l) => ({
              userId: l.parentId,
              type: 'STUDENT_REPORT',
              title: `Nouveau bilan pédagogique (${created.period})`,
              message: `Un enseignant a publié un bilan pédagogique pour votre enfant.`,
              linkUrl: '/parent/notes?tab=bilans',
            })),
          ],
        });
      }
    } catch {
      // Ne bloque jamais la création
    }

    return created;
  }

  // ===========================================================================
  // 3. MESSAGERIE INTERNE & PROTECTION DES MINEURS (SUPERVISION ADMIN)
  // ===========================================================================

  private isSupervisorRole(role?: string | null): boolean {
    return ['ADMIN', 'DIRECTION', 'SUPER_ADMIN', 'VIE_SCOLAIRE'].includes(String(role || ''));
  }

  async listConversations(userId: string) {
    if (!userId) return [];
    const viewer = await this.prisma.profile.findUnique({
      where: { id: userId },
      select: { role: true },
    });
    const participations = await this.prisma.chatParticipant.findMany({
      where: { userId },
      include: {
        conversation: {
          include: {
            participants: {
              include: {
                user: {
                  select: { id: true, pseudo: true, firstName: true, lastName: true, role: true },
                },
              },
            },
            messages: {
              take: 1,
              orderBy: { createdAt: 'desc' },
              include: {
                sender: { select: { id: true, firstName: true, lastName: true, role: true } },
              },
            },
          },
        },
      },
      orderBy: { conversation: { updatedAt: 'desc' } },
    });

    // Les parents ne doivent jamais voir les salons de classe / matières des élèves
    const filteredParticipations =
      viewer?.role === 'PARENT'
        ? participations.filter(
            (p) =>
              p.conversation.type !== 'class' &&
              p.conversation.type !== 'subject_channel',
          )
        : participations;

    const results = await Promise.all(
      filteredParticipations.map(async (p) => {
        const unreadCount = await this.prisma.chatMessage.count({
          where: {
            conversationId: p.conversationId,
            senderId: { not: userId },
            createdAt: { gt: p.lastReadAt },
          },
        });
        const otherParticipants = p.conversation.participants
          .map((cp) => cp.user)
          .filter((u) => u.id !== userId);

        return {
          id: p.conversation.id,
          type: p.conversation.type,
          studentId: p.conversation.studentId,
          title:
            p.conversation.title ||
            (otherParticipants[0]
              ? `${otherParticipants[0].firstName} ${otherParticipants[0].lastName}`
              : 'Discussion'),
          otherUser: otherParticipants[0] || null,
          participants: p.conversation.participants.map((cp) => cp.user),
          lastMessage: p.conversation.messages[0] || null,
          unreadCount,
          updatedAt: p.conversation.updatedAt,
        };
      }),
    );

    return results;
  }

  async getOrCreateDirectConversation(dto: {
    userId: string;
    targetUserId: string;
    initialSubject?: string;
  }) {
    if (!dto.userId || !dto.targetUserId || dto.userId === dto.targetUserId) {
      throw new RpcException({ statusCode: 400, message: 'Destinataire invalide.' });
    }

    const [sourceUser, targetUser] = await Promise.all([
      this.prisma.profile.findUnique({
        where: { id: dto.userId },
        select: { id: true, role: true, firstName: true, lastName: true },
      }),
      this.prisma.profile.findUnique({
        where: { id: dto.targetUserId },
        select: { id: true, role: true, firstName: true, lastName: true },
      }),
    ]);

    if (!sourceUser || !targetUser) {
      throw new RpcException({ statusCode: 404, message: 'Utilisateur introuvable.' });
    }

    // RÈGLE STRICTE PROTECTION DES MINEURS : interdiction des messages privés 1-à-1 Prof <-> Élève
    const isProfStudentPair =
      (sourceUser.role === 'ETUDIANT' && targetUser.role === 'PROF') ||
      (sourceUser.role === 'PROF' && targetUser.role === 'ETUDIANT');

    if (isProfStudentPair) {
      throw new RpcException({
        statusCode: 403,
        message:
          "Protection des mineurs : les messages privés directs entre enseignant et élève sont interdits. Utilisez un échange pédagogique encadré (visible par l'Administration) ou le canal de classe.",
      });
    }

    // Règle RBAC : un Parent ne peut écrire qu'à l'Administration, Direction, Vie Scolaire ou Professeur
    if (
      sourceUser.role === 'PARENT' &&
      (targetUser.role === 'ETUDIANT' || targetUser.role === 'PARENT')
    ) {
      throw new RpcException({
        statusCode: 403,
        message:
          "Un parent ne peut pas démarrer un message privé avec un élève ou un autre parent.",
      });
    }

    const existing = await this.prisma.chatConversation.findFirst({
      where: {
        type: 'direct',
        AND: [
          { participants: { some: { userId: dto.userId } } },
          { participants: { some: { userId: dto.targetUserId } } },
        ],
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
          },
        },
      },
    });

    if (existing) return existing;

    return this.prisma.chatConversation.create({
      data: {
        type: 'direct',
        title: dto.initialSubject?.trim() || null,
        participants: {
          create: [{ userId: dto.userId }, { userId: dto.targetUserId }],
        },
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
          },
        },
      },
    });
  }

  /**
   * Crée ou récupère une discussion pédagogique encadrée (Élève mineur + Enseignant + Administration/Vie Scolaire + Parent)
   */
  async createSupervisedConversation(dto: {
    actorId: string;
    studentId: string;
    teacherId: string;
    subject?: string;
  }) {
    if (!dto.studentId || !dto.teacherId) {
      throw new RpcException({ statusCode: 400, message: 'Élève et enseignant obligatoires.' });
    }

    const [student, teacher] = await Promise.all([
      this.prisma.profile.findUnique({
        where: { id: dto.studentId },
        select: { id: true, role: true, firstName: true, lastName: true, pseudo: true },
      }),
      this.prisma.profile.findUnique({
        where: { id: dto.teacherId },
        select: { id: true, role: true, firstName: true, lastName: true, pseudo: true },
      }),
    ]);

    if (!student || student.role !== 'ETUDIANT' || !teacher || teacher.role !== 'PROF') {
      throw new RpcException({
        statusCode: 400,
        message: 'Une discussion pédagogique encadrée associe un élève et un enseignant sous supervision administrative.',
      });
    }

    const existing = await this.prisma.chatConversation.findFirst({
      where: {
        type: 'supervised',
        AND: [
          { participants: { some: { userId: dto.studentId } } },
          { participants: { some: { userId: dto.teacherId } } },
        ],
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
          },
        },
      },
    });

    if (existing) return existing;

    const [supervisors, parentLinks] = await Promise.all([
      this.prisma.profile.findMany({
        where: { role: { in: ['ADMIN', 'VIE_SCOLAIRE', 'DIRECTION'] as any } },
        select: { id: true },
        take: 4,
      }),
      this.prisma.parentStudent.findMany({
        where: { studentId: dto.studentId },
        select: { parentId: true },
      }),
    ]);

    const participantIds = Array.from(
      new Set([
        dto.studentId,
        dto.teacherId,
        dto.actorId,
        ...supervisors.map((s) => s.id),
        ...parentLinks.map((p) => p.parentId),
      ].filter(Boolean)),
    );

    const title =
      dto.subject?.trim() ||
      `Échange encadré — ${student.firstName} ${student.lastName} & Pr. ${teacher.lastName}`;

    const created = await this.prisma.chatConversation.create({
      data: {
        type: 'supervised',
        studentId: dto.studentId,
        title,
        participants: {
          create: participantIds.map((uid) => ({ userId: uid })),
        },
      },
      include: {
        participants: {
          include: {
            user: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
          },
        },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId,
        action: 'SUPERVISED_CONVERSATION_CREATED',
        targetResource: created.id,
        details: { studentId: dto.studentId, teacherId: dto.teacherId, title },
      },
    });

    return created;
  }

  /**
   * Console de supervision administrative : l'Admin / Vie Scolaire / Direction consulte tous les échanges impliquant des élèves mineurs
   */
  async listSupervisedConversations(dto: {
    actorId: string;
    search?: string;
    page?: number;
    limit?: number;
  }) {
    const actor = await this.prisma.profile.findUnique({
      where: { id: dto.actorId },
      select: { id: true, role: true },
    });
    if (!actor || !this.isSupervisorRole(actor.role)) {
      throw new RpcException({
        statusCode: 403,
        message: "Accès réservé à l'Administration, la Vie Scolaire et la Direction.",
      });
    }

    const { page, limit, skip } = normalizePagination(dto.page, dto.limit || 20, 50);
    const where: any = {
      OR: [
        { type: { in: ['supervised', 'class'] } },
        { participants: { some: { user: { role: 'ETUDIANT' as any } } } },
      ],
    };

    if (dto.search?.trim()) {
      const q = dto.search.trim();
      where.AND = [
        {
          OR: [
            { title: { contains: q, mode: 'insensitive' } },
            {
              participants: {
                some: {
                  user: {
                    OR: [
                      { firstName: { contains: q, mode: 'insensitive' } },
                      { lastName: { contains: q, mode: 'insensitive' } },
                      { pseudo: { contains: q, mode: 'insensitive' } },
                    ],
                  },
                },
              },
            },
          ],
        },
      ];
    }

    const [total, rawConvs] = await Promise.all([
      this.prisma.chatConversation.count({ where }),
      this.prisma.chatConversation.findMany({
        where,
        skip,
        take: limit,
        include: {
          participants: {
            include: {
              user: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
            },
          },
          messages: {
            take: 1,
            orderBy: { createdAt: 'desc' },
            include: {
              sender: { select: { id: true, firstName: true, lastName: true, role: true } },
            },
          },
          _count: { select: { messages: true } },
        },
        orderBy: { updatedAt: 'desc' },
      }),
    ]);

    const items = rawConvs.map((c) => ({
      id: c.id,
      type: c.type,
      studentId: c.studentId,
      title:
        c.title ||
        c.participants.map((p) => `${p.user.firstName} ${p.user.lastName}`).join(' • '),
      participants: c.participants.map((p) => p.user),
      lastMessage: c.messages[0] || null,
      messagesCount: c._count.messages,
      unreadCount: 0,
      updatedAt: c.updatedAt,
    }));

    return buildPaginatedResult(items, total, page, limit);
  }

  async createClassConversation(dto: { classGroupId: string; title?: string; actorId: string }) {
    const actor = dto.actorId
      ? await this.prisma.profile.findUnique({
          where: { id: dto.actorId },
          select: { role: true },
        })
      : null;
    if (
      !actor ||
      (actor.role !== 'SUPER_ADMIN' &&
        actor.role !== 'DIRECTION' &&
        actor.role !== 'ADMIN' &&
        actor.role !== 'PROF')
    ) {
      throw new RpcException({
        statusCode: 403,
        message:
          'Seuls la Direction, l’Administration et les Professeurs peuvent créer un salon de classe.',
      });
    }

    const cls = await this.prisma.classGroup.findUnique({
      where: { id: dto.classGroupId },
      include: {
        enrollments: { select: { studentId: true, accessStatus: true } },
      },
    });
    if (!cls) {
      throw new RpcException({ statusCode: 404, message: 'Classe introuvable.' });
    }

    const channelTitle = dto.title?.trim() || `Canal — ${cls.name}`;
    const existing = await this.prisma.chatConversation.findFirst({
      where: { type: 'class', title: channelTitle },
    });
    if (existing) return existing;

    const memberIds = Array.from(
      new Set([
        dto.actorId,
        ...cls.enrollments
          .filter((e) => isAccessGranted(e.accessStatus))
          .map((e) => e.studentId),
      ]),
    );

    return this.prisma.chatConversation.create({
      data: {
        type: 'class',
        title: channelTitle,
        participants: {
          create: memberIds.map((uid) => ({ userId: uid })),
        },
      },
    });
  }

  async listMessages(dto: {
    conversationId: string;
    userId?: string;
    page?: number;
    limit?: number;
  }) {
    if (dto.userId) {
      const [participant, actor] = await Promise.all([
        this.prisma.chatParticipant.findUnique({
          where: {
            conversationId_userId: { conversationId: dto.conversationId, userId: dto.userId },
          },
        }),
        this.prisma.profile.findUnique({
          where: { id: dto.userId },
          select: { role: true },
        }),
      ]);
      if (!participant && !this.isSupervisorRole(actor?.role)) {
        throw new RpcException({
          statusCode: 403,
          message: "Accès non autorisé à cette conversation.",
        });
      }
      if (participant) {
        await this.markConversationRead(dto.conversationId, dto.userId);
      }
    }

    const { page, limit, skip } = normalizePagination(dto.page, dto.limit || 40, 100);
    const [total, rawMessages] = await Promise.all([
      this.prisma.chatMessage.count({ where: { conversationId: dto.conversationId } }),
      this.prisma.chatMessage.findMany({
        where: { conversationId: dto.conversationId },
        skip,
        take: limit,
        include: {
          sender: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return buildPaginatedResult(rawMessages.reverse(), total, page, limit);
  }

  async sendMessage(dto: {
    conversationId: string;
    senderId: string;
    content: string;
    attachmentKey?: string;
  }) {
    if (!dto.conversationId || !dto.senderId || (!dto.content?.trim() && !dto.attachmentKey)) {
      throw new RpcException({ statusCode: 400, message: 'Le message ne peut pas être vide.' });
    }

    const [conv, senderProfile] = await Promise.all([
      this.prisma.chatConversation.findUnique({
        where: { id: dto.conversationId },
        select: { id: true, type: true },
      }),
      this.prisma.profile.findUnique({
        where: { id: dto.senderId },
        select: { role: true },
      }),
    ]);

    if (!conv) {
      throw new RpcException({ statusCode: 404, message: 'Conversation introuvable.' });
    }

    // Protection des mineurs : dans un échange encadré (prof <-> élève),
    // l'administration / direction / vie scolaire est en LECTURE SEULE stricte (supervision uniquement).
    if (conv.type === 'supervised' && this.isSupervisorRole(senderProfile?.role)) {
      throw new RpcException({
        statusCode: 403,
        message:
          "Mode supervision uniquement : l'administration, la direction et la vie scolaire ne peuvent pas écrire dans un échange encadré entre professeur et élève.",
      });
    }

    // Règle RBAC : un Parent ne peut pas écrire dans un salon de classe des élèves
    if (
      senderProfile?.role === 'PARENT' &&
      (conv.type === 'class' || conv.type === 'subject_channel')
    ) {
      throw new RpcException({
        statusCode: 403,
        message: "Les parents n'ont pas accès aux salons de classe des élèves.",
      });
    }

    // Règle RBAC : les annonces officielles (élèves et parents) sont en lecture seule
    if (
      (conv.type === 'announcement' || conv.type === 'parent_announcements') &&
      (senderProfile?.role === 'PARENT' || senderProfile?.role === 'ETUDIANT')
    ) {
      throw new RpcException({
        statusCode: 403,
        message: 'Ce canal d’annonces officielles est en lecture seule.',
      });
    }

    let participant = await this.prisma.chatParticipant.findUnique({
      where: {
        conversationId_userId: { conversationId: dto.conversationId, userId: dto.senderId },
      },
    });
    if (!participant) {
      if (this.isSupervisorRole(senderProfile?.role)) {
        participant = await this.prisma.chatParticipant.create({
          data: { conversationId: dto.conversationId, userId: dto.senderId },
        });
      } else {
        throw new RpcException({ statusCode: 403, message: 'Vous ne participez pas à cette conversation.' });
      }
    }

    const [message] = await Promise.all([
      this.prisma.chatMessage.create({
        data: {
          conversationId: dto.conversationId,
          senderId: dto.senderId,
          content: (dto.content || '').trim(),
          attachmentKey: dto.attachmentKey || null,
        },
        include: {
          sender: { select: { id: true, pseudo: true, firstName: true, lastName: true, role: true } },
        },
      }),
      this.prisma.chatConversation.update({
        where: { id: dto.conversationId },
        data: { updatedAt: new Date() },
      }),
      this.prisma.chatParticipant.update({
        where: {
          conversationId_userId: { conversationId: dto.conversationId, userId: dto.senderId },
        },
        data: { lastReadAt: new Date() },
      }),
    ]);

    await this.cache?.invalidatePrefix('pedagogie:unread:');
    return message;
  }

  async markConversationRead(conversationId: string, userId: string) {
    await this.prisma.chatParticipant
      .update({
        where: { conversationId_userId: { conversationId, userId } },
        data: { lastReadAt: new Date() },
      })
      .catch(() => {});
    await this.cache?.invalidatePrefix(`pedagogie:unread:${userId}`);
    return { read: true };
  }

  async getUnreadCount(userId: string) {
    if (!userId) return { unreadCount: 0 };
    const cacheKey = `pedagogie:unread:${userId}`;
    const loadFn = async () => {
      const parts = await this.prisma.chatParticipant.findMany({
        where: { userId },
        select: { conversationId: true, lastReadAt: true },
      });
      if (parts.length === 0) return { unreadCount: 0 };
      const counts = await Promise.all(
        parts.map((p) =>
          this.prisma.chatMessage.count({
            where: {
              conversationId: p.conversationId,
              senderId: { not: userId },
              createdAt: { gt: p.lastReadAt },
            },
          }),
        ),
      );
      return { unreadCount: counts.reduce((a, b) => a + b, 0) };
    };
    return this.cache ? this.cache.getOrSet(cacheKey, 20, loadFn) : loadFn();
  }

  // ==================== SALONS AUTOMATIQUES (PARENTS, ÉLÈVES/ADULTES, PROFS, ADMIN) ====================

  private async upsertAutoChannel(params: {
    type: string;
    title: string;
    classGroupId?: string | null;
    memberIds: string[];
  }) {
    const existing = await this.prisma.chatConversation.findFirst({
      where: params.classGroupId
        ? { type: params.type, classGroupId: params.classGroupId }
        : { type: params.type, title: params.title },
    });

    const conv =
      existing ||
      (await this.prisma.chatConversation.create({
        data: {
          type: params.type,
          title: params.title,
          classGroupId: params.classGroupId || null,
        },
      }));

    const uniqueMembers = Array.from(new Set(params.memberIds.filter(Boolean)));
    if (uniqueMembers.length > 0) {
      await this.prisma.chatParticipant.createMany({
        data: uniqueMembers.map((userId) => ({
          conversationId: conv.id,
          userId,
        })),
        skipDuplicates: true,
      });
    }

    return conv;
  }

  async syncAutoChannels(dto: { classGroupId?: string; actorId?: string }) {
    const [staff, teachers, classes, parentLinks] = await Promise.all([
      this.prisma.profile.findMany({
        where: {
          isActive: true,
          role: { in: ['SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE'] },
        },
        select: { id: true, role: true },
      }),
      this.prisma.profile.findMany({
        where: { isActive: true, role: 'PROF' },
        select: { id: true },
      }),
      this.prisma.classGroup.findMany({
        where: dto.classGroupId ? { id: dto.classGroupId } : undefined,
        include: {
          enrollments: { select: { studentId: true } },
        },
      }),
      this.prisma.parentStudent.findMany({
        select: { parentId: true, studentId: true },
      }),
    ]);

    const staffIds = staff.map((s) => s.id);
    const teacherIds = teachers.map((t) => t.id);

    // 1. Canal interne Direction & Administration (invisibles aux profs/parents/élèves)
    await this.upsertAutoChannel({
      type: 'staff_internal',
      title: '🛡️ Coordination Direction & Administration',
      memberIds: staffIds,
    });

    // 2. Canal Équipe & Annonces Professeurs (profs + staff)
    await this.upsertAutoChannel({
      type: 'teachers_team',
      title: '🎓 Annonces & Équipe Professeurs',
      memberIds: [...staffIds, ...teacherIds],
    });

    // 3. Pour chaque classe : 1 salon Annonces Élèves/Adultes + 1 salon Annonces Parents
    for (const cls of classes) {
      const studentIds = cls.enrollments.map((e) => e.studentId);
      const parentIds = parentLinks
        .filter((l) => studentIds.includes(l.studentId))
        .map((l) => l.parentId);

      // Salon Élèves (inclut automatiquement les élèves adultes sans parent)
      await this.upsertAutoChannel({
        type: 'announcement',
        title: `📢 Annonces Classe — ${cls.name}`,
        classGroupId: cls.id,
        memberIds: [...staffIds, ...teacherIds, ...studentIds],
      });

      // Salon Parents de la classe (rempli automatiquement via les liens parent <-> enfant)
      await this.upsertAutoChannel({
        type: 'parent_announcements',
        title: `📢 Annonces Parents — ${cls.name}`,
        classGroupId: cls.id,
        memberIds: [...staffIds, ...teacherIds, ...parentIds],
      });
    }

    await this.cache?.invalidatePrefix('pedagogie:unread:');
    return this.listAutoChannels();
  }

  async listAutoChannels() {
    const autoTypes = ['staff_internal', 'teachers_team', 'announcement', 'parent_announcements'];
    const convs = await this.prisma.chatConversation.findMany({
      where: { type: { in: autoTypes } },
      include: {
        participants: {
          include: {
            user: { select: { id: true, firstName: true, lastName: true, role: true } },
          },
        },
        _count: { select: { messages: true, participants: true } },
      },
      orderBy: [{ type: 'asc' }, { title: 'asc' }],
    });

    return convs.map((c) => ({
      id: c.id,
      type: c.type,
      title: c.title,
      classGroupId: c.classGroupId,
      participantsCount: c._count.participants,
      messagesCount: c._count.messages,
      participants: c.participants.map((p) => p.user),
      updatedAt: c.updatedAt,
    }));
  }
}
