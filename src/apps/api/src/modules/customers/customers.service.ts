import { Injectable } from '@nestjs/common';
import { customersRepository } from './customers.repository';

@Injectable()
export class customersService {
  constructor(private readonly repository: customersRepository) {}
}
