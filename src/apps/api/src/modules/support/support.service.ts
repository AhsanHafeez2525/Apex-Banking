import { Injectable } from '@nestjs/common';
import { supportRepository } from './support.repository';

@Injectable()
export class supportService {
  constructor(private readonly repository: supportRepository) {}
}
