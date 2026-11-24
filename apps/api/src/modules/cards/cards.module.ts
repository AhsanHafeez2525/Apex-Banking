import { Module } from '@nestjs/common';
import { CardsController } from './cards.controller.js';
import { CardsService } from './cards.service.js';
import { InMemoryDbService } from '../../common/data/in-memory-db.service.js';

@Module({
  controllers: [CardsController],
  providers: [CardsService, InMemoryDbService],
  exports: [CardsService],
})
export class CardsModule {}
