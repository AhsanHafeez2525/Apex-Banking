import { Injectable } from '@nestjs/common';
import { cardsRepository } from './cards.repository';

@Injectable()
export class cardsService {
  constructor(private readonly repository: cardsRepository) {}
}
