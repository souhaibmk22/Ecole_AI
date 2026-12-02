import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(AppModule, {
    transport: Transport.TCP,
    options: {
      host: '0.0.0.0',
      port: Number(process.env.MS_INSCRIPTION_PORT || 4003),
    },
  });
  await app.listen();
  console.log(`📝 MS-Inscription microservice démarré sur TCP port ${process.env.MS_INSCRIPTION_PORT || 4003}`);
}
bootstrap();

