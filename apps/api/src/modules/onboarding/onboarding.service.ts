import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  Logger,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { InMemoryDbService, StoredOtpChallenge, StoredOnboardingSession } from '../../common/data/in-memory-db.service.js';
import { MessagingService } from '../messaging/messaging.service.js';
import { SendOtpDto, SendOtpResponseDto } from './dto/send-otp.dto.js';
import { VerifyOtpDto, VerifyOtpResponseDto } from './dto/verify-otp.dto.js';

@Injectable()
export class OnboardingService {
  private readonly logger = new Logger(OnboardingService.name);
  private readonly OTP_PEPPER = process.env.OTP_PEPPER || 'fintech-pakistan-secure-pepper-2026';

  constructor(
    private readonly db: InMemoryDbService,
    private readonly messagingService: MessagingService,
  ) {}

  async sendOtp(dto: SendOtpDto): Promise<SendOtpResponseDto> {
    const { phone, purpose = 'onboarding', consents, challengeId } = dto;

    // 1. Check if phone is locked
    const lockStatus = this.db.isPhoneLocked(phone);
    if (lockStatus.locked) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'OTP_LOCKED',
          message: `Phone number is temporarily locked due to too many failed attempts. Try again in ${lockStatus.retryAfterSeconds} seconds.`,
          retryAfter: lockStatus.retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // 2. Check rate limit: max 3 sends per hour
    const recentSends = this.db.getRecentSendCount(phone);
    if (recentSends >= 3) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'RATE_LIMITED',
          message: 'Maximum 3 OTP requests allowed per hour. Please wait before requesting again.',
          retryAfter: 3600,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // 3. If resend for an existing challenge, check 60s cooldown
    if (challengeId) {
      const existing = this.db.getOtpChallenge(challengeId);
      if (existing && Date.now() < existing.resendAfter) {
        const remainingGap = Math.ceil((existing.resendAfter - Date.now()) / 1000);
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            error: 'RATE_LIMITED',
            message: `Please wait ${remainingGap} seconds before requesting another code.`,
            retryAfter: remainingGap,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }
    }

    // 4. Generate cryptographically secure 6-digit OTP
    const code = crypto.randomInt(100000, 999999).toString();
    const newChallengeId = challengeId || crypto.randomUUID();
    const codeHmac = crypto
      .createHmac('sha256', this.OTP_PEPPER)
      .update(`${code}:${newChallengeId}`)
      .digest('hex');

    const expiresIn = 120; // 2 minutes
    const resendAfter = 60; // 60 seconds

    const challengeRecord: StoredOtpChallenge = {
      challengeId: newChallengeId,
      phone,
      phoneHash: this.db.hash(phone),
      codeHmac,
      code, // Kept in memory for developer inspection
      attempts: 0,
      maxAttempts: 3,
      expiresAt: Date.now() + expiresIn * 1000,
      resendAfter: Date.now() + resendAfter * 1000,
      purpose,
      consents,
    };

    this.db.saveOtpChallenge(challengeRecord);

    // 5. Send via WhatsApp / Messaging Service
    const delivery = await this.messagingService.sendWhatsAppOtp({
      toPhone: phone,
      code,
      expiresInSeconds: expiresIn,
    });

    return {
      challengeId: newChallengeId,
      expiresIn,
      resendAfter,
      codeLength: 6,
      channel: delivery.channel,
      debugCode: process.env.NODE_ENV !== 'production' ? code : undefined,
    };
  }

  async verifyOtp(dto: VerifyOtpDto): Promise<VerifyOtpResponseDto> {
    const { challengeId, phone, code } = dto;

    // 1. Check lock
    const lockStatus = this.db.isPhoneLocked(phone);
    if (lockStatus.locked) {
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'OTP_LOCKED',
          message: `Phone number is locked. Try again in ${lockStatus.retryAfterSeconds} seconds.`,
          retryAfter: lockStatus.retryAfterSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // 2. Fetch challenge
    const challenge = this.db.getOtpChallenge(challengeId);
    if (!challenge || challenge.phone !== phone) {
      throw new HttpException(
        {
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          error: 'OTP_EXPIRED',
          message: 'The OTP challenge has expired or does not exist. Please request a new code.',
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    // 3. Check expiration
    if (Date.now() > challenge.expiresAt) {
      this.db.deleteOtpChallenge(challengeId);
      throw new HttpException(
        {
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          error: 'OTP_EXPIRED',
          message: 'The OTP code has expired. Please request a new code.',
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    // 4. Verify code via HMAC
    const expectedHmac = crypto
      .createHmac('sha256', this.OTP_PEPPER)
      .update(`${code}:${challengeId}`)
      .digest('hex');

    const isValid = crypto.timingSafeEqual(
      Buffer.from(expectedHmac, 'hex'),
      Buffer.from(challenge.codeHmac, 'hex'),
    );

    if (!isValid) {
      challenge.attempts += 1;
      const remaining = challenge.maxAttempts - challenge.attempts;

      if (remaining <= 0) {
        // 3 failed attempts: lock phone for 15 minutes
        this.db.lockPhone(phone, 900);
        this.db.deleteOtpChallenge(challengeId);
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            error: 'OTP_LOCKED',
            message: 'Too many incorrect attempts. Your phone number has been locked for 15 minutes.',
            retryAfter: 900,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      throw new HttpException(
        {
          statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
          error: 'OTP_INVALID',
          message: `Invalid verification code. You have ${remaining} attempt(s) remaining.`,
          meta: { attemptsRemaining: remaining },
        },
        HttpStatus.UNPROCESSABLE_ENTITY,
      );
    }

    // 5. Success! Consume challenge (single-use)
    this.db.deleteOtpChallenge(challengeId);

    // 6. Check if customer already has an active account
    const existingCustomer = this.db.getCustomerByPhone(phone);
    const nextDestination = existingCustomer ? 'login' : 'kyc';

    // 7. Create Onboarding Session & Token
    const sessionId = crypto.randomUUID();
    const onboardingToken = Buffer.from(
      JSON.stringify({
        sub: sessionId,
        phone,
        aud: 'onboarding',
        scope: ['kyc', 'device:bind', 'pin:set'],
        exp: Date.now() + 1800 * 1000,
      }),
    ).toString('base64url');

    const session: StoredOnboardingSession = {
      sessionId,
      phone,
      status: 'phone_verified',
      onboardingToken,
      createdAt: new Date(),
      expiresAt: new Date(Date.now() + 1800 * 1000),
      consents: challenge.consents || [],
    };

    this.db.saveOnboardingSession(session);

    return {
      onboardingToken,
      expiresIn: 1800,
      next: nextDestination,
      onboardingSessionId: sessionId,
    };
  }
}
