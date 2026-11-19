import { Injectable } from '@nestjs/common';
import { transfersRepository } from './transfers.repository';

@Injectable()
export class transfersService {
  constructor(private readonly repository: transfersRepository) {}
}
