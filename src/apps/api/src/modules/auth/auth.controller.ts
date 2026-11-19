import { Controller } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { authService } from './auth.service';

@ApiTags('auth')
@Controller('auth')
export class authController {
  constructor(private readonly authService: authService) {}
}
