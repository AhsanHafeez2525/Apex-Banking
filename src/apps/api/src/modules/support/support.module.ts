import { Module } from '@nestjs/common';
import { supportController } from './support.controller';
import { supportService } from './support.service';
import { supportRepository } from './support.repository';

@Module({
  controllers: [supportController],
  providers: [supportService, supportRepository],
  exports: [supportService],
})
export class supportModule {}
