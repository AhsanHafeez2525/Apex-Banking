import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { transfersService } from './transfers.service';

@ApiTags('transfers')
@Controller('transfers')
export class transfersController {
  constructor(private readonly transfersService: transfersService) {}
}
