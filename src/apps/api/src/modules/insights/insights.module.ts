import { Module } from '@nestjs/common';
import { insightsController } from './insights.controller';
import { insightsService } from './insights.service';
import { insightsRepository } from './insights.repository';

@Module({
  controllers: [insightsController],
  providers: [insightsService, insightsRepository],
  exports: [insightsService],
})
export class insightsModule {}
