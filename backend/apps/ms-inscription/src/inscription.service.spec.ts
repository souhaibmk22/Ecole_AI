import { AccessStatus, InscriptionStatus, PaymentMode } from '@prisma/client';
import { InscriptionService } from './inscription.service';

describe('InscriptionService (Sprint 1 — Flux Pédagogique/Admin & 4 Statuts)', () => {
  let service: InscriptionService;
  let prismaMock: any;

  beforeEach(() => {
    prismaMock = {
      offer: {
        findMany: jest.fn(),
      },
      enrollment: {
        count: jest.fn(),
        create: jest.fn(),
        findUnique: jest.fn(),
        findMany: jest.fn(),
        update: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
    };
    service = new InscriptionService(prismaMock);
  });

  it('crée une inscription pédagogique en DA bloquée par défaut (NON_VALIDE_NON_AUTORISE)', async () => {
    prismaMock.offer.findMany.mockResolvedValue([
      { id: 'off-1', priceDa: 3500 },
      { id: 'off-2', priceDa: 9500 },
    ]);
    prismaMock.enrollment.count.mockResolvedValue(4);
    prismaMock.enrollment.create.mockImplementation(({ data }: any) => Promise.resolve({ id: 'enr-1', ...data }));

    const result = await service.createEnrollment({
      studentId: 'stu-1',
      offerIds: ['off-1', 'off-2'],
      paymentMode: PaymentMode.ECHEANCIER_2,
    });

    expect(result.reference).toBe('INS-2026-0005');
    expect(result.totalAmountDa).toBe(13000);
    expect(result.accessStatus).toBe(AccessStatus.NON_VALIDE_NON_AUTORISE);
    expect(result.inscriptionStatus).toBe(InscriptionStatus.EN_ATTENTE_PAIEMENT);
  });

  it('refuse l’accès élève tant que le statut est NON_VALIDE_NON_AUTORISE ou VALIDE_NON_AUTORISE', async () => {
    prismaMock.enrollment.findMany.mockResolvedValue([
      {
        id: 'enr-2',
        accessStatus: AccessStatus.VALIDE_NON_AUTORISE,
        inscriptionStatus: InscriptionStatus.VALIDEE,
        items: [],
        payments: [],
      },
    ]);

    const res = await service.checkStudentAccess('stu-2');
    expect(res.accessGranted).toBe(false);
    expect(res.accessStatus).toBe(AccessStatus.VALIDE_NON_AUTORISE);
  });

  it('accorde l’accès quand l’administratif valide VALIDE_AUTORISE et trace dans AuditLog', async () => {
    prismaMock.enrollment.findUnique.mockResolvedValue({
      id: 'enr-3',
      reference: 'INS-2026-0003',
      validatedById: null,
      validatedAt: null,
      authorizationNote: null,
    });
    prismaMock.enrollment.update.mockResolvedValue({
      id: 'enr-3',
      reference: 'INS-2026-0003',
      accessStatus: AccessStatus.VALIDE_AUTORISE,
      inscriptionStatus: InscriptionStatus.VALIDEE,
    });

    const res = await service.updateAccessStatus({
      enrollmentId: 'enr-3',
      accessStatus: AccessStatus.VALIDE_AUTORISE,
      adminId: 'adm-1',
      note: 'Paiement reçu au guichet SBA',
    });

    expect(res.accessGranted).toBe(true);
    expect(prismaMock.auditLog.create).toHaveBeenCalled();
  });
});
