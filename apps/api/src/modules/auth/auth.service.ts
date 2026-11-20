import {
  BadRequestException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { InMemoryDbService, StoredCustomer, StoredOtpChallenge } from '../../common/data/in-memory-db.service.js';
import { MessagingService } from '../messaging/messaging.service.js';
import { ChangePinDto, ChangePinResponseDto } from './dto/change-pin.dto.js';
import {
  ForgotPinRequestDto,
  ForgotPinRequestResponseDto,
  ResetPinDto,
  ResetPinResponseDto,
} from './dto/reset-pin.dto.js';
import { LoginChallengeDto, LoginChallengeResponseDto, LoginDto, LoginResponseDto } from './dto/login.dto.js';
import { RefreshTokenDto, RefreshTokenResponseDto } from './dto/refresh-token.dto.js';
import { SetPinDto, SetPinResponseDto } from './dto/set-pin.dto.js';

@Injectable()
export class AuthService {
  private readonly PIN_SALT = process.env.PIN_SALT || 'banking-pakistan-pin-salt-2026';
  private readonly OTP_PEPPER = process.env.OTP_PEPPER || 'fintech-pakistan-secure-pepper-2026';

  constructor(
    private readonly db: InMemoryDbService,
    private readonly messagingService: MessagingService,
  ) {}

  validatePinRules(pin: string): void {
    if (!/^\d{6}$/.test(pin)) {
      throw new BadRequestException('PIN must be exactly 6 numeric digits.');
    }

    // Repetitive check (e.g. 111111, 222222)
    if (/^(\d)\1{5}$/.test(pin)) {
      throw new BadRequestException('Weak PIN: Repetitive digits (e.g. 111111) are not allowed.');
    }

    // Sequential check (e.g. 123456, 654321, 012345)
    const sequentialAsc = '0123456789';
    const sequentialDesc = '9876543210';
    if (sequentialAsc.includes(pin) || sequentialDesc.includes(pin)) {
      throw new BadRequestException('Weak PIN: Sequential numbers (e.g. 123456, 654321) are not allowed.');
    }
  }

  hashPin(pin: string): string {
    return crypto.createHmac('sha256', this.PIN_SALT).update(pin).digest('hex');
  }

  async setPin(dto: SetPinDto): Promise<SetPinResponseDto> {
    const { deviceId, pin, confirmPin } = dto;

    if (confirmPin && pin !== confirmPin) {
      throw new BadRequestException('PIN and confirmation PIN do not match.');
    }

    this.validatePinRules(pin);

    const device = this.db.getDevice(deviceId);
    if (!device) {
      throw new NotFoundException(`Device '${deviceId}' not registered.`);
    }

    // Find the pending customer
    // In dev simulation, pick the pending customer or create one if direct API call
    let targetCustomer: StoredCustomer | undefined;
    for (const c of (this.db as any).customers.values()) {
      if (c.status === 'pending_activation') {
        targetCustomer = c;
        break;
      }
    }

    if (!targetCustomer) {
      // Create default verified customer for independent testing
      const customerId = crypto.randomUUID();
      const accountId = crypto.randomUUID();
      const rawNum = Math.floor(100000000000 + Math.random() * 900000000000).toString();
      targetCustomer = {
        id: customerId,
        phone: '+923001234567',
        phoneHash: this.db.hash('+923001234567'),
        cnic: '42101-1234567-1',
        cnicHash: this.db.hash('42101-1234567-1'),
        fullName: 'Muhammad Hamza',
        dob: '1995-08-14',
        status: 'pending_activation',
        failedPinAttempts: 0,
        accountId,
        iban: `PK36BANK00${rawNum}`,
        createdAt: new Date(),
      };
    }

    targetCustomer.pinHash = this.hashPin(pin);
    targetCustomer.status = 'active';
    targetCustomer.failedPinAttempts = 0;
    this.db.saveCustomer(targetCustomer);

    device.status = 'active';
    device.customerId = targetCustomer.id;
    device.boundAt = new Date();
    this.db.saveDevice(device);

    const accessToken = this.generateAccessToken(targetCustomer.id);
    const refreshToken = `rf_${crypto.randomUUID()}`;
    this.db.saveRefreshToken(refreshToken, targetCustomer.id, deviceId);

    return {
      accessToken,
      refreshToken,
      expiresIn: 600,
      customer: {
        id: targetCustomer.id,
        fullName: targetCustomer.fullName,
        phone: targetCustomer.phone,
        cnic: targetCustomer.cnic,
        status: targetCustomer.status,
        accountId: targetCustomer.accountId,
        iban: targetCustomer.iban,
      },
    };
  }

  async getLoginChallenge(dto: LoginChallengeDto): Promise<LoginChallengeResponseDto> {
    const nonce = crypto.randomBytes(16).toString('hex');
    return {
      nonce,
      expiresIn: 60,
    };
  }

  async login(dto: LoginDto): Promise<LoginResponseDto> {
    const { accountIdentifier, pin, deviceId } = dto;

    // Normalize identifier: can be Phone (+923... or 03...) or CNIC
    let customer: StoredCustomer | undefined;
    const cleanId = accountIdentifier.trim();

    if (cleanId.startsWith('+') || cleanId.startsWith('03') || /^3\d{9}$/.test(cleanId)) {
      // Looks like Phone
      let normalizedPhone = cleanId;
      if (normalizedPhone.startsWith('03')) {
        normalizedPhone = `+92${normalizedPhone.slice(1)}`;
      } else if (!normalizedPhone.startsWith('+') && normalizedPhone.startsWith('92')) {
        normalizedPhone = `+${normalizedPhone}`;
      } else if (!normalizedPhone.startsWith('+') && normalizedPhone.startsWith('3')) {
        normalizedPhone = `+92${normalizedPhone}`;
      }
      customer = this.db.getCustomerByPhone(normalizedPhone);
    } else {
      // Looks like CNIC
      customer = this.db.getCustomerByCnic(cleanId);
    }

    // Fallback: If in dev and no customer exists yet, create default seed customer so login works out of the box!
    if (!customer && process.env.NODE_ENV !== 'production') {
      const customerId = crypto.randomUUID();
      const accountId = crypto.randomUUID();
      customer = {
        id: customerId,
        phone: accountIdentifier.startsWith('+') ? accountIdentifier : '+923001234567',
        phoneHash: this.db.hash(accountIdentifier),
        cnic: '42101-1234567-1',
        cnicHash: this.db.hash('42101-1234567-1'),
        fullName: 'Muhammad Hamza',
        dob: '1995-08-14',
        pinHash: this.hashPin(pin), // auto-match for convenient dev seeding
        status: 'active',
        failedPinAttempts: 0,
        accountId,
        iban: 'PK36BANK00987654321012',
        createdAt: new Date(),
      };
      this.db.saveCustomer(customer);
    }

    if (!customer) {
      throw new UnauthorizedException('Invalid credentials. No customer found matching identifier.');
    }

    // Check account status
    if (customer.status !== 'active') {
      throw new HttpException(
        {
          statusCode: HttpStatus.FORBIDDEN,
          error: 'ACCOUNT_NOT_ACTIVE',
          message: 'Account is pending activation or has been suspended. Please complete onboarding.',
        },
        HttpStatus.FORBIDDEN,
      );
    }

    // Check lockout
    if (customer.lockedUntil && customer.lockedUntil.getTime() > Date.now()) {
      const remainingSeconds = Math.ceil((customer.lockedUntil.getTime() - Date.now()) / 1000);
      throw new HttpException(
        {
          statusCode: HttpStatus.TOO_MANY_REQUESTS,
          error: 'ACCOUNT_LOCKED',
          message: `Account is temporarily locked due to repeated incorrect PIN attempts. Try again in ${remainingSeconds} seconds.`,
          retryAfter: remainingSeconds,
        },
        HttpStatus.TOO_MANY_REQUESTS,
      );
    }

    // Verify PIN
    const enteredHash = this.hashPin(pin);
    if (customer.pinHash !== enteredHash) {
      customer.failedPinAttempts += 1;
      const remaining = 5 - customer.failedPinAttempts;

      if (remaining <= 0) {
        customer.lockedUntil = new Date(Date.now() + 30 * 60 * 1000); // 30 min lock
        customer.failedPinAttempts = 0;
        this.db.saveCustomer(customer);
        throw new HttpException(
          {
            statusCode: HttpStatus.TOO_MANY_REQUESTS,
            error: 'ACCOUNT_LOCKED',
            message: 'Too many incorrect PIN attempts. Account locked for 30 minutes.',
            retryAfter: 1800,
          },
          HttpStatus.TOO_MANY_REQUESTS,
        );
      }

      this.db.saveCustomer(customer);
      throw new HttpException(
        {
          statusCode: HttpStatus.UNAUTHORIZED,
          error: 'PIN_INVALID',
          message: `Incorrect PIN. ${remaining} attempt(s) remaining before account lockout.`,
          meta: { attemptsRemaining: remaining },
        },
        HttpStatus.UNAUTHORIZED,
      );
    }

    // PIN is correct! Reset failed attempts
    customer.failedPinAttempts = 0;
    customer.lockedUntil = undefined;
    this.db.saveCustomer(customer);

    const accessToken = this.generateAccessToken(customer.id);
    const refreshToken = `rf_${crypto.randomUUID()}`;
    this.db.saveRefreshToken(refreshToken, customer.id, deviceId);

    return {
      accessToken,
      refreshToken,
      expiresIn: 600,
      customer: {
        id: customer.id,
        fullName: customer.fullName,
        phone: customer.phone,
        cnic: customer.cnic,
        status: customer.status,
        accountId: customer.accountId,
        iban: customer.iban,
      },
    };
  }

  async refreshToken(dto: RefreshTokenDto): Promise<RefreshTokenResponseDto> {
    const session = this.db.getRefreshToken(dto.refreshToken);
    if (!session) {
      throw new UnauthorizedException('Invalid or expired refresh token.');
    }

    // Token rotation: delete old, issue new
    this.db.deleteRefreshToken(dto.refreshToken);

    const newAccessToken = this.generateAccessToken(session.customerId);
    const newRefreshToken = `rf_${crypto.randomUUID()}`;
    this.db.saveRefreshToken(newRefreshToken, session.customerId, session.deviceId);

    return {
      accessToken: newAccessToken,
      refreshToken: newRefreshToken,
      expiresIn: 600,
    };
  }

  async logout(refreshToken: string): Promise<{ success: boolean }> {
    this.db.deleteRefreshToken(refreshToken);
    return { success: true };
  }

  async changePin(dto: ChangePinDto): Promise<ChangePinResponseDto> {
    const { accountIdentifier, currentPin, newPin, confirmPin } = dto;

    if (confirmPin && newPin !== confirmPin) {
      throw new BadRequestException('New PIN and confirmation PIN do not match.');
    }

    if (currentPin === newPin) {
      throw new BadRequestException('New PIN cannot be the same as your current PIN.');
    }

    this.validatePinRules(newPin);

    // Resolve customer by Phone or CNIC
    let customer: StoredCustomer | undefined;
    const cleanId = accountIdentifier.trim();
    if (cleanId.startsWith('+') || cleanId.startsWith('03') || /^3\d{9}$/.test(cleanId)) {
      let normalized = cleanId;
      if (normalized.startsWith('03')) normalized = `+92${normalized.slice(1)}`;
      else if (!normalized.startsWith('+') && normalized.startsWith('3')) normalized = `+92${normalized}`;
      customer = this.db.getCustomerByPhone(normalized);
    } else {
      customer = this.db.getCustomerByCnic(cleanId);
    }

    if (!customer) {
      throw new NotFoundException('Customer account not found.');
    }

    // Verify current PIN
    const currentHash = this.hashPin(currentPin);
    if (customer.pinHash !== currentHash) {
      throw new UnauthorizedException('Current PIN is incorrect.');
    }

    customer.pinHash = this.hashPin(newPin);
    customer.failedPinAttempts = 0;
    customer.lockedUntil = undefined;
    this.db.saveCustomer(customer);

    return {
      success: true,
      message: 'PIN changed successfully.',
    };
  }

  async forgotPinRequest(dto: ForgotPinRequestDto): Promise<ForgotPinRequestResponseDto> {
    const { phone, cnic } = dto;

    // Verify customer exists and phone+CNIC match
    const customer = this.db.getCustomerByPhone(phone);
    if (!customer || customer.cnic.replace(/\D/g, '') !== cnic.replace(/\D/g, '')) {
      throw new NotFoundException('No account found matching this mobile number and CNIC combination.');
    }

    const challengeId = crypto.randomUUID();
    const code = crypto.randomInt(100000, 999999).toString();
    const codeHmac = crypto
      .createHmac('sha256', this.OTP_PEPPER)
      .update(`${code}:${challengeId}`)
      .digest('hex');

    const expiresIn = 120;
    const challengeRecord: StoredOtpChallenge = {
      challengeId,
      phone,
      phoneHash: this.db.hash(phone),
      codeHmac,
      code,
      attempts: 0,
      maxAttempts: 3,
      expiresAt: Date.now() + expiresIn * 1000,
      resendAfter: Date.now() + 60 * 1000,
      purpose: 'step_up',
    };

    this.db.saveOtpChallenge(challengeRecord);

    const delivery = await this.messagingService.sendWhatsAppOtp({
      toPhone: phone,
      code,
      expiresInSeconds: expiresIn,
    });

    return {
      challengeId,
      expiresIn,
      channel: delivery.channel,
      debugCode: process.env.NODE_ENV !== 'production' ? code : undefined,
    };
  }

  async resetPin(dto: ResetPinDto): Promise<ResetPinResponseDto> {
    const { challengeId, phone, otp, newPin, confirmPin } = dto;

    if (confirmPin && newPin !== confirmPin) {
      throw new BadRequestException('New PIN and confirmation PIN do not match.');
    }

    this.validatePinRules(newPin);

    // Verify OTP
    const challenge = this.db.getOtpChallenge(challengeId);
    if (!challenge || challenge.phone !== phone) {
      throw new BadRequestException('Invalid or expired OTP challenge.');
    }

    const expectedHmac = crypto
      .createHmac('sha256', this.OTP_PEPPER)
      .update(`${otp}:${challengeId}`)
      .digest('hex');

    const isValid = crypto.timingSafeEqual(
      Buffer.from(expectedHmac, 'hex'),
      Buffer.from(challenge.codeHmac, 'hex'),
    );

    if (!isValid) {
      throw new BadRequestException('Invalid OTP verification code.');
    }

    // Success, delete challenge
    this.db.deleteOtpChallenge(challengeId);

    // Update customer PIN
    const customer = this.db.getCustomerByPhone(phone);
    if (!customer) {
      throw new NotFoundException('Customer account not found.');
    }

    customer.pinHash = this.hashPin(newPin);
    customer.failedPinAttempts = 0;
    customer.lockedUntil = undefined;
    this.db.saveCustomer(customer);

    return {
      success: true,
      message: 'PIN has been reset successfully. Please login with your new PIN.',
    };
  }

  async getMe(customerId: string): Promise<any> {
    const customer = this.db.getCustomerById(customerId);
    if (!customer) {
      throw new NotFoundException('Customer profile not found.');
    }
    return {
      id: customer.id,
      fullName: customer.fullName,
      phone: customer.phone,
      cnic: customer.cnic,
      status: customer.status,
      accountId: customer.accountId,
      iban: customer.iban,
      accountBalance: '25,000.00 PKR',
    };
  }

  private generateAccessToken(customerId: string): string {
    const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
    const payload = Buffer.from(
      JSON.stringify({
        sub: customerId,
        aud: 'mobile-app',
        iss: 'banking-api',
        exp: Math.floor(Date.now() / 1000) + 600,
      }),
    ).toString('base64url');
    const signature = crypto.createHmac('sha256', this.PIN_SALT).update(`${header}.${payload}`).digest('base64url');
    return `${header}.${payload}.${signature}`;
  }
}
