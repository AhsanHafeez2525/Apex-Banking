import { Module } from '@nestjs/common';
import { accountsController } from './accounts.controller';
import { accountsService } from './accounts.service';
import { accountsRepository } from './accounts.repository';

@Module({
  controllers: [accountsController],
  providers: [accountsService, accountsRepository],
  exports: [accountsService],
})
export class accountsModule {}
