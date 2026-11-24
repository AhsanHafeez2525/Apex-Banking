import {
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiAcceptedResponse,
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
import { TransfersService } from './transfers.service.js';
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

@ApiTags('8. Transfers & Money Core')
@Controller('v1')
export class TransfersController {
  constructor(private readonly transfersService: TransfersService) {}

  @Get('transfers/rails')
  @ApiOperation({
    summary: 'List enabled payment rails, fee configuration, and SBP purpose codes',
    description: 'Returns rails (Raast, Intra, IBFT, Own) with speeds, active state, and SBP purposes.',
  })
  @ApiOkResponse({ type: RailsResponseDto })
  getRails(): RailsResponseDto {
    return this.transfersService.getRails();
  }

  @Get('limits')
  @ApiOperation({
    summary: 'Get customer daily, per-transaction, and cooling-off limits',
    description: 'Dynamic limits quota from limits engine (DI-14, DI-32).',
  })
  @ApiOkResponse({ type: LimitsResponseDto })
  getLimits(): LimitsResponseDto {
    return this.transfersService.getLimits('cust-hamza-01');
  }

  @Post('transfers/quote')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Calculate transfer fee, total debit, remaining limits, and OTP challenge requirement',
    description: 'Zero side-effects pre-transfer calculation and compliance preview.',
  })
  @ApiOkResponse({ type: TransferQuoteResponseDto })
  quoteTransfer(@Body() dto: TransferQuoteRequestDto): TransferQuoteResponseDto {
    return this.transfersService.quoteTransfer(dto, 'cust-hamza-01');
  }

  @Post('transfers')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Create idempotent transfer across Raast, IBFT, Intra, or Own accounts',
    description:
      'Moves funds via double-entry ledger. Handles 428 step-up OTP challenge, 422 cooling-off/limits, and 409 idempotency replay.',
  })
  @ApiHeader({ name: 'Idempotency-Key', required: true, description: 'UUIDv7 user intent key' })
  @ApiHeader({ name: 'X-Device-Signature', required: false, description: 'Device biometric signature' })
  @ApiHeader({ name: 'X-Challenge-Id', required: false, description: 'Step-up OTP Challenge ID' })
  @ApiCreatedResponse({ type: TransferResponseDto })
  @ApiAcceptedResponse({ description: 'Transfer pending downstream settlement', type: TransferResponseDto })
  @ApiUnprocessableEntityResponse({ description: 'Insufficient funds or cooling-off limit exceeded' })
  @ApiConflictResponse({ description: 'Idempotency conflict' })
  async createTransfer(
    @Body() dto: CreateTransferDto,
    @Headers('idempotency-key') idempotencyKey?: string,
    @Headers('x-challenge-id') challengeId?: string,
  ): Promise<TransferResponseDto> {
    return this.transfersService.createTransfer(dto, 'cust-hamza-01', idempotencyKey, challengeId);
  }

  @Get('transfers')
  @ApiOperation({
    summary: 'Recovery lookup of transfers by Idempotency-Key',
    description: 'Allows client app to recover status after network disruption or crash.',
  })
  @ApiQuery({ name: 'idempotencyKey', required: true })
  @ApiOkResponse({ description: 'Matched transfer or empty array' })
  getTransfersByIdempotencyKey(
    @Query('idempotencyKey') idempotencyKey: string,
  ): { data: TransferResponseDto[] } {
    return this.transfersService.getTransferByIdempotencyKey(idempotencyKey, 'cust-hamza-01');
  }

  @Get('transfers/:id')
  @ApiOperation({
    summary: 'Get single transfer status and metadata',
  })
  @ApiParam({ name: 'id', example: 'trf-0193f3c0-usman' })
  @ApiOkResponse({ type: TransferResponseDto })
  @ApiNotFoundResponse({ description: 'Transfer not found' })
  getTransfer(@Param('id') id: string): TransferResponseDto {
    return this.transfersService.getTransferById(id, 'cust-hamza-01');
  }

  @Get('transfers/:id/receipt')
  @ApiOperation({
    summary: 'Get shareable digital receipt with masked party details and RRN/STAN',
    description: 'Receipt details with masked counterparty (DI-16, TRF-8).',
  })
  @ApiParam({ name: 'id', example: 'trf-0193f3c0-usman' })
  @ApiOkResponse({ type: ReceiptResponseDto })
  getReceipt(@Param('id') id: string): ReceiptResponseDto {
    return this.transfersService.getReceipt(id, 'cust-hamza-01');
  }
}
