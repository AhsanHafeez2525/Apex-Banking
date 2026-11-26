import { Controller, Get, Patch, Param, Body, Query } from '@nestjs/common';
import { InsightsService } from './insights.service.js';
import { MonthlyQueryDto } from './dto/monthly-query.dto.js';
import { RecategoriseDto } from './dto/recategorise.dto.js';

@Controller('v1')
export class InsightsController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get('insights/months')
  getMonths() {
    return this.insightsService.getAvailableMonths();
  }

  @Get('insights/monthly')
  getMonthly(@Query() query: MonthlyQueryDto) {
    return this.insightsService.getMonthlySummary(query.month, query.accountId);
  }

  @Patch('transactions/:id/category')
  recategorise(
    @Param('id') id: string,
    @Body() dto: RecategoriseDto,
  ) {
    return this.insightsService.recategorise(id, dto.category, dto.applyToMerchant ?? true);
  }
}

@Controller('v1/categories')
export class CategoriesController {
  constructor(private readonly insightsService: InsightsService) {}

  @Get()
  getCategories() {
    return this.insightsService.getCategories();
  }
}
