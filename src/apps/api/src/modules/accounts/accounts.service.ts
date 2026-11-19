import { Injectable } from '@nestjs/common';
import { accountsRepository } from './accounts.repository';

@Injectable()
export class accountsService {
  constructor(private readonly repository: accountsRepository) {}
}
