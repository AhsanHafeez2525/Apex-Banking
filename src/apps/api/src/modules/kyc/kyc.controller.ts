import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { kycService } from './kyc.service';

@ApiTags('kyc')
@Controller('kyc')
export class kycController {
  constructor(private readonly kycService: kycService) {}
}
