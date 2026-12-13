import { Module } from '@nestjs/common';
import { PrismaModule } from '@app/common';
import { ScolariteController } from './scolarite.controller';
import { ScolariteService } from './scolarite.service';

@Module({
  imports: [PrismaModule],
  controllers: [ScolariteController],
  providers: [ScolariteService],
})
export class AppModule {}
