import { AuthService } from './auth.service';
import { RpcException } from '@nestjs/microservices';
import { UserRole } from '@prisma/client';

describe('AuthService — Familles (Parent <-> Élève)', () => {
  let service: AuthService;
  let mockPrisma: any;
  let mockJwt: any;

  beforeEach(() => {
    mockPrisma = {
      profile: {
        findUnique: jest.fn(),
        findFirst: jest.fn(),
        create: jest.fn(),
        update: jest.fn(),
      },
      parentStudent: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        upsert: jest.fn(),
        delete: jest.fn(),
      },
      auditLog: {
        create: jest.fn(),
      },
    };
    mockJwt = { sign: jest.fn(() => 'fake-token') };
    service = new AuthService(mockPrisma, mockJwt);
  });

  it('rattache un élève à un parent et journalise l’action', async () => {
    mockPrisma.profile.findUnique
      .mockResolvedValueOnce({ id: 'par-1', role: UserRole.PARENT })
      .mockResolvedValueOnce({ id: 'stu-1', role: UserRole.ETUDIANT });
    mockPrisma.parentStudent.upsert.mockResolvedValueOnce({
      id: 'lnk-1',
      parentId: 'par-1',
      studentId: 'stu-1',
      relationshipType: 'père',
    });

    const res = await service.linkParentStudent({
      parentId: 'par-1',
      studentId: 'stu-1',
      relationshipType: 'père',
      actorId: 'vie-1',
    });

    expect(res.id).toBe('lnk-1');
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'PARENT_STUDENT_LINKED' }),
      }),
    );
  });

  it('rejette le rattachement si le compte cible n’est pas un PARENT', async () => {
    mockPrisma.profile.findUnique
      .mockResolvedValueOnce({ id: 'stu-0', role: UserRole.ETUDIANT })
      .mockResolvedValueOnce({ id: 'stu-1', role: UserRole.ETUDIANT });

    await expect(
      service.linkParentStudent({ parentId: 'stu-0', studentId: 'stu-1' }),
    ).rejects.toThrow(RpcException);
  });

  it('dissocie un lien familial et bascule la visibilité financière élève', async () => {
    mockPrisma.parentStudent.findUnique.mockResolvedValueOnce({
      id: 'lnk-1',
      parentId: 'par-1',
      studentId: 'stu-1',
    });
    mockPrisma.profile.update.mockResolvedValueOnce({
      id: 'stu-1',
      pseudo: 'zerrouki.yanis1',
      canStudentViewFinance: true,
    });

    const delRes = await service.unlinkParentStudent('lnk-1', 'adm-1');
    expect(delRes.deleted).toBe(true);

    const finRes = await service.toggleStudentFinanceAccess({
      studentId: 'stu-1',
      canStudentViewFinance: true,
      actorId: 'adm-1',
    });
    expect(finRes.canStudentViewFinance).toBe(true);
  });

  it('crée un compte en attente d’activation lors de l’auto-inscription et bloque le login tant qu’il est inactif', async () => {
    mockPrisma.profile.findUnique.mockResolvedValue(null);
    mockPrisma.profile.create.mockResolvedValueOnce({
      id: 'new-stu-1',
      pseudo: 'benali.karim1',
      role: UserRole.ETUDIANT,
      firstName: 'Karim',
      lastName: 'Benali',
      isActive: false,
    });

    const reg = await service.register({
      firstName: 'Karim',
      lastName: 'Benali',
      password: 'Password123',
      isSelfRegister: true,
    });

    expect(reg.pendingActivation).toBe(true);
    expect(reg.accessToken).toBeNull();
    expect(reg.user.isActive).toBe(false);

    const bcrypt = require('bcryptjs');
    const hash = await bcrypt.hash('Password123', 4);
    mockPrisma.profile.findFirst.mockResolvedValueOnce({
      id: 'new-stu-1',
      pseudo: 'benali.karim1',
      passwordHash: hash,
      isActive: false,
    });

    await expect(service.login('benali.karim1', 'Password123')).rejects.toThrow(RpcException);
  });

  it('active un compte en attente et journalise ACCOUNT_ACTIVATED', async () => {
    mockPrisma.profile.findUnique.mockResolvedValueOnce({
      id: 'new-stu-1',
      pseudo: 'benali.karim1',
      isActive: false,
    });
    mockPrisma.profile.update.mockResolvedValueOnce({
      id: 'new-stu-1',
      pseudo: 'benali.karim1',
      firstName: 'Karim',
      lastName: 'Benali',
      role: UserRole.ETUDIANT,
      isActive: true,
    });

    const res = await service.setUserActive({ userId: 'new-stu-1', isActive: true, actorId: 'dir-1' });
    expect(res.isActive).toBe(true);
    expect(mockPrisma.auditLog.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ action: 'ACCOUNT_ACTIVATED' }),
      }),
    );
  });
});
