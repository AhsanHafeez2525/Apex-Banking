import { Body, Controller, HttpCode, HttpStatus, Post } from '@nestjs/common';
import { ApiOkResponse, ApiOperation, ApiTags } from '@nestjs/swagger';
import { DevicesService } from './devices.service.js';
import { RegisterDeviceDto, RegisterDeviceResponseDto } from './dto/register-device.dto.js';

@ApiTags('3. Device Binding & Attestation')
@Controller('v1/devices')
export class DevicesController {
  constructor(private readonly devicesService: DevicesService) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Register hardware device key and metadata',
    description:
      'Registers client device public key from Secure Enclave / Keystore and issues a PIN setup challenge nonce.',
  })
  @ApiOkResponse({ type: RegisterDeviceResponseDto })
  async registerDevice(@Body() dto: RegisterDeviceDto): Promise<RegisterDeviceResponseDto> {
    return this.devicesService.registerDevice(dto);
  }
}
