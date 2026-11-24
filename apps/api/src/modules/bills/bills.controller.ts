import {
  Body,
  Controller,
  Delete,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
  ApiUnprocessableEntityResponse,
} from '@nestjs/swagger';
import * as crypto from 'crypto';
import { BillsService } from './bills.service.js';
import { BillInquiryDto } from './dto/bill-inquiry.dto.js';
import type { BillInquiryResponseDto } from './dto/bill-inquiry.dto.js';
import { PayBillDto } from './dto/pay-bill.dto.js';
import type { BillPaymentResponseDto } from './dto/pay-bill.dto.js';
import {
  SaveBillerDto,
  UpdateSavedBillerDto,
} from './dto/saved-biller.dto.js';
import type { SavedBillerResponseDto } from './dto/saved-biller.dto.js';
import { TopupDto } from './dto/topup.dto.js';
import type { TopupResponseDto } from './dto/topup.dto.js';

@ApiTags('9. Utility Bills & Mobile Top-Up')
@Controller('v1')
export class BillsController {
  constructor(private readonly billsService: BillsService) {}

  // --- Categories & Catalogue (BIL-1) ---
  @Get('biller-categories')
  @ApiOperation({
    summary: 'List utility and payment biller categories',
    description: 'Returns ordered categories (Electricity, Gas, Water, Internet, Mobile Top-Up, Education, Govt, etc.) with Lucide icon keys (DI-28).',
  })
  @ApiOkResponse({ description: 'List of biller categories' })
  getCategories() {
    return this.billsService.getCategories();
  }

  @Get('billers')
  @ApiOperation({
    summary: 'List active billers with optional category filter and search query',
    description: 'Returns active billers synced from bill aggregator, serviceStatus, and validation hints (DI-17).',
  })
  @ApiQuery({ name: 'category', required: false, description: 'Category filter (e.g. electricity, gas, mobile_topup)' })
  @ApiQuery({ name: 'q', required: false, description: 'Search term for biller name or full name' })
  @ApiOkResponse({ description: 'List of billers and service status' })
  getBillers(@Query('category') category?: string, @Query('q') q?: string) {
    return this.billsService.getBillers(category, q);
  }

  @Get('billers/:id')
  @ApiOperation({ summary: 'Get details of a single biller' })
  @ApiParam({ name: 'id', description: 'Biller ID' })
  @ApiOkResponse({ description: 'Biller details' })
  @ApiNotFoundResponse({ description: 'Biller not found' })
  getBillerById(@Param('id') id: string) {
    return this.billsService.getBillerById(id);
  }

