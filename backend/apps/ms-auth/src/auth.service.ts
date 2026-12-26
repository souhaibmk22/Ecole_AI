import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import { PrismaService, buildBasePseudo, isAccessGranted } from '@app/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async generateUniquePseudo(firstName: string, lastName: string): Promise<string> {
    const base = buildBasePseudo(firstName, lastName);
    let suffix = 1;
    while (true) {
      const candidate = `${base}${suffix}`;
      const exists = await this.prisma.profile.findUnique({ where: { pseudo: candidate } });
      if (!exists) return candidate;
      suffix++;
    }
  }

  async register(dto: {
    firstName: string;
    lastName: string;
    password: string;
    email?: string;
    phone?: string;
    role?: UserRole;
    levelCode?: string;
    schoolOrigin?: string;
    emergencyContact?: string;
    address?: string;
    dateOfBirth?: string;
    isSelfRegister?: boolean;
    actorId?: string;
    parentId?: string;
  }) {
    if (!dto.firstName?.trim() || !dto.lastName?.trim() || !dto.password) {
      throw new RpcException({ statusCode: 400, message: 'Nom, prénom et mot de passe obligatoires.' });
    }
    if (dto.password.length < 6) {
      throw new RpcException({ statusCode: 400, message: 'Le mot de passe doit contenir au moins 6 caractères.' });
    }

    const cleanEmail = dto.email?.trim() || null;
    if (cleanEmail) {
      const existingEmail = await this.prisma.profile.findUnique({ where: { email: cleanEmail } });
      if (existingEmail) {
        throw new RpcException({ statusCode: 409, message: 'Cette adresse email est déjà utilisée' });
      }
    }

    const targetRole = dto.role || UserRole.ETUDIANT;
    if (dto.isSelfRegister && targetRole !== UserRole.ETUDIANT && targetRole !== UserRole.PARENT) {
      throw new RpcException({
        statusCode: 403,
        message: 'L’auto-inscription est réservée aux comptes Élèves et Parents.',
      });
    }

    const pseudo = await this.generateUniquePseudo(dto.firstName, dto.lastName);
    const passwordHash = await bcrypt.hash(dto.password, 10);
    const isActive = dto.isSelfRegister ? false : true;

    const user = await this.prisma.profile.create({
      data: {
        pseudo,
        email: cleanEmail,
        phone: dto.phone?.trim() || null,
        passwordHash,
        role: targetRole,
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        levelCode: dto.levelCode || null,
        schoolOrigin: dto.schoolOrigin?.trim() || null,
        emergencyContact: dto.emergencyContact?.trim() || null,
        address: dto.address?.trim() || null,
        dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
        isActive,
      },
      select: {
        id: true,
        pseudo: true,
        email: true,
        phone: true,
        role: true,
        firstName: true,
        lastName: true,
        levelCode: true,
        schoolOrigin: true,
        address: true,
        emergencyContact: true,
        canStudentViewFinance: true,
        isActive: true,
      },
    });

    if (dto.parentId && targetRole === UserRole.ETUDIANT) {
      await this.prisma.parentStudent.upsert({
        where: { parentId_studentId: { parentId: dto.parentId, studentId: user.id } },
        update: {},
        create: { parentId: dto.parentId, studentId: user.id, relationshipType: 'parent' },
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || user.id,
        action: dto.isSelfRegister ? 'ACCOUNT_SELF_REGISTERED' : 'ACCOUNT_CREATED_MANUAL',
        targetResource: user.id,
        details: { pseudo: user.pseudo, role: user.role, isActive: user.isActive },
      },
    });

    if (dto.isSelfRegister) {
      return {
        user,
        pendingActivation: true,
        accessToken: null,
        message: `Compte @${user.pseudo} créé ! En attente d'activation par l'administration.`,
      };
    }

    const token = this.jwtService.sign({
      sub: user.id,
      pseudo: user.pseudo,
      role: user.role,
    });

    return { user, pendingActivation: false, accessToken: token };
  }

  async login(identifier: string, password: string) {
    const cleanId = (identifier || '').trim();
    const user = await this.prisma.profile.findFirst({
      where: {
        OR: [{ pseudo: cleanId }, { email: cleanId }],
      },
    });

    if (!user) {
      throw new RpcException({ statusCode: 401, message: 'Identifiant (pseudo/email) ou mot de passe incorrect' });
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new RpcException({ statusCode: 401, message: 'Identifiant (pseudo/email) ou mot de passe incorrect' });
    }

    if (!user.isActive) {
      throw new RpcException({
        statusCode: 403,
        message: `Votre compte (@${user.pseudo}) est en attente d’activation par l’administration ou a été suspendu.`,
      });
    }

    const token = this.jwtService.sign({
      sub: user.id,
      pseudo: user.pseudo,
      role: user.role,
    });

    return {
      user: {
        id: user.id,
        pseudo: user.pseudo,
        email: user.email,
        phone: user.phone,
        role: user.role,
        firstName: user.firstName,
        lastName: user.lastName,
        levelCode: user.levelCode,
        schoolOrigin: user.schoolOrigin,
        canStudentViewFinance: user.canStudentViewFinance,
        isActive: user.isActive,
      },
      accessToken: token,
    };
  }

  async getProfile(userId: string) {
    return this.prisma.profile.findUnique({
      where: { id: userId },
      select: {
        id: true,
        pseudo: true,
        email: true,
        phone: true,
        role: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        schoolOrigin: true,
        levelCode: true,
        address: true,
        emergencyContact: true,
        canStudentViewFinance: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async updateProfile(dto: {
    userId: string;
    actorRole?: UserRole;
    firstName?: string;
    lastName?: string;
    email?: string;
    phone?: string;
    address?: string;
    schoolOrigin?: string;
    emergencyContact?: string;
    levelCode?: string;
  }) {
    const existing = await this.prisma.profile.findUnique({ where: { id: dto.userId } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Profil introuvable' });
    }

    const cleanEmail = dto.email !== undefined ? (dto.email.trim() || null) : existing.email;
    if (cleanEmail && cleanEmail !== existing.email) {
      const taken = await this.prisma.profile.findUnique({ where: { email: cleanEmail } });
      if (taken && taken.id !== dto.userId) {
        throw new RpcException({ statusCode: 409, message: 'Cette adresse email est déjà utilisée.' });
      }
    }

    const isAdminActor =
      dto.actorRole === UserRole.ADMIN ||
      dto.actorRole === UserRole.DIRECTION ||
      dto.actorRole === UserRole.SUPER_ADMIN;

    // Règle métier (CR 09/11) : nom & prénom d'un élève restent en lecture seule sauf action Admin/Direction
    const canEditIdentity = isAdminActor || existing.role !== UserRole.ETUDIANT;

    const updated = await this.prisma.profile.update({
      where: { id: dto.userId },
      data: {
        firstName: canEditIdentity && dto.firstName?.trim() ? dto.firstName.trim() : existing.firstName,
        lastName: canEditIdentity && dto.lastName?.trim() ? dto.lastName.trim() : existing.lastName,
        email: cleanEmail,
        phone: dto.phone !== undefined ? (dto.phone.trim() || null) : existing.phone,
        address: dto.address !== undefined ? (dto.address.trim() || null) : existing.address,
        schoolOrigin:
          dto.schoolOrigin !== undefined ? (dto.schoolOrigin.trim() || null) : existing.schoolOrigin,
        emergencyContact:
          dto.emergencyContact !== undefined
            ? dto.emergencyContact.trim() || null
            : existing.emergencyContact,
        levelCode:
          canEditIdentity && dto.levelCode !== undefined ? dto.levelCode || null : existing.levelCode,
      },
      select: {
        id: true,
        pseudo: true,
        email: true,
        phone: true,
        role: true,
        firstName: true,
        lastName: true,
        dateOfBirth: true,
        schoolOrigin: true,
        levelCode: true,
        address: true,
        emergencyContact: true,
        canStudentViewFinance: true,
        isActive: true,
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.userId,
        action: 'PROFILE_UPDATED',
        targetResource: dto.userId,
        details: { pseudo: updated.pseudo, role: updated.role },
      },
    });

    return updated;
  }

  async changePassword(dto: { userId: string; currentPassword: string; newPassword: string }) {
    if (!dto.newPassword || dto.newPassword.length < 6) {
      throw new RpcException({
        statusCode: 400,
        message: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
      });
    }

    const user = await this.prisma.profile.findUnique({ where: { id: dto.userId } });
    if (!user) {
      throw new RpcException({ statusCode: 404, message: 'Utilisateur introuvable.' });
    }

    const valid = await bcrypt.compare(dto.currentPassword || '', user.passwordHash);
    if (!valid) {
      throw new RpcException({ statusCode: 401, message: 'Le mot de passe actuel est incorrect.' });
    }

    const newHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.profile.update({
      where: { id: dto.userId },
      data: { passwordHash: newHash },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.userId,
        action: 'PASSWORD_CHANGED',
        targetResource: dto.userId,
        details: { pseudo: user.pseudo },
      },
    });

    return { updated: true };
  }

  async listUsers(role?: string) {
    return this.prisma.profile.findMany({
      where: role ? { role: role as UserRole } : undefined,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        pseudo: true,
        email: true,
        phone: true,
        role: true,
        firstName: true,
        lastName: true,
        levelCode: true,
        schoolOrigin: true,
        address: true,
        emergencyContact: true,
        dateOfBirth: true,
        canStudentViewFinance: true,
        isActive: true,
        createdAt: true,
      },
    });
  }

  async getParentChildren(parentId: string) {
    const relations = await this.prisma.parentStudent.findMany({
      where: { parentId },
      include: {
        student: {
          select: {
            id: true,
            pseudo: true,
            firstName: true,
            lastName: true,
            levelCode: true,
            schoolOrigin: true,
            studentEnrollments: {
              include: {
                classGroup: true,
                items: { include: { offer: true } },
                payments: { orderBy: { installmentNum: 'asc' } },
              },
              orderBy: { createdAt: 'desc' },
            },
            attendances: {
              include: {
                session: {
                  include: {
                    subject: true,
                    room: true,
                    classGroup: true,
                    teacher: { select: { id: true, firstName: true, lastName: true } },
                  },
                },
              },
              orderBy: { markedAt: 'desc' },
            },
          },
        },
      },
    });

    return relations.map((rel) => {
      const enrollments = rel.student.studentEnrollments || [];
      const activeEnrollment = enrollments.find((e) => isAccessGranted(e.accessStatus)) || enrollments[0];
      return {
        relationshipType: rel.relationshipType,
        student: {
          id: rel.student.id,
          pseudo: rel.student.pseudo,
          firstName: rel.student.firstName,
          lastName: rel.student.lastName,
          levelCode: rel.student.levelCode,
          schoolOrigin: rel.student.schoolOrigin,
        },
        accessGranted: activeEnrollment ? isAccessGranted(activeEnrollment.accessStatus) : false,
        accessStatus: activeEnrollment?.accessStatus || 'NON_VALIDE_NON_AUTORISE',
        classGroup: activeEnrollment?.classGroup || null,
        enrollments,
        attendances: rel.student.attendances,
      };
    });
  }

  async listParentLinks() {
    return this.prisma.parentStudent.findMany({
      include: {
        parent: {
          select: {
            id: true,
            pseudo: true,
            firstName: true,
            lastName: true,
            phone: true,
            email: true,
          },
        },
        student: {
          select: {
            id: true,
            pseudo: true,
            firstName: true,
            lastName: true,
            levelCode: true,
            schoolOrigin: true,
            canStudentViewFinance: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async linkParentStudent(dto: {
    parentId: string;
    studentId: string;
    relationshipType?: string;
    actorId?: string;
  }) {
    const [parent, student] = await Promise.all([
      this.prisma.profile.findUnique({ where: { id: dto.parentId } }),
      this.prisma.profile.findUnique({ where: { id: dto.studentId } }),
    ]);

    if (!parent || parent.role !== UserRole.PARENT) {
      throw new RpcException({ statusCode: 400, message: 'Compte parent invalide ou introuvable.' });
    }
    if (!student || student.role !== UserRole.ETUDIANT) {
      throw new RpcException({ statusCode: 400, message: 'Compte élève invalide ou introuvable.' });
    }

    const link = await this.prisma.parentStudent.upsert({
      where: { parentId_studentId: { parentId: dto.parentId, studentId: dto.studentId } },
      update: { relationshipType: dto.relationshipType || 'parent' },
      create: {
        parentId: dto.parentId,
        studentId: dto.studentId,
        relationshipType: dto.relationshipType || 'parent',
      },
      include: {
        parent: { select: { id: true, pseudo: true, firstName: true, lastName: true, phone: true, email: true } },
        student: { select: { id: true, pseudo: true, firstName: true, lastName: true, levelCode: true, schoolOrigin: true, canStudentViewFinance: true } },
      },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'PARENT_STUDENT_LINKED',
        targetResource: link.id,
        details: {
          parentId: dto.parentId,
          studentId: dto.studentId,
          relationshipType: link.relationshipType,
        },
      },
    });

    return link;
  }

  async unlinkParentStudent(id: string, actorId?: string) {
    const existing = await this.prisma.parentStudent.findUnique({ where: { id } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Rattachement introuvable.' });
    }
    await this.prisma.parentStudent.delete({ where: { id } });
    await this.prisma.auditLog.create({
      data: {
        actorId: actorId || null,
        action: 'PARENT_STUDENT_UNLINKED',
        targetResource: id,
        details: { parentId: existing.parentId, studentId: existing.studentId },
      },
    });
    return { deleted: true, id };
  }

  async toggleStudentFinanceAccess(dto: {
    studentId: string;
    canStudentViewFinance: boolean;
    actorId?: string;
  }) {
    const updated = await this.prisma.profile.update({
      where: { id: dto.studentId },
      data: { canStudentViewFinance: Boolean(dto.canStudentViewFinance) },
      select: { id: true, pseudo: true, canStudentViewFinance: true },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'STUDENT_FINANCE_ACCESS_TOGGLED',
        targetResource: dto.studentId,
        details: { canStudentViewFinance: updated.canStudentViewFinance },
      },
    });

    return updated;
  }

  async setUserActive(dto: {
    userId: string;
    isActive: boolean;
    reason?: string;
    actorId?: string;
  }) {
    const existing = await this.prisma.profile.findUnique({ where: { id: dto.userId } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Compte introuvable.' });
    }
    const updated = await this.prisma.profile.update({
      where: { id: dto.userId },
      data: { isActive: Boolean(dto.isActive) },
      select: { id: true, pseudo: true, firstName: true, lastName: true, role: true, isActive: true },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: updated.isActive ? 'ACCOUNT_ACTIVATED' : 'ACCOUNT_SUSPENDED',
        targetResource: dto.userId,
        details: {
          pseudo: updated.pseudo,
          isActive: updated.isActive,
          reason: dto.reason?.trim() || null,
        },
      },
    });

    return updated;
  }

  async adminResetPassword(dto: { userId: string; newPassword: string; actorId?: string }) {
    if (!dto.newPassword || dto.newPassword.length < 6) {
      throw new RpcException({
        statusCode: 400,
        message: 'Le mot de passe doit contenir au moins 6 caractères.',
      });
    }

    const existing = await this.prisma.profile.findUnique({ where: { id: dto.userId } });
    if (!existing) {
      throw new RpcException({ statusCode: 404, message: 'Utilisateur introuvable.' });
    }

    const newHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.profile.update({
      where: { id: dto.userId },
      data: { passwordHash: newHash },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: dto.actorId || null,
        action: 'PASSWORD_RESET_BY_ADMIN',
        targetResource: dto.userId,
        details: { pseudo: existing.pseudo, role: existing.role },
      },
    });

    return { success: true, userId: existing.id, pseudo: existing.pseudo };
  }
}
