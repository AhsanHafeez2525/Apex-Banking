import {
  BadRequestException,
  ConflictException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import {
  InMemoryDbService,
  StoredBeneficiary,
  StoredTitleFetch,
} from '../../common/data/in-memory-db.service.js';
import {
  BeneficiariesListResponseDto,
  BeneficiaryDto,
  CreateBeneficiaryRequestDto,
  BanksListResponseDto,
  UpdateBeneficiaryNicknameDto,
} from './dto/beneficiary.dto.js';
import {
  TitleFetchRequestDto,
  TitleFetchResponseDto,
} from './dto/title-fetch.dto.js';

@Injectable()
export class BeneficiariesService {
  constructor(private readonly inMemoryDb: InMemoryDbService) {}

  getBanks(): BanksListResponseDto {
    return { data: this.inMemoryDb.getBanks() };
  }

  async fetchTitle(dto: TitleFetchRequestDto): Promise<TitleFetchResponseDto> {
    const rawAccount = dto.accountOrRaastId.trim();

    // 1. Validation checks
    if (dto.rail === 'raast') {
      const cleanPhone = rawAccount.replace(/\D/g, '');
      if (cleanPhone.length < 10) {
        throw new BadRequestException('Invalid Raast identifier');
      }
    }

    if (dto.rail === 'ibft' && !dto.bankCode && !rawAccount.toUpperCase().startsWith('PK')) {
      throw new BadRequestException('bankCode is required for non-IBAN account numbers');
    }

    // 2. Not found / rail errors simulation
    if (rawAccount.includes('404')) {
      throw new NotFoundException('Account not found on the payment rail');
    }
    if (rawAccount.includes('504')) {
      throw new HttpException('Payment rail timed out', HttpStatus.GATEWAY_TIMEOUT);
    }

    // 3. Reject own account
    const ownAccounts = this.inMemoryDb.getAllAccounts();
    const isOwn = ownAccounts.some(
      (a) =>
        a.accountNumber === rawAccount ||
        a.fullIban.replace(/\s/g, '') === rawAccount.replace(/\s/g, '').toUpperCase(),
    );
    if (isOwn) {
      throw new UnprocessableEntityException('This is your own account. Use own-account transfer instead.');
    }

    // 4. Resolve bank and title
    let bankCode = dto.bankCode || 'HBL';
    let bankName = 'Habib Bank Limited';

    if (rawAccount.toUpperCase().startsWith('PK') && rawAccount.length >= 8) {
      const ibanCode = rawAccount.substring(4, 8).toUpperCase();
      const matched = this.inMemoryDb.getBanks().find((b) => b.code === ibanCode || b.imd.includes(ibanCode));
      if (matched) {
        bankCode = matched.code;
        bankName = matched.name;
      }
    } else if (dto.bankCode) {
      const matched = this.inMemoryDb.getBankByCode(dto.bankCode);
      if (matched) {
        bankCode = matched.code;
        bankName = matched.name;
      }
    }

    // Generate realistic title based on identifier
    let title = 'MUHAMMAD USMAN KHAN';
    if (rawAccount.includes('1234') || rawAccount.includes('fatima')) {
      title = 'FATIMA ZAHRA';
    } else if (rawAccount.includes('5678') || rawAccount.includes('ali')) {
      title = 'ALI RAZA';
    } else if (rawAccount.includes('9999') || rawAccount.includes('bilal')) {
      title = 'BILAL AHMED SIDDIQUI';
    }

    // 5. Mask identifier
    const maskedAccount = this.maskIdentifier(dto.rail, rawAccount);

    // 6. Name match comparison (TC-TRF-12)
    const nameMatch = this.computeNameMatch(dto.expectedName, title);

    const titleFetchId = `0193tf-${crypto.randomUUID().slice(0, 8)}`;
    const titleToken = `tt_${crypto.randomUUID()}`;
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000).toISOString();

    const record: StoredTitleFetch = {
      titleFetchId,
      titleToken,
      rail: dto.rail,
      accountOrRaastId: rawAccount,
      maskedAccount,
      bankCode,
      bankName,
      title,
      nameMatch,
      expiresAt,
      createdAt: new Date().toISOString(),
    };

    this.inMemoryDb.saveTitleFetch(record);

    return {
      titleFetchId,
      titleToken,
      title,
      maskedAccount,
      bank: { code: bankCode, name: bankName },
      rail: dto.rail,
      nameMatch,
      expiresAt,
      titleTokenExpiresIn: 600,
    };
  }

  listBeneficiaries(
    customerId: string = 'cust-hamza-01',
    rail?: string,
    q?: string,
  ): BeneficiariesListResponseDto {
    const list = this.inMemoryDb.getBeneficiaries(customerId, { rail, q });
    return {
      data: list.map((b) => this.mapToDto(b)),
      nextCursor: null,
    };
  }

  getBeneficiaryById(id: string): BeneficiaryDto {
    const b = this.inMemoryDb.getBeneficiaryById(id);
    if (!b) {
      throw new NotFoundException(`Beneficiary with ID ${id} not found`);
    }
    return this.mapToDto(b);
  }

  async createBeneficiary(
    dto: CreateBeneficiaryRequestDto,
    customerId: string = 'cust-hamza-01',
    challengeId?: string,
  ): Promise<BeneficiaryDto> {
    const token = dto.titleToken || dto.titleFetchId;
    if (!token) {
      throw new BadRequestException('titleToken or titleFetchId is required');
    }

    const titleFetch = this.inMemoryDb.getTitleFetch(token);
    if (!titleFetch) {
      throw new UnprocessableEntityException('Title token is invalid or has expired. Please verify account again.');
    }

    if (new Date(titleFetch.expiresAt).getTime() < Date.now()) {
      throw new UnprocessableEntityException('Title token expired. Please re-verify payee.');
    }

    // Duplicate check
    const accountHash = this.inMemoryDb.hash(titleFetch.accountOrRaastId);
    const existing = this.inMemoryDb.findBeneficiaryByAccount(customerId, titleFetch.rail, accountHash);
    if (existing) {
      throw new ConflictException({
        statusCode: 409,
        error: 'BENEFICIARY_EXISTS',
        message: 'A payee with this account already exists in your payees list.',
        meta: { beneficiaryId: existing.id },
      });
    }

    // Step-up Challenge Check (Phase 1 rule: new payee requires OTP challenge)
    const isVerified = challengeId && this.inMemoryDb.isStepUpChallengeVerified(challengeId);
    if (!isVerified) {
      const challenge = this.inMemoryDb.createStepUpChallenge('beneficiary_add');
      throw new HttpException(
        {
          statusCode: HttpStatus.PRECONDITION_REQUIRED,
          error: 'CHALLENGE_REQUIRED',
          message: 'SMS verification is required to add a new payee.',
          meta: {
            challengeId: challenge.challengeId,
            methods: ['otp'],
            maskedPhone: '0300 •••• 543',
            expiresIn: 600,
          },
        },
        HttpStatus.PRECONDITION_REQUIRED,
      );
    }

    const coolingHours = 6;
    const coolingUntil = new Date(Date.now() + coolingHours * 3600 * 1000).toISOString();

    const beneficiary: StoredBeneficiary = {
      id: `ben-${crypto.randomUUID().slice(0, 8)}`,
      customerId,
      rail: titleFetch.rail,
      accountOrRaastId: titleFetch.accountOrRaastId,
      accountHash,
      maskedAccount: titleFetch.maskedAccount,
      bankCode: titleFetch.bankCode,
      bankName: titleFetch.bankName,
      title: titleFetch.title,
      nickname: dto.nickname.trim(),
      status: 'cooling',
      coolingUntil,
      coolingLimit: { amount: '25000.00', currency: 'PKR' },
      lastUsedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };

    this.inMemoryDb.saveBeneficiary(beneficiary);

    return this.mapToDto(beneficiary);
  }

  updateNickname(id: string, dto: UpdateBeneficiaryNicknameDto): BeneficiaryDto {
    const updated = this.inMemoryDb.updateBeneficiaryNickname(id, dto.nickname);
    if (!updated) {
      throw new NotFoundException(`Beneficiary with ID ${id} not found`);
    }
    return this.mapToDto(updated);
  }

  deleteBeneficiary(id: string): void {
    const ok = this.inMemoryDb.deleteBeneficiary(id);
    if (!ok) {
      throw new NotFoundException(`Beneficiary with ID ${id} not found`);
    }
  }

  verifyChallenge(challengeId: string, code: string): { status: string; challengeId: string } {
    const res = this.inMemoryDb.verifyStepUpChallenge(challengeId, code);
    if (!res.valid) {
      if (res.error === 'CHALLENGE_EXPIRED') {
        throw new HttpException('Challenge has expired. Please try again.', HttpStatus.GONE);
      }
      if (res.error === 'CHALLENGE_LOCKED') {
        throw new HttpException('Too many incorrect attempts. Challenge locked.', HttpStatus.FORBIDDEN);
      }
      throw new BadRequestException('Invalid OTP code. Please check and try again.');
    }
    return { status: 'approved', challengeId };
  }

  // --- Helpers ---
  private maskIdentifier(rail: string, identifier: string): string {
    const clean = identifier.replace(/\s+/g, '');
    if (rail === 'raast') {
      if (clean.length === 11) {
        return `${clean.slice(0, 4)} •••• ${clean.slice(-3)}`;
      }
      return `${clean.slice(0, 4)} •••• ${clean.slice(-4)}`;
    }
    if (clean.startsWith('PK')) {
      return `${clean.slice(0, 4)} •••• •••• ${clean.slice(-4)}`;
    }
    return `•••• ${clean.slice(-4)}`;
  }

  private computeNameMatch(
    expected?: string,
    actual?: string,
  ): 'match' | 'partial' | 'mismatch' | 'not_checked' {
    if (!expected || !expected.trim() || !actual) return 'not_checked';

    const normExp = this.normalizeName(expected);
    const normAct = this.normalizeName(actual);

    if (normExp === normAct) return 'match';

    const expTokens = normExp.split(' ').filter(Boolean);
    const actTokens = normAct.split(' ').filter(Boolean);

    const matches = expTokens.filter((t) => actTokens.some((a) => a.includes(t) || t.includes(a)));
    if (matches.length === expTokens.length || matches.length === actTokens.length) {
      return 'match';
    }
    if (matches.length > 0) {
      return 'partial';
    }
    return 'mismatch';
  }

  private normalizeName(name: string): string {
    return name
      .toLowerCase()
      .replace(/[.,\/#!$%\^&\*;:{}=\-_`~()]/g, '')
      .replace(/\b(mr|mrs|ms|dr|muhammad|mohammad|md|khan|syed)\b/g, '')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private mapToDto(b: StoredBeneficiary): BeneficiaryDto {
    const now = Date.now();
    let status: 'cooling' | 'active' = b.status;
    if (b.status === 'cooling' && b.coolingUntil && new Date(b.coolingUntil).getTime() <= now) {
      status = 'active';
    }

    return {
      id: b.id,
      rail: b.rail,
      nickname: b.nickname,
      title: b.title,
      bankCode: b.bankCode,
      bankName: b.bankName,
      maskedAccount: b.maskedAccount,
      status,
      coolingUntil: status === 'cooling' ? b.coolingUntil : undefined,
      coolingLimit: status === 'cooling' ? b.coolingLimit : undefined,
      lastUsedAt: b.lastUsedAt,
      createdAt: b.createdAt,
    };
  }
}
