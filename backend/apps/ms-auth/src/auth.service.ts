import { Injectable } from '@nestjs/common';
import { RpcException } from '@nestjs/microservices';
import { JwtService } from '@nestjs/jwt';
import { PrismaService, buildBasePseudo, isAccessGranted } from '@app/common';
import { UserRole } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import * as nodemailer from 'nodemailer';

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

    // Règle métier : état civil + email institutionnel d'un élève restent en lecture seule sauf Admin/Direction
    const canEditIdentity = isAdminActor || existing.role !== UserRole.ETUDIANT;

    const updated = await this.prisma.profile.update({
      where: { id: dto.userId },
      data: {
        firstName: canEditIdentity && dto.firstName?.trim() ? dto.firstName.trim() : existing.firstName,
        lastName: canEditIdentity && dto.lastName?.trim() ? dto.lastName.trim() : existing.lastName,
        email: canEditIdentity ? cleanEmail : existing.email,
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

  /**
   * Mot de passe oublié (double mode) :
   * 1) Crée TOUJOURS une notification pour l'Administration / Direction (zéro coût, immédiat)
   * 2) Si SMTP_HOST/SMTP_USER/SMTP_PASS sont renseignés (ex: Gmail App Password, Brevo, Mailtrap),
   *    envoie aussi un vrai email de confirmation.
   */
  async requestPasswordReset(identifier: string) {
    const clean = (identifier || '').trim().toLowerCase();
    if (!clean) {
      throw new RpcException({
        statusCode: 400,
        message: 'Veuillez saisir votre pseudo ou adresse email.',
      });
    }

    const user = await this.prisma.profile.findFirst({
      where: {
        OR: [{ email: clean }, { pseudo: clean }],
      },
      select: { id: true, pseudo: true, email: true, firstName: true, lastName: true, role: true },
    });

    const genericMsg =
      "Si un compte correspond à cet identifiant, l'administration a été notifiée et un email est envoyé si la messagerie SMTP est configurée.";

    if (!user) {
      return { success: true, emailSent: false, adminNotified: false, message: genericMsg };
    }

    // 1. Notifier tous les comptes Admin / Direction
    const admins = await this.prisma.profile.findMany({
      where: { role: { in: [UserRole.ADMIN, UserRole.DIRECTION, UserRole.SUPER_ADMIN] } },
      select: { id: true },
    });
    const fullName = `${user.firstName || ''} ${user.lastName || ''}`.trim() || user.pseudo;
    if (admins.length > 0 && this.prisma.notification?.createMany) {
      await this.prisma.notification.createMany({
        data: admins.map((a) => ({
          userId: a.id,
          type: 'PASSWORD_RESET_REQUEST',
          title: 'Demande de réinitialisation MDP',
          message: `${fullName} (@${user.pseudo}) demande la réinitialisation de son mot de passe.`,
          linkUrl: `/admin/utilisateurs/${user.id}?tab=password`,
        })),
      });
    }

    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'PASSWORD_RESET_REQUESTED',
        targetResource: user.id,
        details: { pseudo: user.pseudo, email: user.email },
      },
    });

    // 2. Générer un lien de réinitialisation signé (expire dans 30 min) + envoi SMTP
    const resetToken = this.jwtService.sign(
      { sub: user.id, pseudo: user.pseudo, purpose: 'password_reset' },
      { expiresIn: '30m' },
    );
    const frontendBase = (process.env.FRONTEND_URL || 'http://localhost:3005').replace(/\/$/, '');
    const resetLink = `${frontendBase}/reset-password?token=${encodeURIComponent(resetToken)}`;

    let emailSent = false;
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (smtpHost && smtpUser && smtpPass && user.email) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number(process.env.SMTP_PORT || 587),
          secure: Number(process.env.SMTP_PORT || 587) === 465,
          auth: { user: smtpUser, pass: smtpPass },
        });
        await transporter.sendMail({
          from: process.env.SMTP_FROM || `"École SoutienPlus" <${smtpUser}>`,
          to: user.email,
          subject: 'Réinitialisez votre mot de passe — École SoutienPlus',
          text:
            `Bonjour ${fullName},\n\n` +
            `Cliquez sur ce lien (valable 30 minutes) pour choisir un nouveau mot de passe pour le compte @${user.pseudo} :\n` +
            `${resetLink}\n\n` +
            `Si vous n'êtes pas à l'origine de cette demande, ignorez simplement cet email.\n\n` +
            `— L'équipe École SoutienPlus`,
          html:
            `<div style="font-family:Arial,sans-serif;max-width:520px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">` +
            `<h2 style="color:#0f2b3c;margin:0 0 12px;">Réinitialisation de mot de passe</h2>` +
            `<p style="color:#334155;font-size:14px;">Bonjour <strong>${fullName}</strong>,</p>` +
            `<p style="color:#334155;font-size:14px;">Cliquez sur le bouton ci-dessous pour définir un nouveau mot de passe pour votre compte <code>@${user.pseudo}</code> (lien valable <strong>30 minutes</strong>) :</p>` +
            `<p style="margin:24px 0;"><a href="${resetLink}" style="background:#f97316;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:bold;display:inline-block;">Choisir un nouveau mot de passe</a></p>` +
            `<p style="color:#64748b;font-size:12px;">Ou copiez ce lien dans votre navigateur :<br/><a href="${resetLink}">${resetLink}</a></p>` +
            `<p style="color:#94a3b8;font-size:11px;margin-top:20px;">Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>` +
            `</div>`,
        });
        emailSent = true;
      } catch (err) {
        console.warn('SMTP sendMail skipped/failed:', (err as any)?.message);
      }
    }

    return {
      success: true,
      emailSent,
      adminNotified: admins.length > 0,
      message: emailSent
        ? 'Un lien de réinitialisation (valable 30 min) vous a été envoyé par email.'
        : genericMsg,
    };
  }

  /**
   * Validation du lien reçu par email et mise à jour du mot de passe
   */
  async resetPasswordWithToken(dto: { token: string; newPassword: string }) {
    if (!dto.token) {
      throw new RpcException({ statusCode: 400, message: 'Lien de réinitialisation manquant.' });
    }
    if (!dto.newPassword || dto.newPassword.length < 6) {
      throw new RpcException({
        statusCode: 400,
        message: 'Le nouveau mot de passe doit contenir au moins 6 caractères.',
      });
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(dto.token);
    } catch {
      throw new RpcException({
        statusCode: 401,
        message: 'Lien invalide ou expiré (30 min). Veuillez refaire une demande.',
      });
    }

    if (payload?.purpose !== 'password_reset' || !payload?.sub) {
      throw new RpcException({
        statusCode: 401,
        message: 'Token de réinitialisation invalide.',
      });
    }

    const user = await this.prisma.profile.findUnique({ where: { id: payload.sub } });
    if (!user) {
      throw new RpcException({ statusCode: 404, message: 'Compte introuvable.' });
    }

    const newHash = await bcrypt.hash(dto.newPassword, 10);
    await this.prisma.profile.update({
      where: { id: user.id },
      data: { passwordHash: newHash },
    });

    await this.prisma.auditLog.create({
      data: {
        actorId: user.id,
        action: 'PASSWORD_RESET_BY_EMAIL_LINK',
        targetResource: user.id,
        details: { pseudo: user.pseudo },
      },
    });

    return {
      success: true,
      message: 'Votre mot de passe a été réinitialisé avec succès. Vous pouvez vous connecter.',
    };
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

  async sendCredentialsEmail(dto: {
    toEmail: string;
    fullName: string;
    roleName: string;
    loginEmail: string;
    pseudo?: string;
    tempPassword: string;
    loginUrl?: string;
  }) {
    const toEmail = (dto.toEmail || '').trim().toLowerCase();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(toEmail)) {
      throw new RpcException({
        statusCode: 400,
        message: 'Adresse email de réception invalide (ex: nom@gmail.com).',
      });
    }

    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;
    if (!smtpHost || !smtpUser || !smtpPass) {
      throw new RpcException({
        statusCode: 500,
        message: 'Configuration SMTP (Mailtrap) manquante sur le serveur.',
      });
    }

    const frontendBase = (dto.loginUrl || process.env.FRONTEND_URL || 'http://localhost:3005').replace(/\/$/, '');
    const loginLink = frontendBase.endsWith('/login') ? frontendBase : `${frontendBase}/login`;
    const pseudoLine = dto.pseudo ? `\nPseudo de connexion : ${dto.pseudo}` : '';
    const pseudoHtml = dto.pseudo
      ? `<p style="margin:6px 0;color:#334155;font-size:14px;"><strong>Pseudo :</strong> <code>${dto.pseudo}</code></p>`
      : '';

    const transporter = nodemailer.createTransport({
      host: smtpHost,
      port: Number(process.env.SMTP_PORT || 587),
      secure: Number(process.env.SMTP_PORT || 587) === 465,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from: process.env.SMTP_FROM || `"École SoutienPlus" <${smtpUser}>`,
      to: toEmail,
      subject: 'Vos identifiants de connexion — École SoutienPlus',
      text:
        `Bonjour ${dto.fullName},\n\n` +
        `Votre compte École SoutienPlus (${dto.roleName}) a été créé.\n\n` +
        `Lien de connexion : ${loginLink}\n` +
        `Identifiant / Email : ${dto.loginEmail}` +
        `${pseudoLine}\n` +
        `Mot de passe temporaire : ${dto.tempPassword}\n\n` +
        `Merci de vous connecter et de modifier votre mot de passe dès votre première connexion.\n\n` +
        `— L'équipe École SoutienPlus`,
      html:
        `<div style="font-family:Arial,sans-serif;max-width:540px;margin:0 auto;padding:24px;border:1px solid #e5e7eb;border-radius:16px;">` +
        `<h2 style="color:#0f2b3c;margin:0 0 12px;">Bienvenue sur École SoutienPlus</h2>` +
        `<p style="color:#334155;font-size:14px;">Bonjour <strong>${dto.fullName}</strong>,</p>` +
        `<p style="color:#334155;font-size:14px;">Votre compte <strong>${dto.roleName}</strong> a été créé par notre administration.</p>` +
        `<div style="background:#f8fafc;border:1px solid #cbd5e1;border-radius:12px;padding:16px;margin:18px 0;">` +
        `<p style="margin:6px 0;color:#334155;font-size:14px;"><strong>Identifiant / Email :</strong> <code>${dto.loginEmail}</code></p>` +
        `${pseudoHtml}` +
        `<p style="margin:6px 0;color:#334155;font-size:14px;"><strong>Mot de passe temporaire :</strong> <code>${dto.tempPassword}</code></p>` +
        `</div>` +
        `<p style="margin:20px 0;"><a href="${loginLink}" style="background:#0d9488;color:#ffffff;text-decoration:none;padding:12px 22px;border-radius:10px;font-weight:bold;display:inline-block;">Se connecter à mon espace</a></p>` +
        `<p style="color:#64748b;font-size:12px;">Merci de modifier votre mot de passe dès votre première connexion.</p>` +
        `</div>`,
    });

    return { success: true, toEmail };
  }
}
