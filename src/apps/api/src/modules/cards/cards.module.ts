import { Module } from '@nestjs/common';
import { cardsController } from './cards.controller';
import { cardsService } from './cards.service';
import { cardsRepository } from './cards.repository';

@Module({
  controllers: [cardsController],
  providers: [cardsService, cardsRepository],
  exports: [cardsService],
})
export class cardsModule {}
