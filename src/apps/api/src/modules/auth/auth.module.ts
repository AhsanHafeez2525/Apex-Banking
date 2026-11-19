import { Module } from '@nestjs/common';
import { authController } from './auth.controller';
import { authService } from './auth.service';
import { authRepository } from './auth.repository';

@Module({
  controllers: [authController],
  providers: [authService, authRepository],
  exports: [authService],
})
export class authModule {}
