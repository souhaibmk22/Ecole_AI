import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import {
  PrismaService,
  calculateCartTotalDa,
  generatePaymentInstallments,
  isAccessGranted,
} from '@app/common';
import {
  AccessStatus,
  InscriptionStatus,
  PaymentMethod,
  PaymentMode,
  PaymentStatus,
} from '@prisma/client';

@Injectable()
export class InscriptionService {
  constructor(private readonly prisma: PrismaService) { }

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

    return enrollment;
  }

  async listEnrollments(filters: { studentId?: string; status?: string }) {
    return this.prisma.enrollment.findMany({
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
   * Règle de gestion critique F02.6 : sans validation/autorisation -> accès REFUSÉ
   */
  async checkStudentAccess(studentId: string) {
    const enrollments = await this.prisma.enrollment.findMany({
      where: { studentId },
      include: {
        items: { include: { offer: true } },
        payments: { orderBy: { installmentNum: 'asc' } },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (enrollments.length === 0) {
      return {
        studentId,
        accessGranted: false,
        accessStatus: AccessStatus.NON_VALIDE_NON_AUTORISE,
        reason: 'Aucune inscription trouvée. Veuillez sélectionner une formation dans le catalogue.',
        enrollments: [],
      };
    }

    const active = enrollments.find((e) => isAccessGranted(e.accessStatus)) || enrollments[0];
    const granted = isAccessGranted(active.accessStatus);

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
      reason: reasonMap[active.accessStatus],
      enrollments,
    };
  }
}

