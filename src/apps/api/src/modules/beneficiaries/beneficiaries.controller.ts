import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { beneficiariesService } from './beneficiaries.service';

@ApiTags('beneficiaries')
@Controller('beneficiaries')
export class beneficiariesController {
  constructor(private readonly beneficiariesService: beneficiariesService) {}
}
