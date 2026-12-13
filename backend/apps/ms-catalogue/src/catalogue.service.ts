import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { PrismaService } from '@app/common';
import { DurationType, OfferKind, OfferStatus, TrainingType, UnitFormat } from '@prisma/client';
import Redis from 'ioredis';

@Injectable()
export class CatalogueService {
  private redis: Redis | null = null;

  constructor(private readonly prisma: PrismaService) {
    try {
      this.redis = new Redis({
        host: process.env.REDIS_HOST || 'localhost',
        port: Number(process.env.REDIS_PORT || 6379),
        lazyConnect: true,
        retryStrategy: () => null,
      });
      this.redis.on('error', () => { });
    } catch {
      this.redis = null;
    }
  }

  async listLevels() {
    return this.prisma.level.findMany({
      orderBy: { orderIndex: 'asc' },
    });
  }

  async listSubjects(levelCode?: string) {
    return this.prisma.subject.findMany({
      where: levelCode ? { levelCode } : undefined,
      include: { level: true },
      orderBy: { name: 'asc' },
    });
  }

  async listOffers(filters: {
    levelCode?: string;
    trainingType?: TrainingType;
    offerKind?: OfferKind;
    includeArchived?: boolean;
  }) {
    const where: any = {};
    if (!filters.includeArchived) {
      where.status = OfferStatus.ACTIF;
    }
    if (filters.levelCode) where.levelCode = filters.levelCode;
    if (filters.trainingType) where.trainingType = filters.trainingType;
    if (filters.offerKind) where.offerKind = filters.offerKind;

    return this.prisma.offer.findMany({
      where,
      include: {
        level: true,
        offerSubjects: {
          include: {
            subject: {
              include: {
                teacherSubjects: {
                  include: {
                    teacher: {
                      select: { id: true, firstName: true, lastName: true },
                    },
                  },
                },
              },
            },
          },
        },
      },
      orderBy: [{ recommended: 'desc' }, { priceDa: 'asc' }],
    });
  }

  async getOffer(id: string) {
    return this.prisma.offer.findUnique({
      where: { id },
      include: {
        level: true,
        offerSubjects: { include: { subject: true } },
      },
    });
  }

  async createOffer(dto: any) {
    const { subjectIds = [], ...offerFields } = dto;
    const code = (offerFields.code || `OFF-${Date.now().toString().slice(-5)}`).trim().toUpperCase();

    const exists = await this.prisma.offer.findUnique({ where: { code } });
    if (exists) {
      throw new RpcException({ statusCode: 409, message: `Le code offre « ${code} » existe déjà.` });
    }

    const created = await this.prisma.offer.create({
      data: {
        code,
        title: (offerFields.title || '').trim(),
        titleAr: offerFields.titleAr || null,
        description: (offerFields.description || '').trim(),
        trainingType: offerFields.trainingType || TrainingType.SOUTIEN,
        offerKind: offerFields.offerKind || OfferKind.UNITE,
        unitFormat: offerFields.unitFormat || UnitFormat.COURS_TD,
        durationType: offerFields.durationType || DurationType.MENSUEL,
        levelCode: offerFields.levelCode,
        priceDa: Number(offerFields.priceDa) || 0,
        originalPriceDa: offerFields.originalPriceDa ? Number(offerFields.originalPriceDa) : null,
        sessionsCount: Number(offerFields.sessionsCount) || 4,
        hoursPerWeek: Number(offerFields.hoursPerWeek) || 2,
        scheduleSummary: offerFields.scheduleSummary || null,
        objectives: Array.isArray(offerFields.objectives) ? offerFields.objectives : [],
        recommended: Boolean(offerFields.recommended),
        status: offerFields.status || OfferStatus.ACTIF,
        offerSubjects: {
          create: (subjectIds || []).map((subjectId: string) => ({ subjectId })),
        },
      },
      include: {
        level: true,
        offerSubjects: { include: { subject: true } },
      },
    });
    if (this.redis) {
      this.redis.del('catalogue:offers').catch(() => {});
    }
    return created;
  }

  async updateOffer(dto: any) {
    const { id, subjectIds, ...fields } = dto;
    const existing = await this.prisma.offer.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Offre introuvable' });
    }

    if (subjectIds !== undefined) {
      await this.prisma.offerSubject.deleteMany({ where: { offerId: id } });
    }

    const updated = await this.prisma.offer.update({
      where: { id },
      data: {
        title: fields.title !== undefined ? String(fields.title).trim() : existing.title,
        titleAr: fields.titleAr !== undefined ? fields.titleAr : existing.titleAr,
        description:
          fields.description !== undefined ? String(fields.description).trim() : existing.description,
        trainingType: fields.trainingType || existing.trainingType,
        offerKind: fields.offerKind || existing.offerKind,
        unitFormat: fields.unitFormat || existing.unitFormat,
        durationType: fields.durationType || existing.durationType,
        levelCode: fields.levelCode || existing.levelCode,
        priceDa: fields.priceDa !== undefined ? Number(fields.priceDa) : existing.priceDa,
        originalPriceDa:
          fields.originalPriceDa !== undefined
            ? fields.originalPriceDa
              ? Number(fields.originalPriceDa)
              : null
            : existing.originalPriceDa,
        sessionsCount:
          fields.sessionsCount !== undefined ? Number(fields.sessionsCount) : existing.sessionsCount,
        hoursPerWeek:
          fields.hoursPerWeek !== undefined ? Number(fields.hoursPerWeek) : existing.hoursPerWeek,
        scheduleSummary:
          fields.scheduleSummary !== undefined ? fields.scheduleSummary : existing.scheduleSummary,
        objectives: Array.isArray(fields.objectives) ? fields.objectives : existing.objectives,
        recommended:
          fields.recommended !== undefined ? Boolean(fields.recommended) : existing.recommended,
        status: fields.status || existing.status,
        ...(subjectIds !== undefined
          ? {
              offerSubjects: {
                create: (subjectIds || []).map((subjectId: string) => ({ subjectId })),
              },
            }
          : {}),
      },
      include: {
        level: true,
        offerSubjects: { include: { subject: true } },
      },
    });

    if (this.redis) {
      this.redis.del('catalogue:offers').catch(() => {});
    }
    return updated;
  }

  async deleteOffer(id: string) {
    const existing = await this.prisma.offer.findUnique({
      where: { id },
      include: { _count: { select: { enrollmentItems: true } } },
    });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Offre introuvable' });
    }

    if (existing._count.enrollmentItems > 0) {
      await this.prisma.offer.update({
        where: { id },
        data: { status: OfferStatus.ARCHIVE },
      });
      return { deleted: false, archived: true, id };
    }

    await this.prisma.offer.delete({ where: { id } });
    if (this.redis) {
      this.redis.del('catalogue:offers').catch(() => {});
    }
    return { deleted: true, archived: false, id };
  }
}

