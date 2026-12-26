import { AccessStatus, InscriptionStatus, PaymentMode, PaymentStatus } from '@prisma/client';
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
      paymentSchedule: {
        findMany: jest.fn(),
        count: jest.fn(),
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

  it('calcule le bilan financier agrégé en DA (recettes, retards paginés, taux recouvrement)', async () => {
    const pastDue = new Date(Date.now() - 5 * 86400000);
    const futureDue = new Date(Date.now() + 15 * 86400000);

    prismaMock.paymentSchedule.findMany
      .mockResolvedValueOnce([
        { amountDa: 10000, status: PaymentStatus.PAYE, method: 'ESPECES_GUICHET', paidAt: new Date(), dueDate: pastDue },
        { amountDa: 5000, status: PaymentStatus.EN_RETARD, method: null, paidAt: null, dueDate: pastDue },
        { amountDa: 5000, status: PaymentStatus.EN_ATTENTE, method: null, paidAt: null, dueDate: futureDue },
      ])
      .mockResolvedValueOnce([{ id: 'sched-late', amountDa: 5000, dueDate: pastDue }])
      .mockResolvedValueOnce([{ id: 'sched-paid', amountDa: 10000, receiptNumber: 'REC-001' }]);
    prismaMock.enrollment.count.mockResolvedValue(2);
    prismaMock.paymentSchedule.count.mockResolvedValue(1);

    const summary = await service.getFinancesSummary({ overduePage: 1, overdueLimit: 8 });
    expect(summary.totalExpectedDa).toBe(20000);
    expect(summary.totalCollectedDa).toBe(10000);
    expect(summary.totalOverdueDa).toBe(5000);
    expect(summary.totalPendingDa).toBe(5000);
    expect(summary.collectionRate).toBe(50);
    expect(summary.overduePayments.total).toBe(1);
  });

  it('génère les détails de facture / reçu officiel en Dinars (DA)', async () => {
    prismaMock.enrollment.findUnique.mockResolvedValue({
      id: 'enr-10',
      reference: 'INS-2026-0010',
      totalAmountDa: 9500,
      payments: [
        { installmentNum: 1, amountDa: 5000, status: PaymentStatus.PAYE },
        { installmentNum: 2, amountDa: 4500, status: PaymentStatus.EN_ATTENTE },
      ],
      items: [],
    });

    const receipt = await service.getReceiptDetails('enr-10');
    expect(receipt.school.currency).toBe('DA');
    expect(receipt.paidDa).toBe(5000);
    expect(receipt.remainingDa).toBe(4500);
  });

  it('calcule les séances restantes et le solde DA dans checkStudentAccess', async () => {
    prismaMock.enrollment.findMany.mockResolvedValue([
      {
        id: 'enr-20',
        accessStatus: AccessStatus.VALIDE_AUTORISE,
        inscriptionStatus: InscriptionStatus.VALIDEE,
        totalAmountDa: 9500,
        items: [{ quantity: 1, offer: { sessionsCount: 8, title: 'Pack BAC' } }],
        payments: [
          { installmentNum: 1, amountDa: 4750, status: PaymentStatus.PAYE },
          { installmentNum: 2, amountDa: 4750, status: PaymentStatus.EN_ATTENTE },
        ],
      },
    ]);
    prismaMock.profile = { findUnique: jest.fn().mockResolvedValue({ canStudentViewFinance: true }) };
    prismaMock.attendance = { count: jest.fn().mockResolvedValue(3) };

    const res = await service.checkStudentAccess('stu-20');
    expect(res.sessionsTotal).toBe(8);
    expect(res.sessionsAttended).toBe(3);
    expect(res.sessionsRemaining).toBe(5);
    expect(res.paidDa).toBe(4750);
    expect(res.remainingDa).toBe(4750);
  });
});
