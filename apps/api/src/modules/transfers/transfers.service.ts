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
  StoredTransfer,
} from '../../common/data/in-memory-db.service.js';
import {
  CreateTransferDto,
  TransferQuoteRequestDto,
  TransferQuoteResponseDto,
} from './dto/transfer-quote.dto.js';
import {
  LimitsResponseDto,
  RailsResponseDto,
  ReceiptResponseDto,
  TransferResponseDto,
} from './dto/transfer-response.dto.js';

@Injectable()
export class TransfersService {
  constructor(private readonly inMemoryDb: InMemoryDbService) {}

  getRails(): RailsResponseDto {
    return {
      rails: [
        {
          rail: 'raast',
          name: 'Raast (instant, any bank)',
          enabled: true,
          fee: '0.00',
          speed: 'Instant',
        },
        {
          rail: 'intra',
          name: 'To an Apex account',
          enabled: true,
          fee: '0.00',
          speed: 'Instant',
        },
        {
          rail: 'ibft',
          name: '1LINK IBFT',
          enabled: true,
          fee: '0.00',
          speed: 'Usually instant',
        },
        {
          rail: 'own',
          name: 'Between my accounts',
          enabled: true,
          fee: '0.00',
          speed: 'Instant',
        },
      ],
      purposeCodes: [
        { code: '0350', label: 'Family support', display: '0350 - Family support' },
        { code: '0351', label: 'Education fee', display: '0351 - Education fee' },
        { code: '0352', label: 'Medical expenses', display: '0352 - Medical expenses' },
        { code: '0353', label: 'Rent / Living expenses', display: '0353 - Rent / Living expenses' },
        { code: '0354', label: 'Goods & Services', display: '0354 - Goods & Services' },
        { code: '0399', label: 'Other / Personal transfer', display: '0399 - Other / Personal transfer' },
      ],
    };
  }

  getLimits(customerId: string = 'cust-hamza-01'): LimitsResponseDto {
    const limits = this.inMemoryDb.getLimits(customerId);
    return {
      daily: {
        total: limits.dailyLimitTotal,
        used: limits.dailyLimitUsed,
        remaining: limits.dailyLimitRemaining,
        currency: limits.currency,
      },
      perTransaction: {
        total: limits.perTxLimit,
        used: '0.00',
        remaining: limits.perTxLimit,
        currency: limits.currency,
      },
      coolingOff: {
        total: limits.coolingOffLimit,
        used: '0.00',
        remaining: limits.coolingOffLimit,
        currency: limits.currency,
      },
      otpChallengeThreshold: limits.otpThreshold,
    };
  }

  quoteTransfer(
    dto: TransferQuoteRequestDto,
    customerId: string = 'cust-hamza-01',
  ): TransferQuoteResponseDto {
    const limits = this.inMemoryDb.getLimits(customerId);
    const amountNum = parseFloat(dto.amount.amount);
    const feeNum = 0.0;
    const totalDebitNum = amountNum + feeNum;

    let coolingOffApplied = false;
    let maxAllowedAmount: string | undefined = undefined;

    if (dto.beneficiaryId) {
      const b = this.inMemoryDb.getBeneficiaryById(dto.beneficiaryId);
      if (b && b.status === 'cooling') {
        coolingOffApplied = true;
        maxAllowedAmount = b.coolingLimit?.amount || '25000.00';
      }
    }

    const requiresOtp = amountNum >= parseFloat(limits.otpThreshold);
    const remainingDaily = (parseFloat(limits.dailyLimitRemaining) - totalDebitNum).toFixed(2);

    return {
      amount: dto.amount,
      fee: { amount: feeNum.toFixed(2), currency: dto.amount.currency },
      totalDebit: { amount: totalDebitNum.toFixed(2), currency: dto.amount.currency },
      remainingDailyLimit: Math.max(0, parseFloat(remainingDaily)).toFixed(2),
      requiresOtpChallenge: requiresOtp,
      coolingOffApplied,
      maxAllowedAmount,
    };
  }

