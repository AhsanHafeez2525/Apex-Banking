import { Injectable } from '@nestjs/common';
import { insightsRepository } from './insights.repository';

@Injectable()
export class insightsService {
  constructor(private readonly repository: insightsRepository) {}
}
