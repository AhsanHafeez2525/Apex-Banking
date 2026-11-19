import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { accountsService } from './accounts.service';

@ApiTags('accounts')
@Controller('accounts')
export class accountsController {
  constructor(private readonly accountsService: accountsService) {}
}
