import { Injectable } from '@nestjs/common';
import { billsRepository } from './bills.repository';

@Injectable()
export class billsService {
  constructor(private readonly repository: billsRepository) {}
}
