import { Module } from '@nestjs/common';
import { kycController } from './kyc.controller';
import { kycService } from './kyc.service';
import { kycRepository } from './kyc.repository';

@Module({
  controllers: [kycController],
  providers: [kycService, kycRepository],
  exports: [kycService],
})
export class kycModule {}
