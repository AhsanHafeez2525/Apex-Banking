import { Module } from '@nestjs/common';
import { customersController } from './customers.controller';
import { customersService } from './customers.service';
import { customersRepository } from './customers.repository';

@Module({
  controllers: [customersController],
  providers: [customersService, customersRepository],
  exports: [customersService],
})
export class customersModule {}
