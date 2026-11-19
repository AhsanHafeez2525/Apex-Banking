import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { ledgerService } from './ledger.service';

@ApiTags('ledger')
@Controller('ledger')
export class ledgerController {
  constructor(private readonly ledgerService: ledgerService) {}
}
