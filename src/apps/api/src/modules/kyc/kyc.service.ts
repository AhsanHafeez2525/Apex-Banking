import { Injectable } from '@nestjs/common';
import { kycRepository } from './kyc.repository';

@Injectable()
export class kycService {
  constructor(private readonly repository: kycRepository) {}
}