  // --- Bill Inquiry (BIL-2 / DI-17 / Screen 12) ---
  @Post('bills/inquiry')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Inquire bill by biller ID and consumer / reference number',
    description: 'Fetches live bill details (amount due, late fee, due date, masked customer name, status) and returns an inquiryRef valid for 15 minutes.',
  })
  @ApiOkResponse({ description: 'Inquiry details returned' })
  @ApiNotFoundResponse({ description: 'Consumer number not found' })
  @ApiUnprocessableEntityResponse({ description: 'Bill already paid or validation failed' })
  inquireBill(@Body() dto: BillInquiryDto): BillInquiryResponseDto {
    return this.billsService.inquireBill(dto, 'cust-hamza-01');
  }

  // --- Pay Bill (BIL-3 / TC-BIL-03 / Screen 12) ---
  @Post('bills/payments')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Pay a previously inquired bill',
    description: 'Executes bill payment via 1LINK 1Bill aggregator rail, debits account balance, consumes daily limits, and returns digital receipt reference.',
  })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Unique UUID v7 client transaction key' })
  @ApiHeader({ name: 'X-Device-Signature', required: false, description: 'Client hardware signature' })
  @ApiCreatedResponse({ description: 'Bill payment completed or pending' })
  @ApiConflictResponse({ description: 'Inquiry already used or idempotency mismatch' })
  @ApiUnprocessableEntityResponse({ description: 'Insufficient funds, limit exceeded, or bill already paid' })
  payBill(
    @Body() dto: PayBillDto,
    @Headers('idempotency-key') idempotencyKey?: string,
    @Headers('x-device-signature') deviceSignature?: string,
  ): BillPaymentResponseDto {
    const requestHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(dto))
      .digest('hex');
    return this.billsService.payBill(dto, idempotencyKey, requestHash, 'cust-hamza-01');
  }

  @Get('bills/payments/:id')
  @ApiOperation({ summary: 'Get bill payment details by payment ID' })
  @ApiParam({ name: 'id', description: 'Bill payment ID' })
  @ApiOkResponse({ description: 'Bill payment record' })
  @ApiNotFoundResponse({ description: 'Payment not found' })
  getPaymentById(@Param('id') id: string): BillPaymentResponseDto {
    return this.billsService.getPaymentById(id, 'cust-hamza-01');
  }

  @Get('bills/payments/:id/receipt')
  @ApiOperation({ summary: 'Get digital payment receipt for a bill' })
  @ApiParam({ name: 'id', description: 'Bill payment ID' })
  @ApiOkResponse({ description: 'Standardized digital receipt' })
  getReceipt(@Param('id') id: string) {
    return this.billsService.getReceipt(id, 'cust-hamza-01');
  }

  // --- Mobile Top-up (BIL-3 / TC-BIL-05) ---
  @Post('topups')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Execute prepaid mobile top-up',
    description: 'Buys mobile airtime top-up for Jazz, Telenor, Zong, Ufone, or Onic numbers.',
  })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'Client idempotency UUID' })
  @ApiCreatedResponse({ description: 'Mobile top-up processed' })
  @ApiUnprocessableEntityResponse({ description: 'Insufficient funds or daily limit exceeded' })
  topup(
    @Body() dto: TopupDto,
    @Headers('idempotency-key') idempotencyKey?: string,
    @Headers('x-device-signature') deviceSignature?: string,
  ): TopupResponseDto {
    const requestHash = crypto
      .createHash('sha256')
      .update(JSON.stringify(dto))
      .digest('hex');
    return this.billsService.topup(dto, idempotencyKey, requestHash, 'cust-hamza-01');
  }

  // --- Saved Billers (BIL-4 / TC-BIL-06) ---
  @Get('saved-billers')
  @ApiOperation({ summary: 'List saved billers for one-tap inquiry' })
  @ApiOkResponse({ description: 'List of saved billers' })
  getSavedBillers(): SavedBillerResponseDto[] {
    return this.billsService.getSavedBillers('cust-hamza-01');
  }

  @Post('saved-billers')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({ summary: 'Save a biller with a nickname and consumer reference' })
  @ApiCreatedResponse({ description: 'Biller saved successfully' })
  @ApiConflictResponse({ description: 'Biller already saved for this consumer number' })
  saveBiller(@Body() dto: SaveBillerDto): SavedBillerResponseDto {
    return this.billsService.saveBiller(dto, 'cust-hamza-01');
  }

  @Patch('saved-billers/:id')
  @ApiOperation({ summary: 'Update nickname of a saved biller' })
  @ApiParam({ name: 'id', description: 'Saved biller ID' })
  @ApiOkResponse({ description: 'Updated saved biller' })
  updateSavedBiller(
    @Param('id') id: string,
    @Body() dto: UpdateSavedBillerDto,
  ): SavedBillerResponseDto {
    return this.billsService.updateSavedBiller(id, dto, 'cust-hamza-01');
  }

  @Delete('saved-billers/:id')
  @ApiOperation({ summary: 'Soft delete a saved biller' })
  @ApiParam({ name: 'id', description: 'Saved biller ID' })
  @ApiOkResponse({ description: 'Biller removed from saved list' })
  deleteSavedBiller(@Param('id') id: string) {
    return this.billsService.deleteSavedBiller(id, 'cust-hamza-01');
  }
}
