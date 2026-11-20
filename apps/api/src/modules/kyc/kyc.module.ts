import { Module } from '@nestjs/common';
import { KycController } from './kyc.controller.js';
import { KycService } from './kyc.service.js';
import { NadraMockService } from './services/nadra-mock.service.js';
import { OcrService } from './services/ocr.service.js';

@Module({
  controllers: [KycController],
  providers: [KycService, OcrService, NadraMockService],
  exports: [KycService, NadraMockService, OcrService],
})
export class KycModule {}