  async createTransfer(
    dto: CreateTransferDto,
    customerId: string = 'cust-hamza-01',
    idempotencyKey?: string,
    challengeId?: string,
  ): Promise<TransferResponseDto> {
    const idemKey = idempotencyKey || crypto.randomUUID();
    const requestHash = this.inMemoryDb.hash(JSON.stringify(dto));

    // 1. Idempotency Check (CLAUDE.md Rule 3 / Backend 08 §8)
    const existingIdem = this.inMemoryDb.getIdempotencyRecord(idemKey, customerId);
    if (existingIdem) {
      if (existingIdem.requestHash === requestHash) {
        return existingIdem.response;
      }
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        error: 'IDEMPOTENCY_CONFLICT',
        message: 'A transfer with this Idempotency-Key already exists with a different request payload.',
      });
    }

    // 2. Validate From Account
    const fromAccount = this.inMemoryDb.getAccountById(dto.fromAccountId);
    if (!fromAccount || fromAccount.customerId !== customerId) {
      throw new NotFoundException('Source account not found');
    }
    if (fromAccount.outgoingBlocked) {
      throw new HttpException('Source account is restricted from outgoing transfers', HttpStatus.FORBIDDEN);
    }

    const amountNum = parseFloat(dto.amount.amount);
    if (isNaN(amountNum) || amountNum <= 0) {
      throw new BadRequestException('Transfer amount must be greater than zero');
    }

    const feeNum = 0.0;
    const totalDebitNum = amountNum + feeNum;
    const availableBalanceNum = parseFloat(fromAccount.availableBalance);

    if (totalDebitNum > availableBalanceNum) {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'INSUFFICIENT_FUNDS',
        message: `Insufficient funds. Available balance is Rs ${fromAccount.availableBalance}`,
      });
    }

    // 3. Limits Verification
    const limits = this.inMemoryDb.getLimits(customerId);
    const dailyRemaining = parseFloat(limits.dailyLimitRemaining);
    if (totalDebitNum > dailyRemaining) {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'LIMIT_EXCEEDED',
        message: `Transfer exceeds remaining daily limit of Rs ${limits.dailyLimitRemaining}`,
        meta: { remaining: limits.dailyLimitRemaining, period: 'daily' },
      });
    }

    // 4. Counterparty Verification & Cooling-Off Check (TRF-7 / TC-TRF-11)
    let counterpartyTitle = 'APEX CUSTOMER';
    let counterpartyBank = 'Apex Bank';
    let counterpartyMasked = '•••• 0000';

    if (dto.rail === 'own') {
      if (!dto.toAccountId) {
        throw new BadRequestException('toAccountId is required for own-account transfers');
      }
      if (dto.toAccountId === dto.fromAccountId) {
        throw new BadRequestException('Source and destination accounts must be different');
      }
      const toAccount = this.inMemoryDb.getAccountById(dto.toAccountId);
      if (!toAccount) throw new NotFoundException('Destination account not found');
      counterpartyTitle = toAccount.name;
      counterpartyBank = 'Apex Bank';
      counterpartyMasked = toAccount.maskedIban;
    } else {
      if (!dto.beneficiaryId) {
        throw new BadRequestException(`beneficiaryId is required for rail ${dto.rail}`);
      }
      const beneficiary = this.inMemoryDb.getBeneficiaryById(dto.beneficiaryId);
      if (!beneficiary) {
        throw new NotFoundException('Beneficiary not found in your payees list');
      }

      // Cooling-off check
      if (beneficiary.status === 'cooling') {
        const coolingMax = parseFloat(beneficiary.coolingLimit?.amount || '25000.00');
        if (amountNum > coolingMax) {
          throw new UnprocessableEntityException({
            statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
            error: 'BENEFICIARY_COOLING_OFF',
            message: `New payee cooling-off limit in effect. You can send up to Rs ${coolingMax.toFixed(2)} until ${beneficiary.coolingUntil}.`,
            meta: {
              coolingUntil: beneficiary.coolingUntil,
              maxAmount: coolingMax.toFixed(2),
            },
          });
        }
      }

      counterpartyTitle = beneficiary.title;
      counterpartyBank = beneficiary.bankName || 'Interbank Rail';
      counterpartyMasked = beneficiary.maskedAccount;
    }

    // 5. High-Value Step-Up OTP Challenge (TRF-6 / DI-15 / TC-TRF-10)
    const otpThresholdNum = parseFloat(limits.otpThreshold);
    if (amountNum >= otpThresholdNum) {
      const isVerified = challengeId && this.inMemoryDb.isStepUpChallengeVerified(challengeId);
      if (!isVerified) {
        const challenge = this.inMemoryDb.createStepUpChallenge('transfer_step_up');
        throw new HttpException(
          {
            statusCode: HttpStatus.PRECONDITION_REQUIRED,
            error: 'CHALLENGE_REQUIRED',
            message: 'SMS verification is required for transfers above Rs 100,000.',
            meta: {
              challengeId: challenge.challengeId,
              methods: ['otp'],
              maskedPhone: '0300 •••• 543',
              threshold: limits.otpThreshold,
            },
          },
          HttpStatus.PRECONDITION_REQUIRED,
        );
      }
    }

    // 6. Rail Adapter Outcome Determination (Deterministic Test Suffixes, Backend 08 §7)
    const amountStr = dto.amount.amount;
    let status: 'completed' | 'pending' | 'failed' = 'completed';
    let failureCode: string | undefined = undefined;
    let statusNote: string | undefined = undefined;

    if (amountStr.endsWith('.01')) {
      status = 'failed';
      failureCode = 'RAIL_REJECTED';
    } else if (amountStr.endsWith('.02')) {
      status = 'pending';
      statusNote = 'PENDING_CONFIRMATION';
    }

    // 7. Ledger Execution (Double-Entry Balance Updates)
    if (status !== 'failed') {
      fromAccount.availableBalance = (availableBalanceNum - totalDebitNum).toFixed(2);
      fromAccount.ledgerBalance = (parseFloat(fromAccount.ledgerBalance) - totalDebitNum).toFixed(2);
      this.inMemoryDb.saveAccount(fromAccount);

      if (dto.rail === 'own' && dto.toAccountId) {
        const toAccount = this.inMemoryDb.getAccountById(dto.toAccountId);
        if (toAccount) {
          toAccount.availableBalance = (parseFloat(toAccount.availableBalance) + amountNum).toFixed(2);
          toAccount.ledgerBalance = (parseFloat(toAccount.ledgerBalance) + amountNum).toFixed(2);
          this.inMemoryDb.saveAccount(toAccount);
        }
      }

      this.inMemoryDb.consumeDailyLimit(customerId, totalDebitNum);

      if (dto.beneficiaryId) {
        this.inMemoryDb.markBeneficiaryUsed(dto.beneficiaryId);
      }
    }

    // 8. Record Transfer
    const transferId = `trf-${crypto.randomUUID().slice(0, 8)}`;
    const networkRef = `RRN602${Math.floor(100000000 + Math.random() * 900000000)}`;
    const stan = `${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = new Date().toISOString();
    const completedAt = status === 'completed' ? new Date().toISOString() : undefined;

    const purposeCodes = this.getRails().purposeCodes;
    const purposeItem = purposeCodes.find((p) => p.code === dto.purposeCode);
    const purposeLabel = purposeItem ? purposeItem.display : dto.purposeCode;

    const transfer: StoredTransfer = {
      id: transferId,
      customerId,
      fromAccountId: dto.fromAccountId,
      rail: dto.rail,
      amount: dto.amount,
      fee: { amount: feeNum.toFixed(2), currency: dto.amount.currency },
      totalDebit: { amount: totalDebitNum.toFixed(2), currency: dto.amount.currency },
      status,
      beneficiaryId: dto.beneficiaryId,
      toAccountId: dto.toAccountId,
      counterparty: {
        title: counterpartyTitle,
        bankName: counterpartyBank,
        maskedAccount: counterpartyMasked,
      },
      purposeCode: dto.purposeCode,
      purposeLabel,
      note: dto.note,
      networkRef,
      stan,
      failureCode,
      statusNote,
      idempotencyKey: idemKey,
      requestHash,
      createdAt,
      completedAt,
    };

    this.inMemoryDb.saveTransfer(transfer);

    const response: TransferResponseDto = {
      id: transfer.id,
      status: transfer.status,
      rail: transfer.rail,
      amount: transfer.amount,
      fee: transfer.fee,
      totalDebit: transfer.totalDebit,
      counterparty: transfer.counterparty,
      networkRef: transfer.networkRef,
      stan: transfer.stan,
      failureCode: transfer.failureCode,
      statusNote: transfer.statusNote,
      createdAt: transfer.createdAt,
      completedAt: transfer.completedAt,
    };

    this.inMemoryDb.saveIdempotencyRecord(idemKey, customerId, requestHash, response);

    return response;
  }

  getTransferById(id: string, customerId: string = 'cust-hamza-01'): TransferResponseDto {
    const t = this.inMemoryDb.getTransferById(id);
    if (!t || t.customerId !== customerId) {
      throw new NotFoundException(`Transfer with ID ${id} not found`);
    }
    return {
      id: t.id,
      status: t.status,
      rail: t.rail,
      amount: t.amount,
      fee: t.fee,
      totalDebit: t.totalDebit,
      counterparty: t.counterparty,
      networkRef: t.networkRef,
      stan: t.stan,
      failureCode: t.failureCode,
      statusNote: t.statusNote,
      createdAt: t.createdAt,
      completedAt: t.completedAt,
    };
  }

  getTransferByIdempotencyKey(
    key: string,
    customerId: string = 'cust-hamza-01',
  ): { data: TransferResponseDto[] } {
    const t = this.inMemoryDb.getTransferByIdempotencyKey(customerId, key);
    if (!t) return { data: [] };
    return {
      data: [
        {
          id: t.id,
          status: t.status,
          rail: t.rail,
          amount: t.amount,
          fee: t.fee,
          totalDebit: t.totalDebit,
          counterparty: t.counterparty,
          networkRef: t.networkRef,
          stan: t.stan,
          failureCode: t.failureCode,
          statusNote: t.statusNote,
          createdAt: t.createdAt,
          completedAt: t.completedAt,
        },
      ],
    };
  }

  getReceipt(id: string, customerId: string = 'cust-hamza-01'): ReceiptResponseDto {
    const t = this.inMemoryDb.getTransferById(id);
    if (!t || t.customerId !== customerId) {
      throw new NotFoundException(`Transfer with ID ${id} not found`);
    }

    const fromAccount = this.inMemoryDb.getAccountById(t.fromAccountId);
    const fromMasked = fromAccount ? fromAccount.maskedIban : 'PK36 •••• •••• 6702';

    return {
      paymentId: t.id,
      status: t.status,
      amount: t.amount,
      fee: t.fee,
      totalDebit: t.totalDebit,
      from: {
        name: 'HAMZA TARIQ',
        maskedAccount: fromMasked,
      },
      to: t.counterparty,
      rail: t.rail,
      networkRef: t.networkRef,
      stan: t.stan,
      purpose: t.purposeLabel || t.purposeCode,
      note: t.note,
      createdAt: t.createdAt,
      completedAt: t.completedAt,
      statusNote: t.statusNote || null,
      failureCode: t.failureCode || null,
    };
  }
}
