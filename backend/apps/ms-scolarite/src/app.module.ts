import { Module } from '@nestjs/common';
import { PrismaModule, RedisCacheModule } from '@app/common';
import { ScolariteController } from './scolarite.controller';
import { ScolariteService } from './scolarite.service';

@Module({
  imports: [PrismaModule, RedisCacheModule],
  controllers: [ScolariteController],
  providers: [ScolariteService],
})
export class AppModule {}
