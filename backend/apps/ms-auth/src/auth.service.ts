import { Injectable, UnauthorizedException, ConflictException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { PrismaService, buildBasePseudo } from '@app/common';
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
  }) {
    if (dto.email) {
      const existingEmail = await this.prisma.profile.findUnique({ where: { email: dto.email } });
      if (existingEmail) {
        throw new ConflictException('Cette adresse email est déjà utilisée');
      }
    }

    const pseudo = await this.generateUniquePseudo(dto.firstName, dto.lastName);
    const passwordHash = await bcrypt.hash(dto.password, 10);

    const user = await this.prisma.profile.create({
      data: {
        pseudo,
        email: dto.email || null,
        phone: dto.phone || null,
        passwordHash,
        role: dto.role || UserRole.ETUDIANT,
        firstName: dto.firstName,
        lastName: dto.lastName,
        levelCode: dto.levelCode || null,
        schoolOrigin: dto.schoolOrigin || null,
        emergencyContact: dto.emergencyContact || null,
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
        canStudentViewFinance: true,
      },
    });

    const token = this.jwtService.sign({
      sub: user.id,
      pseudo: user.pseudo,
      role: user.role,
    });

    return { user, accessToken: token };
  }

  async login(identifier: string, password: string) {
    const user = await this.prisma.profile.findFirst({
      where: {
        OR: [{ pseudo: identifier }, { email: identifier }],
      },
    });

    if (!user) {
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
    }

    const isValid = await bcrypt.compare(password, user.passwordHash);
    if (!isValid) {
      throw new UnauthorizedException('Identifiant ou mot de passe incorrect');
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
        canStudentViewFinance: user.canStudentViewFinance,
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
        canStudentViewFinance: true,
      },
    });
  }
}

