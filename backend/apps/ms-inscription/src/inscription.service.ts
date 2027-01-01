import { Injectable, OnModuleInit, OnModuleDestroy, Optional } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import * as nodemailer from 'nodemailer';
import {
  PrismaService,
  RedisCacheService,
  buildPaginatedResult,
  calculateCartTotalDa,
  generatePaymentInstallments,
  isAccessGranted,
  normalizePagination,
} from '@app/common';
import {
  AccessStatus,
  InscriptionStatus,
  PaymentMethod,
  PaymentMode,
  PaymentStatus,
} from '@prisma/client';

@Injectable()
export class InscriptionService implements OnModuleInit, OnModuleDestroy {
  private overdueTimer?: ReturnType<typeof setInterval>;

  constructor(
    private readonly prisma: PrismaService,
    @Optional() private readonly cache?: RedisCacheService,
  ) { }

  onModuleInit() {
    if (process.env.NODE_ENV === 'test') return;
    // Vérification automatique des échéances & rappels toutes les heures
    this.overdueTimer = setInterval(() => {
      void this.checkOverduePayments('SYSTEM_CRON').catch(() => {});
    }, 60 * 60 * 1000);
  }

  onModuleDestroy() {
    if (this.overdueTimer) clearInterval(this.overdueTimer);
  }

  /**
   * Étape 1 (L8) : Inscription pédagogique (Validation du panier d'offres en DA)
   */
  async createEnrollment(dto: {
    studentId: string;
    parentId?: string;
    offerIds: string[];
    paymentMode?: PaymentMode;
  }) {
    if (!dto.offerIds || dto.offerIds.length === 0) {
      throw new RpcException({ statusCode: 400, message: 'Le panier est vide' });
    }

    const offers = await this.prisma.offer.findMany({
      where: { id: { in: dto.offerIds } },
    });

    if (offers.length === 0) {
      throw new RpcException({ statusCode: 404, message: 'Aucune offre valide trouvée' });
    }

    // Anti-doublon : bloquer si l'élève a déjà une inscription en attente pour la même offre
    if (this.prisma.enrollment?.findFirst) {
      const existingPending = await this.prisma.enrollment.findFirst({
        where: {
          studentId: dto.studentId,
          inscriptionStatus: {
            in: [InscriptionStatus.EN_ATTENTE_PAIEMENT, InscriptionStatus.EN_ATTENTE_VALIDATION],
          },
          items: { some: { offerId: { in: dto.offerIds } } },
        },
        select: { reference: true },
      });
      if (existingPending) {
        throw new RpcException({
          statusCode: 409,
          message: `Une inscription en attente (${existingPending.reference}) existe déjà pour cette offre.`,
        });
      }
    }

    const totalAmountDa = calculateCartTotalDa(
      offers.map((o) => ({ priceDa: o.priceDa, quantity: 1 })),
    );
    const paymentMode = dto.paymentMode || PaymentMode.COMPTANT;
    const schedules = generatePaymentInstallments(totalAmountDa, paymentMode);

    const count = await this.prisma.enrollment.count();
    const reference = `INS-2026-${String(count + 1).padStart(4, '0')}`;

    const enrollment = await this.prisma.enrollment.create({
      data: {
        reference,
        studentId: dto.studentId,
        parentId: dto.parentId || null,
        inscriptionStatus: InscriptionStatus.EN_ATTENTE_PAIEMENT,
        accessStatus: AccessStatus.NON_VALIDE_NON_AUTORISE,
        totalAmountDa,
        paymentMode,
        authorizationNote: 'Panier pédagogique validé. Dossier administratif et paiement requis.',
        items: {
          create: offers.map((o) => ({
            offerId: o.id,
            unitPriceDa: o.priceDa,
            quantity: 1,
          })),
        },
        payments: {
          create: schedules.map((s) => ({
            installmentNum: s.installmentNum,
            amountDa: s.amountDa,
            dueDate: s.dueDate,
            status: PaymentStatus.EN_ATTENTE,
          })),
        },
      },
      include: {
        student: { select: { id: true, pseudo: true, firstName: true, lastName: true, levelCode: true } },
        items: { include: { offer: true } },
        payments: true,
        documents: true,
      },
    });

    await this.cache?.invalidatePrefix('finances:');
    return enrollment;
  }

