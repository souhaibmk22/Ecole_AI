import { Module } from '@nestjs/common';
import { PrismaModule, RedisCacheModule } from '@app/common';
import { InscriptionController } from './inscription.controller';
import { InscriptionService } from './inscription.service';

@Module({
  imports: [PrismaModule, RedisCacheModule],
  controllers: [InscriptionController],
  providers: [InscriptionService],
})
export class AppModule { }

