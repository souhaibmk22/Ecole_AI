import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { MICROSERVICE_TOKENS } from '@app/common';
import { GatewayController } from './gateway.controller';
import { MinioStorageService } from './minio.service';
import { JwtRolesGuard } from './rbac.guard';
import { RealtimeGateway } from './realtime.gateway';

@Module({
  imports: [
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'ecole_ai_super_secret_jwt_2027',
    }),
    ClientsModule.register([
      {
        name: MICROSERVICE_TOKENS.AUTH,
        transport: Transport.TCP,
        options: {
          host: process.env.MS_AUTH_HOST || '127.0.0.1',
          port: Number(process.env.MS_AUTH_PORT || 4001),
        },
      },
      {
        name: MICROSERVICE_TOKENS.CATALOGUE,
        transport: Transport.TCP,
        options: {
          host: process.env.MS_CATALOGUE_HOST || '127.0.0.1',
          port: Number(process.env.MS_CATALOGUE_PORT || 4002),
        },
      },
      {
        name: MICROSERVICE_TOKENS.INSCRIPTION,
        transport: Transport.TCP,
        options: {
          host: process.env.MS_INSCRIPTION_HOST || '127.0.0.1',
          port: Number(process.env.MS_INSCRIPTION_PORT || 4003),
        },
      },
      {
        name: MICROSERVICE_TOKENS.SCOLARITE,
        transport: Transport.TCP,
        options: {
          host: process.env.MS_SCOLARITE_HOST || '127.0.0.1',
          port: Number(process.env.MS_SCOLARITE_PORT || 4004),
        },
      },
      {
        name: MICROSERVICE_TOKENS.PEDAGOGIE,
        transport: Transport.TCP,
        options: {
          host: process.env.MS_PEDAGOGIE_HOST || '127.0.0.1',
          port: Number(process.env.MS_PEDAGOGIE_PORT || 4005),
        },
      },
    ]),
  ],
  controllers: [GatewayController],
  providers: [MinioStorageService, JwtRolesGuard, RealtimeGateway],
})
export class AppModule {}
