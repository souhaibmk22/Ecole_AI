import { Module } from '@nestjs/common';
import { PrismaModule } from '@app/common';
import { CatalogueController } from './catalogue.controller';
import { CatalogueService } from './catalogue.service';

@Module({
  imports: [PrismaModule],
  controllers: [CatalogueController],
  providers: [CatalogueService],
})
export class AppModule { }

