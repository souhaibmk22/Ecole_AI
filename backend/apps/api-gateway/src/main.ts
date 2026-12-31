import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { AppModule } from './app.module';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.enableCors({
    origin: '*',
    methods: 'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS',
    allowedHeaders: 'Content-Type, Authorization',
  });

  app.setGlobalPrefix('api');
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));

  const config = new DocumentBuilder()
    .setTitle('Ecole_AI — API Gateway Microservices')
    .setDescription(
      'Passerelle REST unifiée pour le Web (Next.js) et le Mobile (Flutter). ' +
      'Orchestre MS-Auth, MS-Catalogue (DA) et MS-Inscription (Matrice des 4 statuts).',
    )
    .setVersion('1.0')
    .addBearerAuth()
    .build();

  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document);

  const port = Number(process.env.PORT || process.env.GATEWAY_PORT || 4000);
  await app.listen(port, '0.0.0.0');
  console.log(`🚀 API Gateway démarrée sur http://localhost:${port}/api`);
  console.log(`📖 Documentation Swagger sur http://localhost:${port}/api/docs`);
}
bootstrap();