  async listEnrollments(filters: { studentId?: string; status?: string }) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: {
        studentId: filters.studentId || undefined,
        accessStatus: filters.status ? (filters.status as AccessStatus) : undefined,
      },
      include: {
        student: { select: { id: true, pseudo: true, firstName: true, lastName: true, levelCode: true, phone: true } },
        parent: { select: { id: true, pseudo: true, firstName: true, lastName: true } },
        items: { include: { offer: true } },
        payments: { orderBy: { installmentNum: 'asc' } },
        documents: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    const studentIds = Array.from(new Set(enrollments.map((e) => e.studentId)));
    const attendedMap = new Map<string, number>();
    if (studentIds.length > 0 && this.prisma.attendance?.groupBy) {
      const grouped = await this.prisma.attendance.groupBy({
        by: ['studentId'],
        where: { studentId: { in: studentIds } },
        _count: { _all: true },
      });
      for (const g of grouped) {
        attendedMap.set(g.studentId, g._count._all);
      }
    }

    return enrollments.map((e) => {
      const sessionsTotal = (e.items || []).reduce(
        (acc, it) => acc + (it.offer?.sessionsCount || 0) * (it.quantity || 1),
        0,
      );
      const sessionsAttended = attendedMap.get(e.studentId) || 0;
      const sessionsRemaining = Math.max(0, sessionsTotal - sessionsAttended);
      const paidDa = (e.payments || [])
        .filter((p) => p.status === PaymentStatus.PAYE)
        .reduce((acc, p) => acc + (p.amountDa || 0), 0);
      return {
        ...e,
        sessionsTotal,
        sessionsAttended,
        sessionsRemaining,
        paidDa,
        remainingDa: Math.max(0, (e.totalAmountDa || 0) - paidDa),
      };
    });
  }

