import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { customersService } from './customers.service';

@ApiTags('customers')
@Controller('customers')
export class customersController {
  constructor(private readonly customersService: customersService) {}
}
