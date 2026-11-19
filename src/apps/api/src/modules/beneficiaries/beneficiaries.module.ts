import { Module } from '@nestjs/common';
import { beneficiariesController } from './beneficiaries.controller';
import { beneficiariesService } from './beneficiaries.service';
import { beneficiariesRepository } from './beneficiaries.repository';

@Module({
  controllers: [beneficiariesController],
  providers: [beneficiariesService, beneficiariesRepository],
  exports: [beneficiariesService],
})
export class beneficiariesModule {}
