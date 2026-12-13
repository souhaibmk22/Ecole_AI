import {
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
} from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { ApiOperation, ApiQuery, ApiTags } from '@nestjs/swagger';
import { firstValueFrom, catchError, throwError } from 'rxjs';
import {
  AUTH_PATTERNS,
  CATALOGUE_PATTERNS,
  INSCRIPTION_PATTERNS,
  MICROSERVICE_TOKENS,
  SCOLARITE_PATTERNS,
} from '@app/common';
import { MinioStorageService } from './minio.service';

@Controller()
export class GatewayController {
  constructor(
    @Inject(MICROSERVICE_TOKENS.AUTH) private readonly authClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.CATALOGUE) private readonly catalogueClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.INSCRIPTION) private readonly inscriptionClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.SCOLARITE) private readonly scolariteClient: ClientProxy,
    private readonly minioService: MinioStorageService,
  ) {}

  private async sendRpc<T = any>(client: ClientProxy, pattern: any, payload: any): Promise<T> {
    return firstValueFrom(
      client.send<T>(pattern, payload).pipe(
        catchError((err) => {
          const status = err?.statusCode || err?.status || 500;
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
  @ApiOperation({ summary: 'Activer ou suspendre un compte utilisateur (Direction / Admin / Vie Scolaire)' })
  setUserActive(
    @Param('id') id: string,
    @Body() body: { isActive: boolean; actorId?: string },
  ) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.SET_USER_ACTIVE, {
      userId: id,
      isActive: body.isActive,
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
  @ApiOperation({ summary: 'Créer une nouvelle offre au catalogue (en DA)' })
  createOffer(@Body() body: any) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.CREATE_OFFER, body);
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Patch('catalogue/offers/:id')
  @ApiOperation({ summary: 'Modifier une offre du catalogue (Direction / Admin)' })
  updateOffer(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.UPDATE_OFFER, { id, ...body });
  }

  @ApiTags('Catalogue Algérien en DA (MS-Catalogue)')
  @Delete('catalogue/offers/:id')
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
  @Post('payments/:scheduleId/pay')
  @ApiOperation({ summary: 'Enregistrer le paiement d’une échéance (Guichet / Virement / Carte)' })
  recordPayment(@Param('scheduleId') scheduleId: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.RECORD_PAYMENT, {
      scheduleId,
      method: body.method,
      recordedById: body.recordedById,
    });
  }

  @ApiTags('Inscriptions & 4 Statuts d’Accès (MS-Inscription)')
  @Patch('enrollments/:id/access-status')
  @ApiOperation({ summary: 'Mettre à jour la matrice des 4 statuts (Agent Administratif)' })
  updateAccessStatus(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.inscriptionClient, INSCRIPTION_PATTERNS.UPDATE_ACCESS_STATUS, {
      enrollmentId: id,
      accessStatus: body.accessStatus,
      adminId: body.adminId,
      note: body.note,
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
  createClass(@Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.CREATE_CLASS, body);
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Patch('scolarite/classes/:id')
  @ApiOperation({ summary: 'Modifier les informations d’une classe (nom, niveau, capacité)' })
  updateClass(@Param('id') id: string, @Body() body: any) {
    return this.sendRpc(this.scolariteClient, SCOLARITE_PATTERNS.UPDATE_CLASS, { id, ...body });
  }

  @ApiTags('Scolarité, Planning & Présences (MS-Scolarite)')
  @Delete('scolarite/classes/:id')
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
  @Get('scolarite/audit-logs')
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
}
