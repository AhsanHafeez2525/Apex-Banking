import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { cardsService } from './cards.service';

@ApiTags('cards')
@Controller('cards')
export class cardsController {
  constructor(private readonly cardsService: cardsService) {}
}
