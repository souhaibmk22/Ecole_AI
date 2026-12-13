import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { CATALOGUE_PATTERNS } from '@app/common';
import { CatalogueService } from './catalogue.service';

@Controller()
export class CatalogueController {
  constructor(private readonly catalogueService: CatalogueService) { }

  @MessagePattern(CATALOGUE_PATTERNS.LIST_LEVELS)
  listLevels() {
    return this.catalogueService.listLevels();
  }

  @MessagePattern(CATALOGUE_PATTERNS.LIST_SUBJECTS)
  listSubjects(@Payload() payload: { levelCode?: string }) {
    return this.catalogueService.listSubjects(payload?.levelCode);
  }

  @MessagePattern(CATALOGUE_PATTERNS.LIST_OFFERS)
  listOffers(@Payload() payload: any) {
    return this.catalogueService.listOffers(payload || {});
  }

  @MessagePattern(CATALOGUE_PATTERNS.GET_OFFER)
  getOffer(@Payload() payload: { id: string }) {
    return this.catalogueService.getOffer(payload.id);
  }

  @MessagePattern(CATALOGUE_PATTERNS.CREATE_OFFER)
  createOffer(@Payload() payload: any) {
    return this.catalogueService.createOffer(payload);
  }

  @MessagePattern(CATALOGUE_PATTERNS.UPDATE_OFFER)
  updateOffer(@Payload() payload: any) {
    return this.catalogueService.updateOffer(payload);
  }

  @MessagePattern(CATALOGUE_PATTERNS.DELETE_OFFER)
  deleteOffer(@Payload() payload: { id: string }) {
    return this.catalogueService.deleteOffer(payload.id);
  }
}

