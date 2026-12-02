import {
  Body,
  Controller,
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
} from '@app/common';
import { MinioStorageService } from './minio.service';

@Controller()
export class GatewayController {
  constructor(
    @Inject(MICROSERVICE_TOKENS.AUTH) private readonly authClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.CATALOGUE) private readonly catalogueClient: ClientProxy,
    @Inject(MICROSERVICE_TOKENS.INSCRIPTION) private readonly inscriptionClient: ClientProxy,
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
  @Get('users/:id')
  getProfile(@Param('id') id: string) {
    return this.sendRpc(this.authClient, AUTH_PATTERNS.GET_PROFILE, { userId: id });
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
  @ApiOperation({ summary: 'Lister les offres (Unité / Package / Abonnement) en Dinars DA' })
  listOffers(
    @Query('levelCode') levelCode?: string,
    @Query('trainingType') trainingType?: string,
    @Query('offerKind') offerKind?: string,
  ) {
    return this.sendRpc(this.catalogueClient, CATALOGUE_PATTERNS.LIST_OFFERS, {
      levelCode,
      trainingType,
      offerKind,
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
}
