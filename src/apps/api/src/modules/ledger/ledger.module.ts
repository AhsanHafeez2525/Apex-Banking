import { Module } from '@nestjs/common';
import { ledgerController } from './ledger.controller';
import { ledgerService } from './ledger.service';
import { ledgerRepository } from './ledger.repository';

@Module({
  controllers: [ledgerController],
  providers: [ledgerService, ledgerRepository],
  exports: [ledgerService],
})
export class ledgerModule {}
