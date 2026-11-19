import { Module } from '@nestjs/common';
import { billsController } from './bills.controller';
import { billsService } from './bills.service';
import { billsRepository } from './bills.repository';

@Module({
  controllers: [billsController],
  providers: [billsService, billsRepository],
  exports: [billsService],
})
export class billsModule {}