  async getEnrollment(id: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id },
      include: {
        student: { select: { id: true, pseudo: true, firstName: true, lastName: true, levelCode: true } },
        items: { include: { offer: true } },
        payments: { orderBy: { installmentNum: 'asc' } },
        documents: true,
      },
    });
    if (!enrollment) {
      throw new RpcException({ statusCode: 404, message: 'Inscription introuvable' });
    }
    await this.cache?.invalidatePrefix('finances:');
    return enrollment;
  }

  /**
   * Étape 2.1 (L8) : Constitution du dossier administratif
   */
  async submitAdminDossier(dto: {
    enrollmentId: string;
    documents: { docType: string; fileKey: string; fileName: string }[];
  }) {
    const enrollment = await this.prisma.enrollment.findUnique({ where: { id: dto.enrollmentId } });
    if (!enrollment) {
      throw new RpcException({ statusCode: 404, message: 'Inscription introuvable' });
    }

    return this.prisma.enrollment.update({
      where: { id: dto.enrollmentId },
      data: {
        inscriptionStatus: InscriptionStatus.EN_ATTENTE_VALIDATION,
        documents: {
          create: (dto.documents || []).map((d) => ({
            docType: d.docType,
            fileKey: d.fileKey,
            fileName: d.fileName,
          })),
        },
      },
      include: { items: { include: { offer: true } }, payments: true, documents: true },
    });
  }

  /**
   * F02.4 : Lister les pièces justificatives d'une inscription
   */
  async listDocuments(enrollmentId: string) {
    return this.prisma.enrollmentDocument.findMany({
      where: { enrollmentId },
      orderBy: { uploadedAt: 'desc' },
    });
  }

  /**
   * F02.4 : Ajouter une pièce justificative (stockée dans le bucket MinIO ecole-documents)
   */
  async addDocument(dto: {
    enrollmentId: string;
    docType: string;
    fileKey: string;
    fileName: string;
    actorId?: string;
  }) {
    if (!dto.enrollmentId || !dto.docType || !dto.fileKey || !dto.fileName) {
      throw new RpcException({ statusCode: 400, message: 'Informations de pièce justificative incomplètes.' });
    }
    const enrollment = await this.prisma.enrollment.findUnique({ where: { id: dto.enrollmentId } });
    if (!enrollment) {
      throw new RpcException({ statusCode: 404, message: 'Inscription introuvable' });
    }

    const doc = await this.prisma.enrollmentDocument.create({
      data: {
        enrollmentId: dto.enrollmentId,
        docType: dto.docType.trim(),
        fileKey: dto.fileKey.trim(),
        fileName: dto.fileName.trim(),
        verified: false,
        status: 'EN_ATTENTE',
      },
    });

    if (enrollment.inscriptionStatus === InscriptionStatus.PEDAGOGIQUE_EN_COURS) {
      await this.prisma.enrollment.update({
        where: { id: dto.enrollmentId },
        data: { inscriptionStatus: InscriptionStatus.EN_ATTENTE_VALIDATION },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || enrollment.studentId,
        action: 'DOCUMENT_UPLOADED',
        targetResource: doc.id,
        details: { enrollmentId: dto.enrollmentId, docType: doc.docType, fileName: doc.fileName },
      },
    });
    await this.cache?.invalidatePrefix('finances:');
    return doc;
  }

  /**
   * F02.4 : Valider ou refuser une pièce justificative (ADMIN / DIRECTION)
   */
  async reviewDocument(dto: {
    enrollmentId: string;
    docId: string;
    status: 'VALIDE' | 'REFUSE';
    rejectionReason?: string;
    actorId?: string;
  }) {
    const doc = await this.prisma.enrollmentDocument.findFirst({
      where: { id: dto.docId, enrollmentId: dto.enrollmentId },
      include: { enrollment: { select: { studentId: true } } },
    });
    if (!doc) {
      throw new RpcException({ statusCode: 404, message: 'Pièce justificative introuvable' });
    }
    if (dto.status === 'REFUSE' && !dto.rejectionReason?.trim()) {
      throw new RpcException({ statusCode: 400, message: 'Le motif de refus est obligatoire.' });
    }

    const updated = await this.prisma.enrollmentDocument.update({
      where: { id: dto.docId },
      data: {
        status: dto.status,
        verified: dto.status === 'VALIDE',
        rejectionReason: dto.status === 'REFUSE' ? dto.rejectionReason!.trim() : null,
        reviewedById: dto.actorId || null,
        reviewedAt: new Date(),
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: dto.status === 'VALIDE' ? 'DOCUMENT_VALIDATED' : 'DOCUMENT_REJECTED',
        targetResource: doc.id,
        details: {
          enrollmentId: dto.enrollmentId,
          docType: doc.docType,
          status: dto.status,
          rejectionReason: updated.rejectionReason,
        },
      },
    });

    // F02.7 : Notification automatique au parent & à l'élève
    await this.notifyStudentAndParents(
      doc.enrollment.studentId,
      dto.status === 'VALIDE' ? 'DOCUMENT_VALIDATED' : 'DOCUMENT_REJECTED',
      dto.status === 'VALIDE'
        ? `Pièce validée : ${doc.docType}`
        : `Pièce refusée : ${doc.docType}`,
      dto.status === 'VALIDE'
        ? `Votre pièce justificative "${doc.fileName}" a été validée par l'administration.`
        : `Votre pièce "${doc.fileName}" a été refusée. Motif : ${updated.rejectionReason}. Merci de la remplacer.`,
      '/parent/paiements',
    );

    await this.cache?.invalidatePrefix('finances:');
    return updated;
  }

  /**
   * Helper F02.7 / F13.13 : notifier un élève et ses parents liés
   */
  private async notifyStudentAndParents(
    studentId: string,
    type: string,
    title: string,
    message: string,
    parentLinkUrl = '/parent/paiements',
  ) {
    try {
      const links = this.prisma.parentStudent?.findMany
        ? await this.prisma.parentStudent.findMany({
            where: { studentId },
            select: { parentId: true },
          })
        : [];
      const recipients = new Set<string>([studentId, ...links.map((l) => l.parentId)]);
      if (this.prisma.notification?.createMany) {
        await this.prisma.notification.createMany({
          data: Array.from(recipients).map((userId) => ({
            userId,
            type,
            title,
            message,
            linkUrl: userId === studentId ? '/etudiant/cours' : parentLinkUrl,
          })),
        });
      }
    } catch {
      // Ne bloque jamais le workflow métier principal
    }
  }

  /**
   * F13.13 : Détecter les échéances en retard, passer en EN_RETARD et notifier parents + administration
   */
  async checkOverduePayments(actorId?: string) {
    const now = new Date();
    const overdue = await this.prisma.paymentSchedule.findMany({
      where: {
        status: PaymentStatus.EN_ATTENTE,
        dueDate: { lt: now },
      },
      include: {
        enrollment: {
          select: {
            id: true,
            reference: true,
            studentId: true,
            student: { select: { firstName: true, lastName: true } },
          },
        },
      },
    });

    if (overdue.length === 0) {
      return { updatedCount: 0, notifiedCount: 0 };
    }

    await this.prisma.paymentSchedule.updateMany({
      where: { id: { in: overdue.map((o) => o.id) } },
      data: { status: PaymentStatus.EN_RETARD },
    });

    let notifiedCount = 0;
    for (const sched of overdue) {
      const studentName = `${sched.enrollment.student?.firstName || ''} ${sched.enrollment.student?.lastName || ''}`.trim() || 'l’élève';
      await this.notifyStudentAndParents(
        sched.enrollment.studentId,
        'PAYMENT_OVERDUE',
        `Paiement en retard (${sched.enrollment.reference})`,
        `La tranche n°${sched.installmentNum} (${sched.amountDa} DA) pour ${studentName} est arrivée à échéance le ${sched.dueDate.toLocaleDateString('fr-DZ')}.`,
        '/parent/paiements',
      );
      notifiedCount += 1;
    }

    // Notifier aussi les comptes ADMIN / DIRECTION
    const staff = await this.prisma.profile.findMany({
      where: { role: { in: ['ADMIN', 'DIRECTION', 'SUPER_ADMIN'] as any } },
      select: { id: true },
    });
    if (staff.length > 0 && this.prisma.notification?.createMany) {
      await this.prisma.notification.createMany({
        data: staff.map((s) => ({
          userId: s.id,
          type: 'PAYMENT_OVERDUE',
          title: `${overdue.length} échéance(s) passée(s) en retard`,
          message: `Vérification automatique effectuée : ${overdue.length} échéance(s) de paiement sont désormais en retard.`,
          linkUrl: '/admin/caisse',
        })),
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action: 'OVERDUE_PAYMENTS_CHECKED',
        targetResource: 'payment_schedules',
        details: { updatedCount: overdue.length },
      },
    });

    await this.cache?.invalidatePrefix('finances:');
    return { updatedCount: overdue.length, notifiedCount };
  }

  /**
   * F02.4 : Supprimer une pièce justificative (pour remplacement)
   */
  async deleteDocument(dto: { enrollmentId: string; docId: string; actorId?: string }) {
    const doc = await this.prisma.enrollmentDocument.findFirst({
      where: { id: dto.docId, enrollmentId: dto.enrollmentId },
    });
    if (!doc) {
      throw new RpcException({ statusCode: 404, message: 'Pièce justificative introuvable' });
    }
    await this.prisma.enrollmentDocument.delete({ where: { id: dto.docId } });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'DOCUMENT_DELETED',
        targetResource: dto.docId,
        details: { enrollmentId: dto.enrollmentId, docType: doc.docType },
      },
    });
    await this.cache?.invalidatePrefix('finances:');
    return { deleted: true, id: dto.docId };
  }

  /**
   * Enregistrement d'un paiement au guichet ou en ligne (E13 - F13.12)
   */
  async recordPayment(dto: {
    scheduleId: string;
    method: PaymentMethod;
    recordedById?: string;
  }) {
    const schedule = await this.prisma.paymentSchedule.findUnique({
      where: { id: dto.scheduleId },
      include: { enrollment: true },
    });
    if (!schedule) {
      throw new RpcException({ statusCode: 404, message: 'Échéance introuvable' });
    }

    const receiptNumber = `REC-2026-${Date.now().toString().slice(-6)}`;
    const updated = await this.prisma.paymentSchedule.update({
      where: { id: dto.scheduleId },
      data: {
        status: PaymentStatus.PAYE,
        method: dto.method,
        paidAt: new Date(),
        receiptNumber,
        recordedById: dto.recordedById || null,
      },
    });

    // Passage automatique en attente de validation admin si encore en attente de paiement
    if (schedule.enrollment.inscriptionStatus === InscriptionStatus.EN_ATTENTE_PAIEMENT) {
      await this.prisma.enrollment.update({
        where: { id: schedule.enrollmentId },
        data: { inscriptionStatus: InscriptionStatus.EN_ATTENTE_VALIDATION },
      });
    }

    await this.cache?.invalidatePrefix('finances:');
    void this.sendPaymentSynthesisEmail(schedule.enrollmentId, updated);
    return updated;
  }

  /**
   * Synthèse automatique par email après validation d'un paiement (Mailtrap / SMTP)
   */
  private async sendPaymentSynthesisEmail(enrollmentId: string, schedule: any) {
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (!smtpHost || !smtpUser || !smtpPass) return;

    try {
      const enrollment = await this.prisma.enrollment.findUnique({
        where: { id: enrollmentId },
        include: {
          student: { select: { firstName: true, lastName: true, email: true } },
          parent: { select: { firstName: true, lastName: true, email: true } },
          items: { include: { offer: { select: { title: true } } } },
          payments: true,
        },
      });
      if (!enrollment) return;

      const recipients = Array.from(
        new Set(
          [enrollment.parent?.email, enrollment.student?.email]
            .filter((e): e is string => !!e && e.includes('@'))
        ),
      );
      if (recipients.length === 0) return;

      const discount = enrollment.discountAmountDa || 0;
      const netTotal = Math.max(0, enrollment.totalAmountDa - discount);
      const totalPaid = enrollment.payments
        .filter((p) => p.status === PaymentStatus.PAYE)
        .reduce((sum, p) => sum + p.amountDa, 0);
      const remaining = Math.max(0, netTotal - totalPaid);
      const offersList =
        enrollment.items.map((it) => it.offer?.title).filter(Boolean).join(', ') || 'Formation';
      const studentName = `${enrollment.student?.firstName || ''} ${enrollment.student?.lastName || ''}`.trim();
      const smtpPort = Number(process.env.SMTP_PORT || 2525);
      const fromAddr = process.env.SMTP_FROM || 'École SoutienPlus <no-reply@ecole-ai.dz>';

      const transporter = nodemailer.createTransport({
        host: smtpHost,
        port: smtpPort,
        secure: smtpPort === 465,
        auth: { user: smtpUser, pass: smtpPass },
      });

      await transporter.sendMail({
        from: fromAddr,
        to: recipients.join(', '),
        subject: `Confirmation de paiement — ${enrollment.reference} (${schedule.receiptNumber || 'Reçu'})`,
        text: [
          `Bonjour,`,
          ``,
          `Nous confirmons la réception de votre paiement pour l'inscription ${enrollment.reference} de ${studentName}.`,
          `Offre(s) : ${offersList}`,
          `Montant de cette échéance : ${schedule.amountDa.toLocaleString('fr-FR')} DA`,
          `Sous-total : ${enrollment.totalAmountDa.toLocaleString('fr-FR')} DA`,
          discount > 0
            ? `Remise accordée : -${discount.toLocaleString('fr-FR')} DA${enrollment.discountReason ? ` (${enrollment.discountReason})` : ''}`
            : null,
          `Net à payer : ${netTotal.toLocaleString('fr-FR')} DA`,
          `Total payé : ${totalPaid.toLocaleString('fr-FR')} DA`,
          `Reste à payer : ${remaining.toLocaleString('fr-FR')} DA`,
          `Reçu : ${schedule.receiptNumber || '—'}`,
          `Mode : ${schedule.method || '—'}`,
          ``,
          `Merci de votre confiance — École SoutienPlus`,
        ]
          .filter((l) => l !== null)
          .join('\n'),
      });
    } catch (err) {
      console.warn('Payment synthesis email skipped/failed:', (err as any)?.message);
    }
  }

  /**
   * Appliquer / modifier une réduction (remise) en DA sur une inscription
   */
  async updateDiscount(dto: {
    enrollmentId: string;
    discountAmountDa: number;
    discountReason?: string | null;
    adminId?: string;
  }) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: dto.enrollmentId },
    });
    if (!enrollment) {
      throw new RpcException({ statusCode: 404, message: 'Inscription introuvable' });
    }
    const cleanDiscount = Math.max(0, Math.min(Math.round(dto.discountAmountDa || 0), enrollment.totalAmountDa));
    const updated = await this.prisma.enrollment.update({
      where: { id: dto.enrollmentId },
      data: {
        discountAmountDa: cleanDiscount,
        discountReason: cleanDiscount > 0 ? dto.discountReason || null : null,
      },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.adminId || null,
        action: 'ENROLLMENT_DISCOUNT_UPDATED',
        targetResource: enrollment.reference,
        details: {
          discountAmountDa: cleanDiscount,
          discountReason: updated.discountReason,
          netTotalDa: Math.max(0, enrollment.totalAmountDa - cleanDiscount),
        },
      },
    });
    await this.cache?.invalidatePrefix('finances:');
    return updated;
  }

  /**
   * Validation / Autorisation F02.6 PAR UNITÉ (EnrollmentItem) au sein d'un même panier
   */
  async updateItemAccessStatus(dto: {
    enrollmentId: string;
    itemId: string;
    accessStatus: AccessStatus;
    adminId?: string;
  }) {
    const item = await this.prisma.enrollmentItem.findUnique({
      where: { id: dto.itemId },
      include: { enrollment: true, offer: { select: { title: true } } },
    });
    if (!item || item.enrollmentId !== dto.enrollmentId) {
      throw new RpcException({ statusCode: 404, message: 'Unité introuvable dans cette inscription.' });
    }
    const updated = await this.prisma.enrollmentItem.update({
      where: { id: dto.itemId },
      data: { accessStatus: dto.accessStatus },
      include: { offer: { select: { id: true, title: true, code: true } } },
    });
    await this.prisma.auditLog.create({
      data: {
        actorId: dto.adminId || null,
        action: 'ENROLLMENT_ITEM_ACCESS_UPDATED',
        targetResource: `${item.enrollment.reference}:${item.offer?.title || item.offerId}`,
        details: {
          itemId: item.id,
          offerTitle: item.offer?.title,
          accessStatus: dto.accessStatus,
        },
      },
    });
    await this.cache?.invalidatePrefix('finances:');
    return updated;
  }

  /**
   * Basculer manuellement le statut d'une échéance (Admin : marquer comme PAYÉ / EN ATTENTE / EN RETARD)
   */
  async updatePaymentStatus(dto: {
    scheduleId: string;
    status: PaymentStatus;
    method?: PaymentMethod;
    recordedById?: string;
  }) {
    const schedule = await this.prisma.paymentSchedule.findUnique({
      where: { id: dto.scheduleId },
      include: { enrollment: true },
    });
    if (!schedule) {
      throw new RpcException({ statusCode: 404, message: 'Échéance introuvable' });
    }

    const isPaid = dto.status === PaymentStatus.PAYE;
    const updated = await this.prisma.paymentSchedule.update({
      where: { id: dto.scheduleId },
      data: {
        status: dto.status,
        method: isPaid ? dto.method || schedule.method || PaymentMethod.ESPECES_GUICHET : null,
        paidAt: isPaid ? schedule.paidAt || new Date() : null,
        receiptNumber: isPaid
          ? schedule.receiptNumber || `REC-2026-${Date.now().toString().slice(-6)}`
          : null,
        recordedById: dto.recordedById || schedule.recordedById,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.recordedById || null,
        action: 'PAYMENT_STATUS_UPDATED',
        targetResource: schedule.enrollment.reference,
        details: {
          scheduleId: dto.scheduleId,
          installmentNum: schedule.installmentNum,
          amountDa: schedule.amountDa,
          status: dto.status,
          method: updated.method,
        },
      },
    });

    await this.cache?.invalidatePrefix('finances:');
    if (isPaid) {
      void this.sendPaymentSynthesisEmail(schedule.enrollmentId, updated);
    }
    return updated;
  }

  /**
   * Matrice des 4 statuts d'autorisation par l'Agent Administratif (Réunion 09/11 & F02.5)
   */
  async updateAccessStatus(dto: {
    enrollmentId: string;
    accessStatus: AccessStatus;
    adminId?: string;
    note?: string;
  }) {
    const existing = await this.prisma.enrollment.findUnique({ where: { id: dto.enrollmentId } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Inscription introuvable' });
    }

    const isValidated =
      dto.accessStatus === AccessStatus.VALIDE_AUTORISE ||
      dto.accessStatus === AccessStatus.VALIDE_NON_AUTORISE;

    const updated = await this.prisma.enrollment.update({
      where: { id: dto.enrollmentId },
      data: {
        accessStatus: dto.accessStatus,
        inscriptionStatus: isValidated ? InscriptionStatus.VALIDEE : InscriptionStatus.EN_ATTENTE_VALIDATION,
        authorizedById: dto.adminId || null,
        validatedById: isValidated ? dto.adminId || null : existing.validatedById,
        validatedAt: isValidated ? new Date() : existing.validatedAt,
        authorizationNote: dto.note || existing.authorizationNote,
      },
      include: {
        student: { select: { id: true, pseudo: true, firstName: true, lastName: true } },
        items: { include: { offer: true } },
        payments: true,
      },
    });

    // F02.7 : Notification automatique lors d'un changement de statut d'inscription / accès
    await this.notifyStudentAndParents(
      updated.studentId,
      'ENROLLMENT_STATUS_CHANGED',
      `Inscription ${updated.reference} : ${isValidated ? 'Validée' : 'Mise à jour'}`,
      `Le statut d'accès de votre dossier est désormais : ${dto.accessStatus.replace(/_/g, ' ')}.${dto.note ? ` Note : ${dto.note}` : ''}`,
      '/parent/paiements',
    );

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.adminId || null,
        action: 'ACCESS_STATUS_UPDATED',
        targetResource: updated.reference,
        details: {
          accessStatus: dto.accessStatus,
          granted: isAccessGranted(dto.accessStatus),
          note: dto.note || null,
        },
      },
    });

    return {
      ...updated,
      accessGranted: isAccessGranted(updated.accessStatus),
    };
  }

  /**
   * Règle de gestion critique F02.6 + bilan offre active / séances restantes / solde DA
   */
  async checkStudentAccess(studentId: string) {
    const [enrollments, studentProfile, attendedSessionsCount] = await Promise.all([
      this.prisma.enrollment.findMany({
        where: { studentId },
        include: {
          items: {
            include: {
              offer: {
                include: {
                  offerSubjects: { select: { subjectId: true } },
                },
              },
            },
          },
          payments: { orderBy: { installmentNum: 'asc' } },
          documents: { orderBy: { uploadedAt: 'desc' } },
          classGroup: { select: { id: true, name: true, levelCode: true } },
        },
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.profile?.findUnique
        ? this.prisma.profile.findUnique({
            where: { id: studentId },
            select: {
              id: true,
              pseudo: true,
              firstName: true,
              lastName: true,
              levelCode: true,
              canStudentViewFinance: true,
            },
          })
        : Promise.resolve(null),
      this.prisma.attendance?.count
        ? this.prisma.attendance.count({
            where: { studentId, status: { in: ['PRESENT', 'RETARD'] } },
          })
        : Promise.resolve(0),
    ]);

    if (enrollments.length === 0) {
      return {
        studentId,
        accessGranted: false,
        accessStatus: AccessStatus.NON_VALIDE_NON_AUTORISE,
        canStudentViewFinance: studentProfile?.canStudentViewFinance ?? true,
        reason: 'Aucune inscription trouvée. Veuillez sélectionner une formation dans le catalogue.',
        sessionsTotal: 0,
        sessionsAttended: attendedSessionsCount,
        sessionsRemaining: 0,
        totalAmountDa: 0,
        paidDa: 0,
        remainingDa: 0,
        authorizedSubjectIds: [] as string[],
        enrollments: [],
      };
    }

    const active = enrollments.find((e) => isAccessGranted(e.accessStatus)) || enrollments[0];
    const granted = isAccessGranted(active.accessStatus);

    const activeEnrollments = enrollments.filter((e) => isAccessGranted(e.accessStatus));
    const sessionsScope = activeEnrollments.length > 0 ? activeEnrollments : [active];

    const sessionsTotal = sessionsScope.reduce(
      (acc, enr) =>
        acc +
        (enr.items || []).reduce(
          (itemAcc, item) => itemAcc + (item.offer?.sessionsCount || 0) * (item.quantity || 1),
          0,
        ),
      0,
    );
    const sessionsRemaining = Math.max(0, sessionsTotal - attendedSessionsCount);
    const packExhausted = sessionsTotal > 0 && sessionsRemaining === 0;
    let packEndedAt: string | null = null;
    if (packExhausted && this.prisma.attendance?.findFirst) {
      const lastAtt = await this.prisma.attendance
        .findFirst({
          where: { studentId, status: { in: ['PRESENT', 'RETARD'] } },
          orderBy: { markedAt: 'desc' },
          select: { markedAt: true },
        })
        .catch(() => null);
      packEndedAt = lastAtt?.markedAt ? new Date(lastAtt.markedAt).toISOString() : null;
    }

    // Matières réellement autorisées (par unité EnrollmentItem.accessStatus)
    const authorizedSubjectSet = new Set<string>();
    for (const enr of enrollments) {
      for (const item of enr.items || []) {
        const itemGranted = isAccessGranted(item.accessStatus);
        if (itemGranted) {
          for (const os of item.offer?.offerSubjects || []) {
            if (os.subjectId) authorizedSubjectSet.add(os.subjectId);
          }
        }
      }
    }
    const authorizedSubjectIds = Array.from(authorizedSubjectSet);

    const totalAmountDa = enrollments.reduce((acc, e) => acc + (e.totalAmountDa || 0), 0);
    const paidDa = enrollments.reduce(
      (acc, e) =>
        acc +
        (e.payments || [])
          .filter((p) => p.status === PaymentStatus.PAYE)
          .reduce((pa, p) => pa + (p.amountDa || 0), 0),
      0,
    );
    const remainingDa = Math.max(0, totalAmountDa - paidDa);

    const reasonMap: Record<AccessStatus, string> = {
      VALIDE_AUTORISE: 'Accès complet autorisé aux classes, ressources et devoirs.',
      VALIDE_NON_AUTORISE: 'Accès suspendu par l’administration (paiement en attente ou régularisation requise).',
      NON_VALIDE_AUTORISE: 'Accès provisoire autorisé par dérogation administrative.',
      NON_VALIDE_NON_AUTORISE: 'Inscription non validée : veuillez compléter le dossier et effectuer le règlement.',
    };

    return {
      studentId,
      accessGranted: granted,
      accessStatus: active.accessStatus,
      inscriptionStatus: active.inscriptionStatus,
      canStudentViewFinance: studentProfile?.canStudentViewFinance ?? true,
      reason: reasonMap[active.accessStatus],
      sessionsTotal,
      sessionsAttended: attendedSessionsCount,
      sessionsRemaining,
      packExhausted,
      packEndedAt,
      totalAmountDa,
      paidDa,
      remainingDa,
      authorizedSubjectIds,
      enrollments,
    };
  }

  /**
   * Bilan financier agrégé Direction / Caisse (DA, retards paginés, mensuel, modes) avec cache Redis
   */
  async getFinancesSummary(params: { overduePage?: number; overdueLimit?: number } = {}) {
    const { page, limit, skip } = normalizePagination(params.overduePage, params.overdueLimit || 10, 50);
    const cacheKey = `finances:summary:p${page}:l${limit}`;

    const loadFn = async () => {
      const now = new Date();
      const overdueWhere = {
        OR: [
          { status: PaymentStatus.EN_RETARD },
          { status: PaymentStatus.EN_ATTENTE, dueDate: { lt: now } },
        ],
      };

      const [allSchedules, enrollmentsCount, overdueTotal, overdueItems, recentReceipts] =
        await Promise.all([
          this.prisma.paymentSchedule.findMany({
            select: {
              amountDa: true,
              status: true,
              method: true,
              paidAt: true,
              dueDate: true,
            },
          }),
          this.prisma.enrollment.count(),
          this.prisma.paymentSchedule.count({ where: overdueWhere }),
          this.prisma.paymentSchedule.findMany({
            where: overdueWhere,
            skip,
            take: limit,
            include: {
              enrollment: {
                include: {
                  student: {
                    select: { id: true, pseudo: true, firstName: true, lastName: true, phone: true, levelCode: true },
                  },
                  parent: {
                    select: { id: true, pseudo: true, firstName: true, lastName: true, phone: true },
                  },
                },
              },
            },
            orderBy: { dueDate: 'asc' },
          }),
          this.prisma.paymentSchedule.findMany({
            where: { status: PaymentStatus.PAYE },
            take: 10,
            include: {
              enrollment: {
                select: {
                  id: true,
                  reference: true,
                  student: { select: { firstName: true, lastName: true, pseudo: true } },
                },
              },
            },
            orderBy: { paidAt: 'desc' },
          }),
        ]);

      let totalExpectedDa = 0;
      let totalCollectedDa = 0;
      let totalPendingDa = 0;
      let totalOverdueDa = 0;

      const byMethod: Record<string, number> = {
        ESPECES_GUICHET: 0,
        CARTE: 0,
        VIREMENT: 0,
        CHEQUE: 0,
      };

      const monthlyMap = new Map<string, { monthKey: string; label: string; collectedDa: number; expectedDa: number }>();

      for (const s of allSchedules) {
        if (s.status === PaymentStatus.ANNULE) continue;
        totalExpectedDa += s.amountDa;

        const refDate = s.paidAt ? new Date(s.paidAt) : new Date(s.dueDate);
        const monthKey = `${refDate.getFullYear()}-${String(refDate.getMonth() + 1).padStart(2, '0')}`;
        const label = refDate.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
        const curMonth = monthlyMap.get(monthKey) || { monthKey, label, collectedDa: 0, expectedDa: 0 };
        curMonth.expectedDa += s.amountDa;

        if (s.status === PaymentStatus.PAYE) {
          totalCollectedDa += s.amountDa;
          curMonth.collectedDa += s.amountDa;
          const mKey = s.method || 'ESPECES_GUICHET';
          byMethod[mKey] = (byMethod[mKey] || 0) + s.amountDa;
        } else if (s.status === PaymentStatus.EN_RETARD || new Date(s.dueDate) < now) {
          totalOverdueDa += s.amountDa;
        } else {
          totalPendingDa += s.amountDa;
        }
        monthlyMap.set(monthKey, curMonth);
      }

      const monthlyRevenue = Array.from(monthlyMap.values()).sort((a, b) =>
        a.monthKey.localeCompare(b.monthKey),
      );

      const collectionRate =
        totalExpectedDa > 0 ? Math.round((totalCollectedDa / totalExpectedDa) * 100) : 0;

      return {
        enrollmentsCount,
        totalExpectedDa,
        totalCollectedDa,
        totalPendingDa,
        totalOverdueDa,
        collectionRate,
        byMethod,
        monthlyRevenue,
        overduePayments: buildPaginatedResult(overdueItems, overdueTotal, page, limit),
        recentReceipts,
      };
    };

    return this.cache ? this.cache.getOrSet(cacheKey, 60, loadFn) : loadFn();
  }

  /**
   * Données complètes d'une facture / reçu officiel PDF en Dinars Algériens (DA)
   */
  async getReceiptDetails(enrollmentId: string) {
    const enrollment = await this.prisma.enrollment.findUnique({
      where: { id: enrollmentId },
      include: {
        student: {
          select: {
            id: true,
            pseudo: true,
            firstName: true,
            lastName: true,
            levelCode: true,
            schoolOrigin: true,
            phone: true,
            email: true,
            address: true,
          },
        },
        parent: {
          select: { id: true, pseudo: true, firstName: true, lastName: true, phone: true, email: true },
        },
        classGroup: { select: { id: true, name: true, academicYear: true } },
        items: { include: { offer: true } },
        payments: { orderBy: { installmentNum: 'asc' } },
      },
    });

    if (!enrollment) {
      throw new RpcException({ statusCode: 404, message: 'Dossier de facturation introuvable.' });
    }

    const paidDa = enrollment.payments
      .filter((p) => p.status === PaymentStatus.PAYE)
      .reduce((acc, p) => acc + p.amountDa, 0);
    const discountAmountDa = enrollment.discountAmountDa || 0;
    const netTotalDa = Math.max(0, enrollment.totalAmountDa - discountAmountDa);
    const remainingDa = Math.max(0, netTotalDa - paidDa);

    return {
      school: {
        name: 'École SoutienPlus — Centre Pédagogique & Numérique',
        address: 'Boulevard de la Macta, Sidi Bel Abbès (22000), Algérie',
        phone: '+213 (0) 48 75 10 20',
        currency: 'DA',
      },
      issuedAt: new Date().toISOString(),
      enrollment,
      discountAmountDa,
      discountReason: enrollment.discountReason || null,
      netTotalDa,
      paidDa,
      remainingDa,
    };
  }
}

