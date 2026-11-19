import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { billsService } from './bills.service';

@ApiTags('bills')
@Controller('bills')
export class billsController {
  constructor(private readonly billsService: billsService) {}
}
