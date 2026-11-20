import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Post,
  UnauthorizedException,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import { ChangePinDto, ChangePinResponseDto } from './dto/change-pin.dto.js';
import {
  ForgotPinRequestDto,
  ForgotPinRequestResponseDto,
  ResetPinDto,
  ResetPinResponseDto,
} from './dto/reset-pin.dto.js';
import {
  LoginChallengeDto,
  LoginChallengeResponseDto,
  LoginDto,
  LoginResponseDto,
} from './dto/login.dto.js';
import { RefreshTokenDto, RefreshTokenResponseDto } from './dto/refresh-token.dto.js';
import { SetPinDto, SetPinResponseDto } from './dto/set-pin.dto.js';

@ApiTags('4. Authentication & Login')
@Controller('v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('pin')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Set 6-digit MPIN and activate account',
    description:
      'Sets a 6-digit PIN adhering to banking security policy (rejects sequential numbers like 123456 and repetitive numbers like 111111). Activates customer and issues initial session tokens.',
  })
  @ApiOkResponse({ type: SetPinResponseDto })
  async setPin(@Body() dto: SetPinDto): Promise<SetPinResponseDto> {
    return this.authService.setPin(dto);
  }

  @Post('pin/change')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Change existing PIN (from Settings / Security)',
    description: 'Verifies current PIN and updates to new 6-digit PIN.',
  })
  @ApiOkResponse({ type: ChangePinResponseDto })
  async changePin(@Body() dto: ChangePinDto): Promise<ChangePinResponseDto> {
    return this.authService.changePin(dto);
  }

  @Post('pin/forgot-request')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Forgot PIN - Request verification OTP',
    description: 'Validates Mobile + CNIC combination and dispatches WhatsApp OTP for identity verification.',
  })
  @ApiOkResponse({ type: ForgotPinRequestResponseDto })
  async forgotPinRequest(@Body() dto: ForgotPinRequestDto): Promise<ForgotPinRequestResponseDto> {
    return this.authService.forgotPinRequest(dto);
  }

  @Post('pin/reset')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Forgot PIN - Reset with verified OTP',
    description: 'Verifies OTP code and sets the new 6-digit PIN.',
  })
  @ApiOkResponse({ type: ResetPinResponseDto })
  async resetPin(@Body() dto: ResetPinDto): Promise<ResetPinResponseDto> {
    return this.authService.resetPin(dto);
  }

  @Post('login/challenge')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Request fresh login challenge nonce',
    description: 'Issues a 60-second cryptographic nonce for signing login requests.',
  })
  @ApiOkResponse({ type: LoginChallengeResponseDto })
  async getLoginChallenge(@Body() dto: LoginChallengeDto): Promise<LoginChallengeResponseDto> {
    return this.authService.getLoginChallenge(dto);
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Customer login via Mobile Number or CNIC + PIN',
    description:
      'Logs in an active customer. Supports Pakistani Mobile (+923001234567 / 03001234567) or 13-digit CNIC (42101-1234567-1). Implements 5-attempt lockout (30 minutes).',
  })
  @ApiOkResponse({ type: LoginResponseDto })
  @ApiUnauthorizedResponse({ description: 'Invalid PIN or unverified credentials' })
  async login(@Body() dto: LoginDto): Promise<LoginResponseDto> {
    return this.authService.login(dto);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Rotate and refresh access token',
    description: 'Exchanges a valid refresh token for a fresh 10-minute access token and new rotating refresh token.',
  })
  @ApiOkResponse({ type: RefreshTokenResponseDto })
  async refreshToken(@Body() dto: RefreshTokenDto): Promise<RefreshTokenResponseDto> {
    return this.authService.refreshToken(dto);
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Logout current session',
    description: 'Revokes the supplied refresh token.',
  })
  async logout(@Body() dto: RefreshTokenDto) {
    return this.authService.logout(dto.refreshToken);
  }

  @Get('me')
  @ApiBearerAuth()
  @ApiOperation({
    summary: 'Get current customer profile & balance',
    description: 'Returns customer account info, balance, and masked IBAN.',
  })
  async getMe(@Headers('authorization') authHeader?: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new UnauthorizedException('Missing or invalid Authorization header.');
    }
    const token = authHeader.split(' ')[1];
    try {
      const parts = token.split('.');
      if (parts.length < 2) throw new Error('Malformed token');
      const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8'));
      return this.authService.getMe(payload.sub);
    } catch {
      throw new UnauthorizedException('Invalid or expired token.');
    }
  }
}
