import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  HttpException,
  Inject,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ClientProxy } from '@nestjs/microservices';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { Response } from 'express';
import { firstValueFrom, catchError, throwError } from 'rxjs';
import {
  AUTH_PATTERNS,
  CATALOGUE_PATTERNS,
  INSCRIPTION_PATTERNS,
  MICROSERVICE_TOKENS,
  PEDAGOGIE_PATTERNS,
  SCOLARITE_PATTERNS,
} from '@app/common';
import { MinioStorageService } from './minio.service';
import { JwtRolesGuard, Roles } from './rbac.guard';
import { RealtimeGateway } from './realtime.gateway';

@Controller()
export class GatewayController {
  constructor(
    @Inject(MICROSERVICE_TOKENS.AUTH) private readonly authClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.CATALOGUE) private readonly catalogueClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.INSCRIPTION) private readonly inscriptionClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.SCOLARITE) private readonly scolariteClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.PEDAGOGIE) private readonly pedagogieClient: ClientProxy,
    private readonly minioService: MinioStorageService,
    private readonly realtime: RealtimeGateway,
  ) {}

  private async sendRpc<T = any>(client: ClientProxy, pattern: any, payload: any): Promise<T> {
    return firstValueFrom(
      client.send<T>(pattern, payload).pipe(
        catchError((err) => {
          const rawStatus = err?.statusCode ?? err?.status;
          const status =
            typeof rawStatus === 'number' && rawStatus >= 100 && rawStatus <= 599
              ? rawStatus
              : 500;
          const message = err?.message || 'Erreur microservice interne';
          return throwError(() => new HttpException(message, status));
        }),
      ),
    );
  }

  @ApiTags('Système')
  @Get('health')
  @ApiOperation({ summary: 'Vérifier l’état de l’API Gateway et de MinIO S3' })
  async health() {
    const minio = await this.minioService.checkHealth();
    return {
      status: 'ok',
      service: 'api-gateway',
      currency: 'DA',
      minio,
      timestamp: new Date().toISOString(),
    };
  }

  // ==================== MS-AUTH (E01) ====================

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('auth/register')
  @ApiOperation({ summary: 'Créer un compte avec génération automatique du pseudo unique' })
  register(@Body() body: any) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.REGISTER, body);
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('auth/login')
  @ApiOperation({ summary: 'Connexion par pseudo ou email' })
  login(@Body() body: { identifier: string; password: string }) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.LOGIN, body);
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('auth/forgot-password')
  @ApiOperation({ summary: 'Demande de réinitialisation de mot de passe (lien email signé 30 min + notif Admin)' })
  async forgotPassword(@Body() body: { identifier: string }) {
    const res = await this.sendRpc(this.authClient, AUTH_PATTERNS.REQUEST_PASSWORD_RESET, {
      identifier: body?.identifier || '',
    });
    this.realtime.emitNotificationRefresh('password_reset_request');
    return res;
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('auth/reset-password')
  @ApiOperation({ summary: 'Réinitialiser son mot de passe via le lien signé reçu par email' })
  resetPasswordWithToken(@Body() body: { token: string; newPassword: string }) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.RESET_PASSWORD_WITH_TOKEN, {
      token: body?.token || '',
      newPassword: body?.newPassword || '',
    });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('auth/send-credentials-email')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE')
  @ApiOperation({ summary: 'Envoyer les identifiants temporaires par email (Mailtrap SMTP) après création manuelle' })
  sendCredentialsEmail(
    @Body()
    body: {
      toEmail: string;
      fullName: string;
      roleName: string;
      loginEmail: string;
      pseudo?: string;
      tempPassword: string;
      loginUrl?: string;
    },
  ) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.SEND_CREDENTIALS_EMAIL, body);
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Get('users')
  @ApiQuery({ name: 'role', required: false })
  @ApiOperation({ summary: 'Lister les profils (filtrable par rôle)' })
  listUsers(@Query('role') role?: string) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.LIST_USERS, { role });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Get('users/parent-links')
  @ApiOperation({ summary: 'Lister tous les rattachements Parent <-> Élève (Vie Scolaire / Admin / Direction)' })
  listParentLinks() {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.LIST_PARENT_LINKS, {});
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('users/parent-links')
  @ApiOperation({ summary: 'Rattacher un élève à un compte parent (Vie Scolaire / Admin / Direction)' })
  linkParentStudent(@Body() body: { parentId: string; studentId: string; relationshipType?: string; actorId?: string }) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.LINK_PARENT_STUDENT, body);
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Delete('users/parent-links/:id')
  @ApiOperation({ summary: 'Dissocier un lien Parent <-> Élève' })
  unlinkParentStudent(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.UNLINK_PARENT_STUDENT, { id, actorId });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Patch('users/:id/finance-visibility')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'PARENT')
  @ApiOperation({ summary: 'Autoriser ou restreindre la consultation financière pour un élève' })
  toggleStudentFinanceAccess(
    @Param('id') id: string,
    @Body() body: { canStudentViewFinance: boolean; actorId?: string },
  ) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.TOGGLE_STUDENT_FINANCE_ACCESS, {
      studentId: id,
      canStudentViewFinance: body.canStudentViewFinance,
      actorId: body.actorId,
    });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Patch('users/:id/status')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Activer ou suspendre/désactiver un compte utilisateur avec motif' })
  setUserActive(
    @Param('id') id: string,
    @Body() body: { isActive: boolean; reason?: string; actorId?: string },
  ) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.SET_USER_ACTIVE, {
      userId: id,
      isActive: body.isActive,
      reason: body.reason,
      actorId: body.actorId,
    });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Get('users/parent/:parentId/children')
  @ApiOperation({ summary: 'Récupérer les enfants rattachés à un parent' })
  getParentChildren(@Param('parentId') parentId: string) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.GET_PARENT_CHILDREN, { parentId });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Get('users/:id')
  getProfile(@Param('id') id: string) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.GET_PROFILE, { userId: id });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Patch('users/:id/profile')
  @ApiOperation({ summary: 'Mettre à jour le profil utilisateur (nom/prénom élève protégés)' })
  updateProfile(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.UPDATE_PROFILE, { userId: id, ...body });
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('auth/change-password')
  @ApiOperation({ summary: 'Modifier le mot de passe avec vérification de l’ancien mot de passe' })
  changePassword(@Body() body: { userId: string; currentPassword: string; newPassword: string }) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.CHANGE_PASSWORD, body);
  }

  @ApiTags('Auth & Utilisateurs (MS-Auth)')
  @Post('users/:id/reset-password')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Réinitialiser le mot de passe d’un utilisateur (Admin / Direction)' })
  adminResetPassword(
    @Param('id') id: string,
    @Body() body: { newPassword: string; actorId?: string },
  ) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.ADMIN_RESET_PASSWORD, {
      userId: id,
      newPassword: body.newPassword,
      actorId: body.actorId,
    });
  }

  // ==================== MS-CATALOGUE (E05, E13, E24) ====================

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Get('catalogue/levels')
  @ApiOperation({ summary: 'Lister les niveaux scolaires algériens (5AP, 4AM BEM, 1AS-3AS BAC, Adulte)' })
  listLevels() {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.LIST_LEVELS, {});
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Get('catalogue/subjects')
  @ApiQuery({ name: 'levelCode', required: false })
  listSubjects(@Query('levelCode') levelCode?: string) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.LIST_SUBJECTS, { levelCode });
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Get('catalogue/offers')
  @ApiQuery({ name: 'levelCode', required: false })
  @ApiQuery({ name: 'trainingType', required: false })
  @ApiQuery({ name: 'offerKind', required: false })
  @ApiQuery({ name: 'includeArchived', required: false })
  @ApiOperation({ summary: 'Lister les offres (Unité / Package / Abonnement) en Dinars DA' })
  listOffers(
    @Query('levelCode') levelCode?: string,
    @Query('trainingType') trainingType?: string,
    @Query('offerKind') offerKind?: string,
    @Query('includeArchived') includeArchived?: string,
  ) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.LIST_OFFERS, {
      levelCode,
      trainingType,
      offerKind,
      includeArchived: includeArchived === 'true',
    });
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Get('catalogue/offers/:id')
  getOffer(@Param('id') id: string) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.GET_OFFER, { id });
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Post('catalogue/offers')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Créer une nouvelle offre au catalogue (en DA)' })
  createOffer(@Body() body: any) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.CREATE_OFFER, body);
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Patch('catalogue/offers/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Modifier une offre du catalogue (Direction / Admin)' })
  updateOffer(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.UPDATE_OFFER, { id, ...body });
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Delete('catalogue/offers/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Supprimer ou archiver une offre du catalogue (Direction / Admin)' })
  deleteOffer(@Param('id') id: string) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.DELETE_OFFER, { id });
  }

  // ==================== MS-INSCRIPTION (E02, L8) ====================

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Post('enrollments')
  @ApiOperation({ summary: 'Étape 1 : Valider le panier pédagogique et générer l’échéancier en DA' })
  createEnrollment(@Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.CREATE_ENROLLMENT, body);
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Get('enrollments')
  @ApiQuery({ name: 'studentId', required: false })
  @ApiQuery({ name: 'status', required: false })
  listEnrollments(@Query('studentId') studentId?: string, @Query('status') status?: string) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.LIST_ENROLLMENTS, {
      studentId,
      status,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Get('enrollments/student/:studentId/access')
  @ApiOperation({ summary: 'Contrôle d’accès F02.6 selon la matrice des 4 statuts' })
  checkStudentAccess(@Param('studentId') studentId: string) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.CHECK_STUDENT_ACCESS, {
      studentId,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Get('enrollments/:id')
  getEnrollment(@Param('id') id: string) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.GET_ENROLLMENT, { id });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Post('enrollments/:id/admin-dossier')
  @ApiOperation({ summary: 'Étape 2 : Déposer les pièces du dossier administratif' })
  submitAdminDossier(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.SUBMIT_ADMIN_DOSSIER, {
      enrollmentId: id,
      documents: body.documents || [],
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Get('enrollments/:id/documents')
  @ApiOperation({ summary: 'F02.4 : Lister les pièces justificatives d’une inscription' })
  listEnrollmentDocuments(@Param('id') id: string) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.LIST_DOCUMENTS, {
      enrollmentId: id,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Post('enrollments/:id/documents')
  @ApiOperation({ summary: 'F02.4 : Ajouter une pièce justificative (clé MinIO ecole-documents)' })
  addEnrollmentDocument(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.ADD_DOCUMENT, {
      enrollmentId: id,
      docType: body.docType,
      fileKey: body.fileKey,
      fileName: body.fileName,
      actorId: body.actorId,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Patch('enrollments/:id/documents/:docId/review')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'F02.4 : Valider ou refuser une pièce justificative' })
  async reviewEnrollmentDocument(
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Body() body: any,
  ) {
    const res = await this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.REVIEW_DOCUMENT, {
      enrollmentId: id,
      docId,
      status: body.status,
      rejectionReason: body.rejectionReason,
      actorId: body.actorId,
    });
    this.realtime.emitNotificationRefresh('document_review', { enrollmentId: id, docId });
    return res;
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Delete('enrollments/:id/documents/:docId')
  @ApiOperation({ summary: 'F02.4 : Supprimer une pièce justificative pour la remplacer' })
  deleteEnrollmentDocument(
    @Param('id') id: string,
    @Param('docId') docId: string,
    @Query('actorId') actorId?: string,
  ) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.DELETE_DOCUMENT, {
      enrollmentId: id,
      docId,
      actorId,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Post('payments/:scheduleId/pay')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'PARENT')
  @ApiOperation({ summary: 'Enregistrer le paiement d’une échéance (Guichet / Virement / Carte)' })
  recordPayment(@Param('scheduleId') scheduleId: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.RECORD_PAYMENT, {
      scheduleId,
      method: body.method,
      recordedById: body.recordedById,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Patch('payments/:scheduleId/status')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Marquer une échéance comme PAYE, EN_ATTENTE ou EN_RETARD (Admin)' })
  updatePaymentStatus(@Param('scheduleId') scheduleId: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.UPDATE_PAYMENT_STATUS, {
      scheduleId,
      status: body.status,
      method: body.method,
      recordedById: body.recordedById,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Patch('enrollments/:id/access-status')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Mettre à jour la matrice des 4 statuts (Agent Administratif)' })
  updateAccessStatus(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.UPDATE_ACCESS_STATUS, {
      enrollmentId: id,
      accessStatus: body.accessStatus,
      adminId: body.adminId,
      note: body.note,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Patch('enrollments/:id/items/:itemId/access-status')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Valider / bloquer individuellement une unité (F02.6 par unité)' })
  updateItemAccessStatus(
    @Param('id') id: string,
    @Param('itemId') itemId: string,
    @Body() body: any,
  ) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.UPDATE_ITEM_ACCESS_STATUS, {
      enrollmentId: id,
      itemId,
      accessStatus: body.accessStatus,
      adminId: body.adminId,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Patch('enrollments/:id/discount')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Appliquer ou modifier une réduction / remise (en DA) sur une inscription' })
  updateDiscount(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.UPDATE_DISCOUNT, {
      enrollmentId: id,
      discountAmountDa: Number(body.discountAmountDa ?? 0),
      discountReason: body.discountReason ? String(body.discountReason).trim() : null,
      adminId: body.adminId,
    });
  }

  // ==================== MS-SCOLARITE (E06, E07, E08, E15) ====================

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/stats')
  @ApiOperation({ summary: 'Statistiques globales de la plateforme pour Direction/Admin' })
  getStats() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_STATS, {});
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/classes')
  listClasses() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_CLASSES, {});
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/classes')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  createClass(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_CLASS, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Patch('scolarite/classes/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Modifier les informations d’une classe (nom, niveau, capacité)' })
  updateClass(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPDATE_CLASS, { id, ...body });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Delete('scolarite/classes/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  deleteClass(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.DELETE_CLASS, { id, actorId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/classes/:id/members')
  @ApiOperation({ summary: 'Lister les membres (élèves inscrits) d’une classe' })
  getClassMembers(@Param('id') id: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_CLASS_MEMBERS, { classGroupId: id });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/classes/:id/members')
  @ApiOperation({ summary: 'Affecter manuellement un élève à une classe' })
  addClassMember(@Param('id') id: string, @Body() body: { studentId: string; actorId?: string }) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.ADD_CLASS_MEMBER, {
      classGroupId: id,
      studentId: body.studentId,
      actorId: body.actorId,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Delete('scolarite/classes/:id/members/:studentId')
  @ApiOperation({ summary: 'Retirer un élève d’une classe' })
  removeClassMember(
    @Param('id') id: string,
    @Param('studentId') studentId: string,
    @Query('actorId') actorId?: string,
  ) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.REMOVE_CLASS_MEMBER, {
      classGroupId: id,
      studentId,
      actorId,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/rooms')
  listRooms() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_ROOMS, {});
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/rooms')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  createRoom(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_ROOM, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Patch('scolarite/rooms/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  updateRoom(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPDATE_ROOM, { id, ...body });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Delete('scolarite/rooms/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  deleteRoom(@Param('id') id: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.DELETE_ROOM, { id });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/teacher-subjects')
  listTeacherSubjects(@Query('teacherId') teacherId?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_TEACHER_SUBJECTS, { teacherId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/teacher-subjects')
  assignTeacherSubject(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.ASSIGN_TEACHER_SUBJECT, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Delete('scolarite/teacher-subjects/:id')
  removeTeacherSubject(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.REMOVE_TEACHER_SUBJECT, { id, actorId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/sessions')
  @ApiQuery({ name: 'classGroupId', required: false })
  @ApiQuery({ name: 'teacherId', required: false })
  @ApiQuery({ name: 'studentId', required: false })
  @ApiOperation({ summary: 'Consulter les séances / Emploi du temps (filtrable par classe, prof, élève)' })
  listSessions(
    @Query('classGroupId') classGroupId?: string,
    @Query('teacherId') teacherId?: string,
    @Query('roomId') roomId?: string,
    @Query('studentId') studentId?: string,
  ) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_SESSIONS, {
      classGroupId,
      teacherId,
      roomId,
      studentId,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/sessions')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'PROF')
  @ApiOperation({ summary: 'Créer une séance (Direction/Admin) avec détection de conflits et init émargement' })
  createSession(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_SESSION, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Patch('scolarite/sessions/:id')
  @ApiOperation({ summary: 'Modifier une séance / éditer l’emploi du temps (Direction/Admin)' })
  updateSession(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPDATE_SESSION, { id, ...body });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Delete('scolarite/sessions/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'PROF')
  deleteSession(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.DELETE_SESSION, { id, actorId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/sessions/:sessionId/attendance')
  getSessionAttendance(@Param('sessionId') sessionId: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_SESSION_ATTENDANCE, { sessionId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/sessions/:sessionId/attendance')
  markAttendance(@Param('sessionId') sessionId: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.MARK_ATTENDANCE, {
      sessionId,
      records: body.records || [],
      actorId: body.actorId,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/sessions/:sessionId/teacher-presence')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE')
  @ApiOperation({ summary: 'Pointer la présence / retard / absence du professeur sur une séance' })
  markTeacherPresence(@Param('sessionId') sessionId: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.MARK_TEACHER_PRESENCE, {
      sessionId,
      status: body.status,
      note: body.note,
      actorId: body.actorId,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/vie-scolaire/summary')
  @ApiOperation({ summary: 'Synthèse Vie Scolaire : taux assiduité, alertes absences élèves & profs' })
  getVieScolaireSummary() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_VIE_SCOLAIRE_SUMMARY, {});
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/students/:studentId/attendance')
  @ApiOperation({ summary: 'Historique complet des présences d’un élève' })
  getStudentAttendance(@Param('studentId') studentId: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_STUDENT_ATTENDANCE, { studentId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/teachers/:teacherId/attendance')
  @ApiOperation({ summary: 'Historique de présence du professeur et assiduité de ses séances' })
  getTeacherAttendance(@Param('teacherId') teacherId: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_TEACHER_ATTENDANCE, { teacherId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/attendance/history')
  @ApiOperation({ summary: 'Historique global filtrable des présences (Vie Scolaire / Direction / Admin)' })
  getAttendanceHistory(
    @Query('classGroupId') classGroupId?: string,
    @Query('subjectId') subjectId?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('search') search?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_ATTENDANCE_HISTORY, {
      classGroupId,
      subjectId,
      status,
      from,
      to,
      search,
      limit: limit ? Number(limit) : undefined,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/attendance/paginated')
  @ApiOperation({
    summary: 'Historique haute volumétrie des présences (élèves ou profs) paginé serveur + stats SQL + cache Redis',
  })
  getAttendancePaginated(
    @Query('target') target?: 'STUDENTS' | 'TEACHERS',
    @Query('studentId') studentId?: string,
    @Query('parentId') parentId?: string,
    @Query('teacherId') teacherId?: string,
    @Query('classGroupId') classGroupId?: string,
    @Query('subjectId') subjectId?: string,
    @Query('status') status?: string,
    @Query('from') from?: string,
    @Query('to') to?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_ATTENDANCE_PAGINATED, {
      target,
      studentId,
      parentId,
      teacherId,
      classGroupId,
      subjectId,
      status,
      from,
      to,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/audit-logs')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION')
  listAuditLogs(@Query('limit') limit?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_AUDIT_LOGS, {
      limit: limit ? Number(limit) : 50,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/notifications/:userId')
  listNotifications(@Param('userId') userId: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_NOTIFICATIONS, { userId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Patch('scolarite/notifications/:id/read')
  markNotificationRead(@Param('id') id: string, @Body() body: { userId?: string }) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.MARK_NOTIFICATION_READ, {
      id,
      userId: body?.userId,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/notifications/:userId/read-all')
  markAllNotificationsRead(@Param('userId') userId: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.MARK_ALL_NOTIFICATIONS_READ, {
      userId,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/availabilities')
  @ApiQuery({ name: 'teacherId', required: false })
  @ApiOperation({ summary: 'Consulter les disponibilités hebdomadaires des enseignants (cache Redis)' })
  listAvailabilities(@Query('teacherId') teacherId?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_AVAILABILITIES, { teacherId });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/availabilities')
  @ApiOperation({ summary: 'Saisir un créneau de disponibilité hebdomadaire (Enseignant)' })
  createAvailability(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_AVAILABILITY, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Delete('scolarite/availabilities/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'PROF')
  deleteAvailability(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.DELETE_AVAILABILITY, { id, actorId });
  }

  // ==================== BILANS FINANCIERS & FACTURES/REÇUS PDF (MS-Inscription) ====================

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Get('finances/summary')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION')
  @ApiOperation({ summary: 'Bilan financier agrégé en DA (Direction uniquement)' })
  getFinancesSummary(
    @Query('overduePage') overduePage?: string,
    @Query('overdueLimit') overdueLimit?: string,
  ) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.GET_FINANCES_SUMMARY, {
      overduePage: overduePage ? Number(overduePage) : 1,
      overdueLimit: overdueLimit ? Number(overdueLimit) : 10,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Post('finances/check-overdue')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'F13.13 : Détecter les échéances en retard et notifier parents + administration' })
  async checkOverduePayments(@Body() body: { actorId?: string }) {
    const res = await this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.CHECK_OVERDUE_PAYMENTS, {
      actorId: body?.actorId,
    });
    this.realtime.emitNotificationRefresh('payment_overdue');
    return res;
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Get('enrollments/:id/receipt')
  @ApiOperation({ summary: 'Données complètes d’une facture / reçu officiel en Dinars (DA)' })
  getReceiptDetails(@Param('id') id: string) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.GET_RECEIPT_DETAILS, {
      enrollmentId: id,
    });
  }

  // ==================== STOCKAGE MINIO S3 (UPLOAD & STREAMING) ====================

  @ApiTags('Stockage Objet S3 (MinIO)')
  @Post('storage/upload')
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 30 * 1024 * 1024 } }))
  @ApiOperation({ summary: 'Téléverser un fichier (PDF, vidéo, copie devoir, document) sur MinIO S3' })
  async uploadFile(@UploadedFile() file: any, @Body('bucket') bucket?: string) {
    if (!file || !file.buffer) {
      throw new BadRequestException('Aucun fichier reçu.');
    }
    return this.minioService.uploadBuffer({
      bucket: bucket || 'ecole-courses',
      originalName: file.originalname,
      buffer: file.buffer,
      mimeType: file.mimetype,
    });
  }

  @ApiTags('Stockage Objet S3 (MinIO)')
  @Post('storage/upload-base64')
  @ApiOperation({ summary: 'Téléverser un fichier encodé en Base64 vers MinIO S3' })
  async uploadBase64(
    @Body() body: { bucket?: string; fileName: string; base64: string; mimeType?: string },
  ) {
    if (!body?.base64 || !body?.fileName) {
      throw new BadRequestException('fileName et base64 sont obligatoires.');
    }
    const cleanBase64 = body.base64.includes(',') ? body.base64.split(',')[1] : body.base64;
    const buffer = Buffer.from(cleanBase64, 'base64');
    return this.minioService.uploadBuffer({
      bucket: body.bucket || 'ecole-courses',
      originalName: body.fileName,
      buffer,
      mimeType: body.mimeType,
    });
  }

  @ApiTags('Stockage Objet S3 (MinIO)')
  @Get('storage/file/:bucket/:key')
  @ApiOperation({ summary: 'Consulter ou télécharger un fichier stocké sur MinIO S3 avec cache HTTP' })
  async streamFile(
    @Param('bucket') bucket: string,
    @Param('key') key: string,
    @Query('download') download: string,
    @Res() res: Response,
  ) {
    const obj = await this.minioService.getObjectStream(bucket, key);
    res.setHeader('Content-Type', obj.mimeType);
    res.setHeader('Cache-Control', 'public, max-age=86400');
    const disposition = download === '1' ? 'attachment' : 'inline';
    res.setHeader(
      'Content-Disposition',
      `${disposition}; filename="${encodeURIComponent(obj.fileName)}"`,
    );
    obj.stream.pipe(res);
  }

  // ==================== MS-PEDAGOGIE : COURS, DEVOIRS & MESSAGERIE ====================

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Get('pedagogie/materials')
  @ApiOperation({ summary: 'Lister les supports de cours paginés (F02.6 + cadenas options payantes + cache Redis)' })
  listMaterials(
    @Query('subjectId') subjectId?: string,
    @Query('classGroupId') classGroupId?: string,
    @Query('authorId') authorId?: string,
    @Query('studentId') studentId?: string,
    @Query('materialType') materialType?: string,
    @Query('isPreSession') isPreSession?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_MATERIALS, {
      subjectId,
      classGroupId,
      authorId,
      studentId,
      materialType,
      isPreSession,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/materials')
  createMaterial(@Body() body: any) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.CREATE_MATERIAL, body);
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Patch('pedagogie/materials/:id')
  updateMaterial(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.UPDATE_MATERIAL, { id, ...body });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Delete('pedagogie/materials/:id')
  deleteMaterial(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.DELETE_MATERIAL, { id, actorId });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/materials/:id/view')
  recordMaterialView(@Param('id') id: string, @Body() body: { studentId: string }) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.RECORD_MATERIAL_VIEW, {
      materialId: id,
      studentId: body.studentId,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Get('pedagogie/materials/:id/progress')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE', 'PROF')
  @ApiOperation({ summary: 'F09.8 : Suivi de consultation pré-séance (élèves ayant vu / non vus)' })
  getMaterialProgress(@Param('id') id: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.GET_MATERIAL_PROGRESS, {
      materialId: id,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/materials/:id/notify-unviewed')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE', 'PROF')
  @ApiOperation({ summary: 'F09.8 : Relancer les élèves n’ayant pas consulté la ressource pré-séance' })
  async notifyUnviewedStudents(
    @Param('id') id: string,
    @Body() body: { actorId?: string },
  ) {
    const res = await this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.NOTIFY_UNVIEWED_STUDENTS, {
      materialId: id,
      actorId: body?.actorId,
    });
    this.realtime.emitNotificationRefresh('pre_session_reminder', { materialId: id });
    return res;
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/materials/:id/unlock')
  unlockPaidMaterial(
    @Param('id') id: string,
    @Body() body: { studentId: string; actorId?: string },
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.UNLOCK_PAID_MATERIAL, {
      materialId: id,
      studentId: body.studentId,
      actorId: body.actorId,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Get('pedagogie/assignments')
  @ApiOperation({ summary: 'Lister les devoirs paginés (Fichier, QCM, Vrai/Faux) avec statut de remise élève et cache Redis' })
  listAssignments(
    @Query('subjectId') subjectId?: string,
    @Query('classGroupId') classGroupId?: string,
    @Query('teacherId') teacherId?: string,
    @Query('studentId') studentId?: string,
    @Query('assignmentType') assignmentType?: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_ASSIGNMENTS, {
      subjectId,
      classGroupId,
      teacherId,
      studentId,
      assignmentType,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 12,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/assignments')
  createAssignment(@Body() body: any) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.CREATE_ASSIGNMENT, body);
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Patch('pedagogie/assignments/:id')
  updateAssignment(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.UPDATE_ASSIGNMENT, { id, ...body });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/assignments/:id/solution')
  publishSolution(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.PUBLISH_SOLUTION, { id, ...body });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Delete('pedagogie/assignments/:id')
  deleteAssignment(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.DELETE_ASSIGNMENT, { id, actorId });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Get('pedagogie/assignments/:id/submissions')
  listSubmissions(@Param('id') id: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_SUBMISSIONS, {
      assignmentId: id,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/assignments/:id/submit')
  submitAssignment(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.SUBMIT_ASSIGNMENT, {
      assignmentId: id,
      ...body,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/submissions/:id/grade')
  gradeSubmission(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.GRADE_SUBMISSION, {
      submissionId: id,
      ...body,
    });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Get('pedagogie/students/:studentId/grades')
  getStudentGrades(@Param('studentId') studentId: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.GET_STUDENT_GRADES, { studentId });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Get('pedagogie/students/:studentId/reports')
  @ApiOperation({ summary: 'Lister les bilans pédagogiques et recommandations d’un élève' })
  listStudentReports(@Param('studentId') studentId: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_STUDENT_REPORTS, { studentId });
  }

  @ApiTags('Pédagogie : Cours, Devoirs & Messagerie (MS-Pedagogie)')
  @Post('pedagogie/reports')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'PROF')
  @ApiOperation({ summary: 'Créer un bilan pédagogique structuré pour un élève' })
  async createStudentReport(@Body() body: any) {
    const res = await this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.CREATE_STUDENT_REPORT, body);
    this.realtime.emitNotificationRefresh('student_report', { studentId: body?.studentId });
    return res;
  }

  // ==================== MESSAGERIE INTERNE ====================

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Get('messages/conversations')
  listConversations(@Query('userId') userId: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_CONVERSATIONS, { userId });
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Get('messages/supervision')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE')
  @ApiOperation({
    summary: 'Supervision administrative (Protection des mineurs) : consulter tous les échanges impliquant des élèves',
  })
  listSupervisedConversations(
    @Query('actorId') actorId: string,
    @Query('search') search?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_SUPERVISED_CONVERSATIONS, {
      actorId,
      search,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 20,
    });
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Post('messages/direct')
  getOrCreateDirect(
    @Body() body: { userId: string; targetUserId: string; initialSubject?: string },
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.GET_OR_CREATE_DIRECT, body);
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Post('messages/supervised')
  @ApiOperation({
    summary: 'Créer ou ouvrir un échange pédagogique encadré (Élève mineur + Enseignant + Administration + Parent)',
  })
  createSupervisedConversation(
    @Body() body: { actorId: string; studentId: string; teacherId: string; subject?: string },
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.CREATE_SUPERVISED_CONVERSATION, body);
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Post('messages/class')
  createClassConversation(
    @Body() body: { classGroupId: string; title?: string; actorId: string },
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.CREATE_CLASS_CONVERSATION, body);
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Get('messages/conversations/:id/messages')
  listMessages(
    @Param('id') id: string,
    @Query('userId') userId?: string,
    @Query('page') page?: string,
    @Query('limit') limit?: string,
  ) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_MESSAGES, {
      conversationId: id,
      userId,
      page: page ? Number(page) : 1,
      limit: limit ? Number(limit) : 40,
    });
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Post('messages/conversations/:id/messages')
  async sendMessage(@Param('id') id: string, @Body() body: any) {
    const msg = await this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.SEND_MESSAGE, {
      conversationId: id,
      ...body,
    });
    this.realtime.emitNewMessage(id, msg);
    return msg;
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Post('messages/conversations/:id/read')
  async markConversationRead(@Param('id') id: string, @Body() body: { userId: string }) {
    const res = await this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.MARK_CONVERSATION_READ, {
      conversationId: id,
      userId: body.userId,
    });
    this.realtime.emitConversationRead(id, body.userId);
    return res;
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Get('messages/unread/:userId')
  getUnreadCount(@Param('userId') userId: string) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.GET_UNREAD_COUNT, { userId });
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Get('messages/auto-channels')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE')
  @ApiOperation({ summary: 'Lister les salons automatiques (Parents, Élèves/Adultes, Profs, Staff)' })
  listAutoChannels() {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.LIST_AUTO_CHANNELS, {});
  }

  @ApiTags('Messagerie Interne (MS-Pedagogie)')
  @Post('messages/sync-channels')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Créer et synchroniser automatiquement tous les salons d’annonces' })
  syncAutoChannels(@Body() body: { classGroupId?: string; actorId?: string }) {
    return this.sendRpc(this.pedagogieClient, PEDAGOGIE_PATTERNS.SYNC_AUTO_CHANNELS, body || {});
  }

  // ==================== RÉUNIONS, DEMANDES COURS PARTICULIERS, RDV & ÉVALUATIONS ====================

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Get('scolarite/meetings')
  listMeetings(@Query('targetAudience') targetAudience?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_MEETINGS, { targetAudience });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Post('scolarite/meetings')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  createMeeting(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_MEETING, body);
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Patch('scolarite/meetings/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  updateMeeting(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPDATE_MEETING, { id, ...body });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Delete('scolarite/meetings/:id')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  deleteMeeting(@Param('id') id: string, @Query('actorId') actorId?: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.DELETE_MEETING, { id, actorId });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Get('scolarite/private-requests')
  listPrivateRequests(
    @Query('requesterId') requesterId?: string,
    @Query('studentId') studentId?: string,
    @Query('status') status?: string,
  ) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_PRIVATE_REQUESTS, {
      requesterId,
      studentId,
      status,
    });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Post('scolarite/private-requests')
  @UseGuards(JwtRolesGuard)
  @Roles('ETUDIANT', 'PARENT', 'ADMIN', 'DIRECTION', 'SUPER_ADMIN')
  createPrivateRequest(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_PRIVATE_REQUEST, body);
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Patch('scolarite/private-requests/:id/status')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  updatePrivateRequestStatus(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPDATE_PRIVATE_REQUEST_STATUS, {
      id,
      ...body,
    });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Get('scolarite/appointments')
  listAppointments(
    @Query('requesterId') requesterId?: string,
    @Query('status') status?: string,
  ) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_APPOINTMENTS, {
      requesterId,
      status,
    });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Post('scolarite/appointments')
  @UseGuards(JwtRolesGuard)
  @Roles('ETUDIANT', 'PARENT', 'PROF', 'ADMIN', 'DIRECTION', 'SUPER_ADMIN')
  createAppointment(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_APPOINTMENT, body);
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Patch('scolarite/appointments/:id/status')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN', 'VIE_SCOLAIRE')
  updateAppointmentStatus(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPDATE_APPOINTMENT_STATUS, {
      id,
      ...body,
    });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Get('scolarite/evaluations')
  listEvaluations(
    @Query('subjectId') subjectId?: string,
    @Query('studentId') studentId?: string,
  ) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_EVALUATIONS, {
      subjectId,
      studentId,
    });
  }

  @ApiTags('Réunions & Demandes (MS-Scolarite)')
  @Post('scolarite/evaluations')
  @UseGuards(JwtRolesGuard)
  @Roles('ETUDIANT', 'PARENT', 'SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  createEvaluation(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_EVALUATION, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/teacher-absence-alert')
  @UseGuards(JwtRolesGuard)
  @Roles('PROF', 'SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Déclaration urgente d’absence ou retard par un enseignant' })
  async reportTeacherAbsenceAlert(@Body() body: any) {
    const res = await this.sendRpc(
      this.scolariteClient,
      SCOLARITE_PATTERNS.REPORT_TEACHER_ABSENCE_ALERT,
      body,
    );
    this.realtime.emitNotificationRefresh('teacher_urgent_absence');
    return res;
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/teachers/:id/payroll-summary')
  @UseGuards(JwtRolesGuard)
  @Roles('PROF', 'SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Synthèse des heures effectuées et paiements d’un enseignant (DA)' })
  getTeacherPayrollSummary(@Param('id') id: string) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_TEACHER_PAYROLL_SUMMARY, {
      teacherId: id,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/teacher-contracts')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Créer ou mettre à jour le contrat / taux horaire (DA) d’un enseignant' })
  upsertTeacherContract(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPSERT_TEACHER_CONTRACT, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Post('scolarite/teacher-payments')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Générer une fiche de paiement enseignant (DA)' })
  createTeacherPayment(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_TEACHER_PAYMENT, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Patch('scolarite/teacher-payments/:id/pay')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Marquer un paiement enseignant comme PAYÉ' })
  markTeacherPaymentPaid(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.MARK_TEACHER_PAYMENT_PAID, {
      id,
      method: body.method,
      reference: body.reference,
      recordedById: body.recordedById,
    });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Get('scolarite/direction-bi')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Indicateurs BI avancés pour la Direction (données réelles)' })
  getDirectionBi() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_DIRECTION_BI, {});
  }

  @ApiTags('Métriques Vitrine')
  @Post('metrics/visit')
  @ApiOperation({ summary: 'Enregistrer une visite de la vitrine publique' })
  recordSiteVisit() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.RECORD_SITE_VISIT, {});
  }

  @ApiTags('Métriques Vitrine')
  @Get('metrics/visits')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Compteur total et du jour des visites vitrine' })
  getSiteVisits() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.GET_SITE_VISITS, {});
  }

  @ApiTags('Vitrine Publique')
  @Post('public/contact')
  @ApiOperation({ summary: 'Envoyer un message depuis le formulaire de contact public' })
  async submitPublicContact(@Body() body: any) {
    const res = await this.sendRpc(
      this.scolariteClient,
      SCOLARITE_PATTERNS.SUBMIT_PUBLIC_CONTACT,
      body,
    );
    this.realtime.emitNotificationRefresh('public_contact');
    return res;
  }

  @ApiTags('Vitrine Publique')
  @Post('public/teacher-application')
  @ApiOperation({ summary: 'Soumettre une candidature enseignant depuis la vitrine' })
  async submitTeacherApplication(@Body() body: any) {
    const res = await this.sendRpc(
      this.scolariteClient,
      SCOLARITE_PATTERNS.SUBMIT_TEACHER_APPLICATION,
      body,
    );
    this.realtime.emitNotificationRefresh('public_teacher_application');
    return res;
  }

  @ApiTags('Vitrine Publique')
  @Get('scolarite/public-inquiries')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Lister les messages de contact et candidatures enseignants reçus' })
  listPublicInquiries() {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.LIST_PUBLIC_INQUIRIES, {});
  }

  @ApiTags('Vitrine Publique')
  @Post('public/pre-enrollment')
  @ApiOperation({ summary: 'Soumettre une pré-inscription depuis le panier vitrine (en attente validation Admin)' })
  async submitPreEnrollment(@Body() body: any) {
    const res = await this.sendRpc(
      this.scolariteClient,
      SCOLARITE_PATTERNS.SUBMIT_PRE_ENROLLMENT,
      body,
    );
    this.realtime.emitNotificationRefresh('public_pre_enrollment');
    return res;
  }

  @ApiTags('Vitrine Publique')
  @Post('scolarite/pre-enrollments/:id/approve')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Valider une pré-inscription, créer comptes Parent/Élève et envoyer les accès par email' })
  approvePreEnrollment(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.APPROVE_PRE_ENROLLMENT, {
      id,
      adminId: body?.adminId,
    });
  }

  @ApiTags('Vitrine Publique')
  @Post('scolarite/pre-enrollments/:id/reject')
  @UseGuards(JwtRolesGuard)
  @Roles('SUPER_ADMIN', 'DIRECTION', 'ADMIN')
  @ApiOperation({ summary: 'Refuser une pré-inscription vitrine' })
  rejectPreEnrollment(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.REJECT_PRE_ENROLLMENT, {
      id,
      adminId: body?.adminId,
    });
  }
}
