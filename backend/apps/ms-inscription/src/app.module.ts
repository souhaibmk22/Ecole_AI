import { Module } from '@nestjs/common';
import { PrismaModule } from '@app/common';
import { InscriptionController } from './inscription.controller';
import { InscriptionService } from './inscription.service';

@Module({
  imports: [PrismaModule],
  controllers: [InscriptionController],
  providers: [InscriptionService],
})
export class AppModule { }

