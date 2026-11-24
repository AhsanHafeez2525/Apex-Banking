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
  StoredBiller,
  StoredBillerCategory,
  StoredBillInquiry,
  StoredBillPayment,
  StoredSavedBiller,
  StoredTopup,
} from '../../common/data/in-memory-db.service.js';
import { BillInquiryDto, BillInquiryResponseDto } from './dto/bill-inquiry.dto.js';
import { BillPaymentResponseDto, PayBillDto } from './dto/pay-bill.dto.js';
import {
  SaveBillerDto,
  SavedBillerResponseDto,
  UpdateSavedBillerDto,
} from './dto/saved-biller.dto.js';
import { TopupDto, TopupResponseDto } from './dto/topup.dto.js';

@Injectable()
export class BillsService {
  constructor(private readonly inMemoryDb: InMemoryDbService) {}

  // --- Categories & Catalogue (BIL-1) ---
  getCategories(): StoredBillerCategory[] {
    return this.inMemoryDb.getBillerCategories();
  }

  getBillers(category?: string, query?: string): { billers: StoredBiller[]; serviceStatus: string } {
    const list = this.inMemoryDb.getBillers(category, query);
    return {
      billers: list,
      serviceStatus: 'nominal',
    };
  }

  getBillerById(id: string): StoredBiller {
    const biller = this.inMemoryDb.getBillerById(id);
    if (!biller) {
      throw new NotFoundException({
        statusCode: HttpStatus.NOT_FOUND,
        error: 'BILLER_NOT_FOUND',
        message: `Biller with id '${id}' not found.`,
      });
    }
    return biller;
  }

  // --- Bill Inquiry (BIL-2 / DI-17 / TC-BIL-01 / TC-BIL-02) ---
  inquireBill(dto: BillInquiryDto, customerId: string = 'cust-hamza-01'): BillInquiryResponseDto {
    const biller = this.getBillerById(dto.billerId);

    // Validate consumer number pattern
    const regex = new RegExp(biller.consumerNoPattern);
    const cleanConsumerNo = dto.consumerNo.replace(/[\s\-]/g, '');
    if (!regex.test(cleanConsumerNo)) {
      throw new BadRequestException({
        statusCode: HttpStatus.BAD_REQUEST,
        error: 'INVALID_CONSUMER_NO',
        message: `Consumer number does not match format for ${biller.name}. ${biller.consumerNoHint}`,
      });
    }

    // Mock test case: ending with 404 => Not Found
    if (cleanConsumerNo.endsWith('404')) {
      throw new NotFoundException({
        statusCode: HttpStatus.NOT_FOUND,
        error: 'BILL_NOT_FOUND',
        message: `Consumer number not found for ${biller.name}. Check the number on your bill.`,
      });
    }

    // Mock test case: ending with 000 => Already Paid (TC-BIL-02)
    const isAlreadyPaid = cleanConsumerNo.endsWith('000');

    // Deterministic amounts based on reference or consumer number
    let amountDueStr = '18450.00';
    let amountAfterDueStr = '19370.00';
    let customerName = 'HAMZA T*****';
    let dueDate = '2026-11-25';
    const billingMonth = '2026-10';

    if (cleanConsumerNo === '09281048194') {
      // Screen 12 reference
      amountDueStr = '18450.00';
      amountAfterDueStr = '19370.00';
      customerName = 'HAMZA TARIQ (GULBERG III)';
      dueDate = '2026-11-25';
    } else if (cleanConsumerNo === '08192038192') {
      amountDueStr = '4320.00';
      amountAfterDueStr = '4536.00';
      customerName = 'HAMZA TARIQ (GULBERG III)';
      dueDate = '2026-11-28';
    } else {
      const suffix = parseInt(cleanConsumerNo.slice(-4), 10) || 500;
      const base = suffix * 10 + 250;
      amountDueStr = base.toFixed(2);
      amountAfterDueStr = (base * 1.05).toFixed(2);
      customerName = `CUSTOMER ${cleanConsumerNo.slice(-4)}`;
    }

    // Consumer masking (DI-17): e.g. 0928••••194
    const maskedConsumer =
      cleanConsumerNo.length > 7
        ? `${cleanConsumerNo.slice(0, 4)}••••${cleanConsumerNo.slice(-3)}`
        : cleanConsumerNo;

    const inquiryRef = `inq-${crypto.randomUUID()}`;
    const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();

    const stored: StoredBillInquiry = {
      id: inquiryRef,
      customerId,
      billerId: biller.id,
      consumerNo: cleanConsumerNo,
      consumerNoMasked: maskedConsumer,
      customerName,
      aggregatorRef: `1BILL-${Math.floor(10000000 + Math.random() * 90000000)}`,
      status: isAlreadyPaid ? 'paid' : 'unpaid',
      amountDue: { amount: amountDueStr, currency: 'PKR' },
      amountAfterDue: { amount: amountAfterDueStr, currency: 'PKR' },
      dueDate,
      billingMonth,
      partialAllowed: biller.partialAllowed,
      expiresAt,
      createdAt: new Date().toISOString(),
    };

    this.inMemoryDb.saveBillInquiry(stored);

    return {
      inquiryRef: stored.id,
      biller: {
        id: biller.id,
        name: biller.name,
        fullName: biller.fullName,
        category: biller.category,
        consumerNoLabel: biller.consumerNoLabel,
      },
      consumerNo: stored.consumerNo,
      consumerNoMasked: stored.consumerNoMasked,
      customerName: stored.customerName,
      status: stored.status,
      amountDue: stored.amountDue,
      amountAfterDue: stored.amountAfterDue,
      dueDate: stored.dueDate,
      billingMonth: stored.billingMonth,
      partialAllowed: stored.partialAllowed,
      expiresAt: stored.expiresAt,
    };
  }

