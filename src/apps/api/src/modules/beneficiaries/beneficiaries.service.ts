import { Injectable } from '@nestjs/common';
import { beneficiariesRepository } from './beneficiaries.repository';

@Injectable()
export class beneficiariesService {
  constructor(private readonly repository: beneficiariesRepository) {}
}
