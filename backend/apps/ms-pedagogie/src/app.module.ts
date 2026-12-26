import { Module } from '@nestjs/common';
import { PrismaModule, RedisCacheModule } from '@app/common';
import { PedagogieController } from './pedagogie.controller';
import { PedagogieService } from './pedagogie.service';

@Module({
  imports: [PrismaModule, RedisCacheModule],
  controllers: [PedagogieController],
  providers: [PedagogieService],
})
export class AppModule {}
