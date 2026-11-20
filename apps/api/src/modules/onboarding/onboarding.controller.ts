import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
  ApiBadRequestResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
  ApiTooManyRequestsResponse,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import { SendOtpDto, SendOtpResponseDto } from './dto/send-otp.dto.js';
import { VerifyOtpDto, VerifyOtpResponseDto } from './dto/verify-otp.dto.js';
import { OnboardingService } from './onboarding.service.js';

@ApiTags('1. Onboarding OTP')
@Controller('v1/onboarding/otp')
export class OnboardingController {
  constructor(private readonly onboardingService: OnboardingService) {}

  @Post()
  @HttpCode(HttpStatus.ACCEPTED)
  @ApiOperation({
    summary: 'Request 6-digit OTP for Pakistani mobile number',
    description:
      'Sends a 6-digit OTP to a Pakistani mobile number via Twilio WhatsApp Sandbox (or Dev Console Simulator). Requires mandatory consents.',
  })
  @ApiAcceptedResponse({
    description: 'OTP generated and enqueued for WhatsApp delivery.',
    type: SendOtpResponseDto,
  })
  @ApiBadRequestResponse({ description: 'Validation failed (e.g. invalid +923XX format or missing consents)' })
  @ApiTooManyRequestsResponse({ description: 'Rate limited (max 3/hour or resend cooldown)' })
  async sendOtp(@Body() dto: SendOtpDto): Promise<SendOtpResponseDto> {
    return this.onboardingService.sendOtp(dto);
  }

  @Post('verify')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify 6-digit OTP code',
    description:
      'Validates the entered code against the challenge. Returns a scoped onboardingToken (30 mins TTL) unlocking KYC and device registration.',
  })
  @ApiOkResponse({
    description: 'OTP verified successfully. Returns onboardingToken.',
    type: VerifyOtpResponseDto,
  })
  @ApiUnprocessableEntityResponse({ description: 'Invalid or expired OTP code' })
  @ApiTooManyRequestsResponse({ description: 'Phone locked after 3 consecutive wrong attempts' })
  async verifyOtp(@Body() dto: VerifyOtpDto): Promise<VerifyOtpResponseDto> {
    return this.onboardingService.verifyOtp(dto);
  }
}
