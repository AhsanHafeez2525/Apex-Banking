import { Module } from '@nestjs/common';
import { InsightsService } from './insights.service.js';
import { InsightsController, CategoriesController } from './insights.controller.js';
import { CommonModule } from '../../common/common.module.js';

@Module({
  imports: [CommonModule],
  controllers: [InsightsController, CategoriesController],
  providers: [InsightsService],
  exports: [InsightsService],
})
export class InsightsModule {}
