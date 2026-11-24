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
  ApiAcceptedResponse,
  ApiConflictResponse,
  ApiCreatedResponse,
  ApiHeader,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiTags,
} from '@nestjs/swagger';
import { BeneficiariesService } from './beneficiaries.service.js';
import {
  BanksListResponseDto,
  BeneficiariesListResponseDto,
  BeneficiaryDto,
  CreateBeneficiaryRequestDto,
  UpdateBeneficiaryNicknameDto,
} from './dto/beneficiary.dto.js';
import {
  TitleFetchRequestDto,
  TitleFetchResponseDto,
} from './dto/title-fetch.dto.js';

@ApiTags('7. Beneficiaries & Title Fetch')
@Controller('v1')
export class BeneficiariesController {
  constructor(private readonly beneficiariesService: BeneficiariesService) {}

  @Get('banks')
  @ApiOperation({
    summary: 'List supported Pakistani banks directory',
    description: 'Returns all clearing banks for IBFT and Raast routing with IMDs and rail support.',
  })
  @ApiOkResponse({ type: BanksListResponseDto })
  getBanks(): BanksListResponseDto {
    return this.beneficiariesService.getBanks();
  }

  @Post('title-fetch')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Fetch verified account title and compute name mismatch',
    description:
      'Performs real-time confirmation-of-payee lookup across Raast or 1LINK IBFT. Returns signed short-lived title token.',
  })
  @ApiOkResponse({ type: TitleFetchResponseDto })
  async titleFetch(@Body() dto: TitleFetchRequestDto): Promise<TitleFetchResponseDto> {
    return this.beneficiariesService.fetchTitle(dto);
  }

  @Get('beneficiaries')
  @ApiOperation({
    summary: 'List saved payees with cooling-off status and masked identifiers',
    description: 'Returns payees sorted by last used and creation date with cooling-off limits.',
  })
  @ApiQuery({ name: 'rail', required: false, example: 'raast' })
  @ApiQuery({ name: 'q', required: false, example: 'Usman' })
  @ApiOkResponse({ type: BeneficiariesListResponseDto })
  listBeneficiaries(
    @Query('rail') rail?: string,
    @Query('q') q?: string,
  ): BeneficiariesListResponseDto {
    return this.beneficiariesService.listBeneficiaries('cust-hamza-01', rail, q);
  }

  @Post('beneficiaries')
  @HttpCode(HttpStatus.CREATED)
  @ApiOperation({
    summary: 'Save verified payee with titleToken and mandatory OTP step-up',
    description:
      'Binds verified titleToken to a payee. If challenge is not passed, returns 428 CHALLENGE_REQUIRED.',
  })
  @ApiHeader({ name: 'X-Challenge-Id', required: false, description: 'Step-up OTP Challenge ID' })
  @ApiHeader({ name: 'Idempotency-Key', required: false, description: 'Client idempotency UUID' })
  @ApiCreatedResponse({ type: BeneficiaryDto })
  @ApiConflictResponse({ description: 'Beneficiary already exists' })
  async createBeneficiary(
    @Body() dto: CreateBeneficiaryRequestDto,
    @Headers('x-challenge-id') challengeId?: string,
  ): Promise<BeneficiaryDto> {
    return this.beneficiariesService.createBeneficiary(dto, 'cust-hamza-01', challengeId);
  }

  @Get('beneficiaries/:id')
  @ApiOperation({
    summary: 'Get single beneficiary details with remaining cooling-off period',
  })
  @ApiParam({ name: 'id', example: 'ben-0193-usman' })
  @ApiOkResponse({ type: BeneficiaryDto })
  @ApiNotFoundResponse({ description: 'Beneficiary not found' })
  getBeneficiary(@Param('id') id: string): BeneficiaryDto {
    return this.beneficiariesService.getBeneficiaryById(id);
  }

  @Patch('beneficiaries/:id')
  @ApiOperation({
    summary: 'Update beneficiary nickname',
    description: 'Renames payee without altering immutable title or account details.',
  })
  @ApiParam({ name: 'id', example: 'ben-0193-usman' })
  @ApiOkResponse({ type: BeneficiaryDto })
  updateNickname(
    @Param('id') id: string,
    @Body() dto: UpdateBeneficiaryNicknameDto,
  ): BeneficiaryDto {
    return this.beneficiariesService.updateNickname(id, dto);
  }

  @Delete('beneficiaries/:id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary: 'Soft-delete a beneficiary from payee directory',
  })
  @ApiParam({ name: 'id', example: 'ben-0193-usman' })
  @ApiNoContentResponse({ description: 'Beneficiary deleted successfully' })
  deleteBeneficiary(@Param('id') id: string): void {
    this.beneficiariesService.deleteBeneficiary(id);
  }

  @Post('challenges/:id/otp')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify step-up challenge SMS OTP',
    description: 'Validates 6-digit OTP to authorize high-value transfer or new beneficiary addition.',
  })
  @ApiParam({ name: 'id', example: 'ch_123456' })
  verifyChallenge(
    @Param('id') id: string,
    @Body() body: { code: string },
  ): { status: string; challengeId: string } {
    return this.beneficiariesService.verifyChallenge(id, body.code);
  }
}
