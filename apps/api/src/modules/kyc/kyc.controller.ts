import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Post,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import {
  ApiBody,
  ApiConsumes,
  ApiOkResponse,
  ApiOperation,
  ApiParam,
  ApiTags,
} from '@nestjs/swagger';
import { InitKycDto, InitKycResponseDto } from './dto/init-kyc.dto.js';
import { OcrCnicBase64Dto, OcrCnicResponseDto } from './dto/ocr-cnic.dto.js';
import { VerifyNadraDto, VerifyNadraResponseDto } from './dto/verify-nadra.dto.js';
import { KycService } from './kyc.service.js';

interface UploadedFileType {
  buffer?: Buffer;
  originalname?: string;
  mimetype?: string;
  size?: number;
}

@ApiTags('2. KYC & NADRA Verification')
@Controller('v1/onboarding/kyc')
export class KycController {
  constructor(private readonly kycService: KycService) {}

  @Post('init')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Initialize KYC Case',
    description: 'Requires onboardingToken. Creates a KYC verification case and returns required document checklist.',
  })
  @ApiOkResponse({ type: InitKycResponseDto })
  async initKyc(@Body() dto: InitKycDto): Promise<InitKycResponseDto> {
    return this.kycService.initKyc(dto);
  }

  @Post('ocr')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Free CNIC Image OCR (Tesseract.js)',
    description:
      'Extracts Pakistani CNIC number, Name, Father Name, and Dates from CNIC card image (Front/Back). Supports multipart file upload OR base64 payload.',
  })
  @ApiConsumes('multipart/form-data', 'application/json')
  @UseInterceptors(FileInterceptor('file'))
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        file: {
          type: 'string',
          format: 'binary',
          description: 'CNIC card image file (JPEG/PNG)',
        },
        imageBase64: {
          type: 'string',
          description: 'Or base64-encoded image string',
        },
      },
    },
  })
  @ApiOkResponse({ type: OcrCnicResponseDto })
  async runOcr(
    @UploadedFile() file?: UploadedFileType,
    @Body() body?: OcrCnicBase64Dto,
  ): Promise<OcrCnicResponseDto> {
    if (file && file.buffer) {
      return this.kycService.runOcr(file.buffer);
    }
    if (body?.imageBase64) {
      return this.kycService.runOcr(body.imageBase64);
    }
    // Return sample demo data if called without payload for quick testing
    return this.kycService.runOcr(Buffer.from('DEMO_SAMPLE'));
  }

  @Post('verify-nadra')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: 'Verify CNIC via Mock NADRA Verisys Service',
    description:
      'Validates Pakistani CNIC against NADRA database simulation. Test cases: Ending with 0000000 -> Rejected; Ending with 888 -> Manual Review; Standard CNIC (e.g. 42101-1234567-1) -> 100% Approved with complete citizen profile and generated PKR IBAN.',
  })
  @ApiOkResponse({ type: VerifyNadraResponseDto })
  async verifyNadra(@Body() dto: VerifyNadraDto): Promise<VerifyNadraResponseDto> {
    return this.kycService.verifyNadra(dto);
  }

  @Get(':caseId')
  @ApiOperation({
    summary: 'Poll KYC verification case status',
    description: 'Retrieves current status, checks progress, and citizen profile.',
  })
  @ApiParam({ name: 'caseId', example: 'kyc-0193f1c8-7b89-7000-8000-000000000003' })
  async getKycStatus(@Param('caseId') caseId: string) {
    return this.kycService.getKycStatus(caseId);
  }
}