  // --- Pay Bill (BIL-3 / TC-BIL-03 / TC-BIL-04) ---
  payBill(
    dto: PayBillDto,
    idempotencyKey?: string,
    requestHash?: string,
    customerId: string = 'cust-hamza-01',
  ): BillPaymentResponseDto {
    // 1. Idempotency replay check
    if (idempotencyKey) {
      const existing = this.inMemoryDb.getIdempotencyRecord(idempotencyKey, customerId);
      if (existing) {
        if (requestHash && existing.requestHash !== requestHash) {
          throw new ConflictException({
            statusCode: HttpStatus.CONFLICT,
            error: 'IDEMPOTENCY_CONFLICT',
            message: 'Idempotency key was previously used with different request parameters',
          });
        }
        return existing.response;
      }
    }

    // 2. Validate inquiry
    const inquiry = this.inMemoryDb.getBillInquiry(dto.inquiryRef);
    if (!inquiry) {
      throw new NotFoundException({
        statusCode: HttpStatus.NOT_FOUND,
        error: 'INQUIRY_NOT_FOUND',
        message: 'Bill inquiry not found or has expired. Please fetch the bill again.',
      });
    }

    if (inquiry.usedPaymentId) {
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        error: 'INQUIRY_USED',
        message: 'This bill inquiry has already been paid or used.',
      });
    }

    if (new Date().getTime() > new Date(inquiry.expiresAt).getTime()) {
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        error: 'INQUIRY_EXPIRED',
        message: 'Bill inquiry has expired (valid for 15 minutes). Please fetch bill again.',
      });
    }

    if (inquiry.status === 'paid') {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'BILL_ALREADY_PAID',
        message: 'This bill is already paid.',
      });
    }

    // 3. Amount validation
    const billAmountNum = parseFloat(inquiry.amountDue.amount);
    const payAmountNum = parseFloat(dto.amount.amount);

    if (isNaN(payAmountNum) || payAmountNum <= 0) {
      throw new BadRequestException('Payment amount must be greater than zero.');
    }

    if (!inquiry.partialAllowed && Math.abs(payAmountNum - billAmountNum) > 0.01) {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'AMOUNT_MISMATCH',
        message: `Amount must match the exact bill due amount of Rs ${billAmountNum.toFixed(2)}.`,
      });
    }

    // 4. Account balance check
    const fromAccount = this.inMemoryDb.getAccountById(dto.fromAccountId);
    if (!fromAccount) {
      throw new NotFoundException('Source account not found.');
    }
    const availableBalanceNum = parseFloat(fromAccount.availableBalance);
    const feeNum = 0.0; // 1Bill utility payments are fee-free for customers
    const totalDebitNum = payAmountNum + feeNum;

    if (availableBalanceNum < totalDebitNum) {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'INSUFFICIENT_FUNDS',
        message: `Insufficient funds. Available: Rs ${availableBalanceNum.toFixed(2)}, Required: Rs ${totalDebitNum.toFixed(2)}.`,
      });
    }

    // 5. Daily limit check (shared with transfers - TC-BIL-05)
    const limits = this.inMemoryDb.getLimits(customerId);
    const limitRemainingNum = parseFloat(limits.dailyLimitRemaining);
    if (totalDebitNum > limitRemainingNum) {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'LIMIT_EXCEEDED',
        message: `Payment exceeds remaining daily limit of Rs ${limitRemainingNum.toFixed(2)}.`,
      });
    }

    // 6. Step-Up OTP Challenge for high-value payments (>= 100,000)
    const otpThreshold = parseFloat(limits.otpThreshold);
    if (payAmountNum >= otpThreshold) {
      const isVerified = dto.challengeId && this.inMemoryDb.isStepUpChallengeVerified(dto.challengeId);
      if (!isVerified) {
        const challenge = this.inMemoryDb.createStepUpChallenge('bill_step_up');
        throw new HttpException(
          {
            statusCode: HttpStatus.PRECONDITION_REQUIRED,
            error: 'CHALLENGE_REQUIRED',
            message: 'SMS verification is required for bill payments of Rs 100,000 or above.',
            challengeId: challenge.challengeId,
            maskedDestination: '+92 300 •••• 567',
          },
          HttpStatus.PRECONDITION_REQUIRED,
        );
      }
    }

    // 7. Determine status (mock timeout if consumer ends with 999 - TC-BIL-04)
    let status: 'completed' | 'pending' | 'failed' = 'completed';
    if (inquiry.consumerNo.endsWith('999')) {
      status = 'pending';
    } else if (inquiry.consumerNo.endsWith('0001')) {
      status = 'failed';
    }

    // 8. Execute ledger balance updates
    if (status !== 'failed') {
      fromAccount.availableBalance = (availableBalanceNum - totalDebitNum).toFixed(2);
      fromAccount.ledgerBalance = (parseFloat(fromAccount.ledgerBalance) - totalDebitNum).toFixed(2);
      this.inMemoryDb.saveAccount(fromAccount);

      this.inMemoryDb.consumeDailyLimit(customerId, totalDebitNum);

      // Update saved biller's last paid if it matches
      this.inMemoryDb.updateSavedBillerLastPaid(
        customerId,
        inquiry.billerId,
        inquiry.consumerNo,
        dto.amount.amount,
      );
    }

    // 9. Record payment
    const paymentId = `bp-${crypto.randomUUID().slice(0, 8)}`;
    const biller = this.getBillerById(inquiry.billerId);
    const aggregatorRef = `1BILL-${Math.floor(100000000 + Math.random() * 900000000)}`;
    const stan = `${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = new Date().toISOString();
    const completedAt = status === 'completed' ? new Date().toISOString() : undefined;

    const payment: StoredBillPayment = {
      id: paymentId,
      customerId,
      billerId: biller.id,
      inquiryRef: inquiry.id,
      fromAccountId: dto.fromAccountId,
      amount: dto.amount,
      fee: { amount: feeNum.toFixed(2), currency: dto.amount.currency },
      totalDebit: { amount: totalDebitNum.toFixed(2), currency: dto.amount.currency },
      consumerNo: inquiry.consumerNo,
      consumerNoMasked: inquiry.consumerNoMasked,
      customerName: inquiry.customerName,
      aggregatorRef,
      stan,
      status,
      idempotencyKey: idempotencyKey || paymentId,
      requestHash: requestHash || '',
      createdAt,
      completedAt,
    };

    inquiry.usedPaymentId = paymentId;
    this.inMemoryDb.saveBillInquiry(inquiry);
    this.inMemoryDb.saveBillPayment(payment);

    const response: BillPaymentResponseDto = {
      paymentId: payment.id,
      status: payment.status,
      aggregatorRef: payment.aggregatorRef,
      stan: payment.stan,
      inquiryRef: payment.inquiryRef,
      biller: {
        id: biller.id,
        name: biller.name,
        fullName: biller.fullName,
        category: biller.category,
      },
      consumerNo: payment.consumerNo,
      consumerNoMasked: payment.consumerNoMasked,
      customerName: payment.customerName,
      amount: payment.amount,
      fee: payment.fee,
      totalDebit: payment.totalDebit,
      fromAccount: {
        id: fromAccount.id,
        maskedIban: fromAccount.maskedIban,
      },
      createdAt: payment.createdAt,
      completedAt: payment.completedAt,
    };

    if (idempotencyKey) {
      this.inMemoryDb.saveIdempotencyRecord(idempotencyKey, customerId, requestHash || '', response);
    }

    return response;
  }

  // --- Payment Details & Receipt (BIL-3 / DI-16) ---
  getPaymentById(id: string, customerId: string = 'cust-hamza-01'): BillPaymentResponseDto {
    const payment = this.inMemoryDb.getBillPayment(id);
    if (!payment || payment.customerId !== customerId) {
      throw new NotFoundException({
        statusCode: HttpStatus.NOT_FOUND,
        error: 'PAYMENT_NOT_FOUND',
        message: 'Bill payment record not found.',
      });
    }

    const biller = this.getBillerById(payment.billerId);
    const fromAccount = this.inMemoryDb.getAccountById(payment.fromAccountId);

    return {
      paymentId: payment.id,
      status: payment.status,
      aggregatorRef: payment.aggregatorRef,
      stan: payment.stan,
      inquiryRef: payment.inquiryRef,
      biller: {
        id: biller.id,
        name: biller.name,
        fullName: biller.fullName,
        category: biller.category,
      },
      consumerNo: payment.consumerNo,
      consumerNoMasked: payment.consumerNoMasked,
      customerName: payment.customerName,
      amount: payment.amount,
      fee: payment.fee,
      totalDebit: payment.totalDebit,
      fromAccount: {
        id: fromAccount ? fromAccount.id : payment.fromAccountId,
        maskedIban: fromAccount ? fromAccount.maskedIban : 'PK36 SCBL •••• 6702',
      },
      createdAt: payment.createdAt,
      completedAt: payment.completedAt,
    };
  }

  getReceipt(id: string, customerId: string = 'cust-hamza-01') {
    const payment = this.getPaymentById(id, customerId);
    return {
      receiptId: `rcpt-${payment.paymentId}`,
      paymentId: payment.paymentId,
      status: payment.status,
      rail: '1LINK 1Bill',
      billerName: payment.biller.name,
      billerFullName: payment.biller.fullName,
      category: payment.biller.category,
      consumerNo: payment.consumerNo,
      consumerNoMasked: payment.consumerNoMasked,
      customerName: payment.customerName,
      amount: payment.amount,
      fee: payment.fee,
      totalDebit: payment.totalDebit,
      fromAccountMasked: payment.fromAccount.maskedIban,
      aggregatorRef: payment.aggregatorRef,
      stan: payment.stan,
      timestampPkt: new Date(payment.createdAt).toLocaleString('en-PK', {
        timeZone: 'Asia/Karachi',
        dateStyle: 'medium',
        timeStyle: 'medium',
      }),
      createdAt: payment.createdAt,
    };
  }

  // --- Mobile Top-up (BIL-3 / TC-BIL-05) ---
  topup(
    dto: TopupDto,
    idempotencyKey?: string,
    requestHash?: string,
    customerId: string = 'cust-hamza-01',
  ): TopupResponseDto {
    if (idempotencyKey) {
      const existing = this.inMemoryDb.getIdempotencyRecord(idempotencyKey, customerId);
      if (existing) {
        if (requestHash && existing.requestHash !== requestHash) {
          throw new ConflictException({
            statusCode: HttpStatus.CONFLICT,
            error: 'IDEMPOTENCY_CONFLICT',
            message: 'Idempotency key was previously used with different request parameters',
          });
        }
        return existing.response;
      }
    }

    const biller = this.getBillerById(dto.billerId);
    if (biller.category !== 'mobile_topup') {
      throw new BadRequestException('Selected biller is not a mobile operator for top-up.');
    }

    // Validate mobile number format: e.g. 03XXXXXXXXX (11 digits)
    const cleanNumber = dto.msisdn.replace(/[\s\-+]/g, '');
    const normalised = cleanNumber.startsWith('92') ? `0${cleanNumber.slice(2)}` : cleanNumber;
    if (!/^03\d{9}$/.test(normalised)) {
      throw new BadRequestException('Invalid mobile number. Must be an 11-digit Pakistani mobile number.');
    }

    // Amount validation
    const amountNum = parseFloat(dto.amount.amount);
    const minAmount = parseFloat(biller.minAmount || '100.00');
    const maxAmount = parseFloat(biller.maxAmount || '10000.00');

    if (isNaN(amountNum) || amountNum < minAmount || amountNum > maxAmount) {
      throw new BadRequestException(
        `Top-up amount must be between Rs ${minAmount.toFixed(2)} and Rs ${maxAmount.toFixed(2)}.`,
      );
    }

    // Balance check
    const fromAccount = this.inMemoryDb.getAccountById(dto.fromAccountId);
    if (!fromAccount) throw new NotFoundException('Source account not found.');
    const availableBalanceNum = parseFloat(fromAccount.availableBalance);
    const feeNum = 0.0;
    const totalDebitNum = amountNum + feeNum;

    if (availableBalanceNum < totalDebitNum) {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'INSUFFICIENT_FUNDS',
        message: 'Insufficient balance for top-up.',
      });
    }

    // Limit check
    const limits = this.inMemoryDb.getLimits(customerId);
    const limitRemainingNum = parseFloat(limits.dailyLimitRemaining);
    if (totalDebitNum > limitRemainingNum) {
      throw new UnprocessableEntityException({
        statusCode: HttpStatus.UNPROCESSABLE_ENTITY,
        error: 'LIMIT_EXCEEDED',
        message: `Top-up exceeds remaining daily limit of Rs ${limitRemainingNum.toFixed(2)}.`,
      });
    }

    // Mock test case: number ending in 0000 fails
    let status: 'completed' | 'pending' | 'failed' = 'completed';
    if (normalised.endsWith('0000')) {
      status = 'failed';
    }

    if (status !== 'failed') {
      fromAccount.availableBalance = (availableBalanceNum - totalDebitNum).toFixed(2);
      fromAccount.ledgerBalance = (parseFloat(fromAccount.ledgerBalance) - totalDebitNum).toFixed(2);
      this.inMemoryDb.saveAccount(fromAccount);

      this.inMemoryDb.consumeDailyLimit(customerId, totalDebitNum);
    }

    const topupId = `top-${crypto.randomUUID().slice(0, 8)}`;
    const aggregatorRef = `1BILL-TOP-${Math.floor(100000000 + Math.random() * 900000000)}`;
    const stan = `${Math.floor(100000 + Math.random() * 900000)}`;
    const createdAt = new Date().toISOString();
    const completedAt = status === 'completed' ? new Date().toISOString() : undefined;

    const storedTopup: StoredTopup = {
      id: topupId,
      customerId,
      billerId: biller.id,
      operatorName: biller.name,
      msisdn: normalised,
      fromAccountId: dto.fromAccountId,
      amount: dto.amount,
      fee: { amount: feeNum.toFixed(2), currency: dto.amount.currency },
      totalDebit: { amount: totalDebitNum.toFixed(2), currency: dto.amount.currency },
      aggregatorRef,
      stan,
      status,
      idempotencyKey: idempotencyKey || topupId,
      requestHash: requestHash || '',
      createdAt,
      completedAt,
    };

    this.inMemoryDb.saveTopup(storedTopup);

    const response: TopupResponseDto = {
      topupId: storedTopup.id,
      status: storedTopup.status,
      aggregatorRef: storedTopup.aggregatorRef,
      stan: storedTopup.stan,
      operator: storedTopup.operatorName,
      msisdn: storedTopup.msisdn,
      amount: storedTopup.amount,
      fee: storedTopup.fee,
      totalDebit: storedTopup.totalDebit,
      fromAccount: {
        id: fromAccount.id,
        maskedIban: fromAccount.maskedIban,
      },
      createdAt: storedTopup.createdAt,
      completedAt: storedTopup.completedAt,
    };

    if (idempotencyKey) {
      this.inMemoryDb.saveIdempotencyRecord(idempotencyKey, customerId, requestHash || '', response);
    }

    return response;
  }

  // --- Saved Billers (BIL-4 / TC-BIL-06) ---
  getSavedBillers(customerId: string = 'cust-hamza-01'): SavedBillerResponseDto[] {
    const list = this.inMemoryDb.getSavedBillers(customerId);
    return list.map((item) => {
      const biller = this.getBillerById(item.billerId);
      return {
        id: item.id,
        billerId: item.billerId,
        biller: {
          id: biller.id,
          name: biller.name,
          fullName: biller.fullName,
          category: biller.category,
          consumerNoLabel: biller.consumerNoLabel,
          logoKey: biller.logoKey,
          status: biller.status,
        },
        consumerNo: item.consumerNo,
        consumerNoMasked: item.consumerNoMasked,
        nickname: item.nickname,
        lastPaidAt: item.lastPaidAt,
        lastAmount: item.lastAmount,
        createdAt: item.createdAt,
        updatedAt: item.updatedAt,
      };
    });
  }

  saveBiller(dto: SaveBillerDto, customerId: string = 'cust-hamza-01'): SavedBillerResponseDto {
    const biller = this.getBillerById(dto.billerId);
    const cleanConsumerNo = dto.consumerNo.replace(/[\s\-]/g, '');

    // Check duplicate
    const existing = this.inMemoryDb.findSavedBiller(customerId, biller.id, cleanConsumerNo);
    if (existing) {
      throw new ConflictException({
        statusCode: HttpStatus.CONFLICT,
        error: 'ALREADY_EXISTS',
        message: 'This biller with this consumer number is already saved in your list.',
      });
    }

    const maskedConsumer =
      cleanConsumerNo.length > 7
        ? `${cleanConsumerNo.slice(0, 4)}••••${cleanConsumerNo.slice(-3)}`
        : cleanConsumerNo;

    const savedId = `sb-${crypto.randomUUID().slice(0, 8)}`;
    const now = new Date().toISOString();

    const stored: StoredSavedBiller = {
      id: savedId,
      customerId,
      billerId: biller.id,
      consumerNo: cleanConsumerNo,
      consumerNoMasked: maskedConsumer,
      nickname: dto.nickname.trim(),
      createdAt: now,
      updatedAt: now,
    };

    this.inMemoryDb.saveSavedBiller(stored);

    return {
      id: stored.id,
      billerId: stored.billerId,
      biller: {
        id: biller.id,
        name: biller.name,
        fullName: biller.fullName,
        category: biller.category,
        consumerNoLabel: biller.consumerNoLabel,
        logoKey: biller.logoKey,
        status: biller.status,
      },
      consumerNo: stored.consumerNo,
      consumerNoMasked: stored.consumerNoMasked,
      nickname: stored.nickname,
      createdAt: stored.createdAt,
      updatedAt: stored.updatedAt,
    };
  }

  updateSavedBiller(
    id: string,
    dto: UpdateSavedBillerDto,
    customerId: string = 'cust-hamza-01',
  ): SavedBillerResponseDto {
    const updated = this.inMemoryDb.updateSavedBillerNickname(id, customerId, dto.nickname);
    if (!updated) {
      throw new NotFoundException('Saved biller not found.');
    }
    const biller = this.getBillerById(updated.billerId);
    return {
      id: updated.id,
      billerId: updated.billerId,
      biller: {
        id: biller.id,
        name: biller.name,
        fullName: biller.fullName,
        category: biller.category,
        consumerNoLabel: biller.consumerNoLabel,
        logoKey: biller.logoKey,
        status: biller.status,
      },
      consumerNo: updated.consumerNo,
      consumerNoMasked: updated.consumerNoMasked,
      nickname: updated.nickname,
      lastPaidAt: updated.lastPaidAt,
      lastAmount: updated.lastAmount,
      createdAt: updated.createdAt,
      updatedAt: updated.updatedAt,
    };
  }

  deleteSavedBiller(id: string, customerId: string = 'cust-hamza-01'): { success: boolean; id: string } {
    const deleted = this.inMemoryDb.deleteSavedBiller(id, customerId);
    if (!deleted) {
      throw new NotFoundException('Saved biller not found or already deleted.');
    }
    return { success: true, id };
  }
}
