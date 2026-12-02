import { Injectable } from '@nestjs/common';
import { PrismaService } from '@app/common';
import { OfferKind, OfferStatus, TrainingType } from '@prisma/client';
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
      this.redis.on('error', () => {});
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
    const created = await this.prisma.offer.create({
      data: {
        ...offerFields,
        offerSubjects: {
          create: subjectIds.map((subjectId: string) => ({ subjectId })),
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
}

