import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { supportService } from './support.service';

@ApiTags('support')
@Controller('support')
export class supportController {
  constructor(private readonly supportService: supportService) {}
}
