import { Injectable } from '@nestjs/common';
import { authRepository } from './auth.repository';

@Injectable()
export class authService {
  constructor(private readonly repository: authRepository) {}
}
