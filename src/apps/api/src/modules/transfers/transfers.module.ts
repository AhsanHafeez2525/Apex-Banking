import { Module } from '@nestjs/common';
import { transfersController } from './transfers.controller';
import { transfersService } from './transfers.service';
import { transfersRepository } from './transfers.repository';

@Module({
  controllers: [transfersController],
  providers: [transfersService, transfersRepository],
  exports: [transfersService],
})
export class transfersModule {}
