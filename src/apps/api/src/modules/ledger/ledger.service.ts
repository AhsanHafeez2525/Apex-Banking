import { Injectable } from '@nestjs/common';
import { ledgerRepository } from './ledger.repository';

@Injectable()
export class ledgerService {
  constructor(private readonly repository: ledgerRepository) {}
}
