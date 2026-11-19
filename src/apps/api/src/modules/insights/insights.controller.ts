import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { insightsService } from './insights.service';

@ApiTags('insights')
@Controller('insights')
export class insightsController {
  constructor(private readonly insightsService: insightsService) {}
}
