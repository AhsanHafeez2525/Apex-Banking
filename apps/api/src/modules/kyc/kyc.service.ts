import {
  BadRequestException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import * as crypto from 'crypto';
import { InMemoryDbService, StoredKycCase, StoredCustomer } from '../../common/data/in-memory-db.service.js';
import { InitKycDto, InitKycResponseDto } from './dto/init-kyc.dto.js';
import { OcrCnicResponseDto } from './dto/ocr-cnic.dto.js';
import { VerifyNadraDto, VerifyNadraResponseDto } from './dto/verify-nadra.dto.js';
import { NadraMockService } from './services/nadra-mock.service.js';
import { OcrService } from './services/ocr.service.js';

@Injectable()
export class KycService {
  constructor(
    private readonly db: InMemoryDbService,
    private readonly ocrService: OcrService,
    private readonly nadraService: NadraMockService,
  ) {}

  async initKyc(dto: InitKycDto): Promise<InitKycResponseDto> {
    const session = this.db.getOnboardingSessionByToken(dto.onboardingToken);
    if (!session) {
      throw new UnauthorizedException('Invalid or expired onboardingToken.');
    }

    const caseId = `kyc-${crypto.randomUUID()}`;
    const kycCase: StoredKycCase = {
      caseId,
      onboardingSessionId: session.sessionId,
      status: 'started',
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    session.kycCaseId = caseId;
    session.status = 'kyc_started';

    this.db.saveKycCase(kycCase);
    this.db.saveOnboardingSession(session);

    return {
      caseId,
      status: 'started',
      requiredDocuments: [
        { docType: 'cnic_front', uploadUrl: '/v1/onboarding/kyc/ocr' },
        { docType: 'cnic_back', uploadUrl: '/v1/onboarding/kyc/ocr' },
        { docType: 'selfie', uploadUrl: '/v1/onboarding/kyc/ocr' },
      ],
    };
  }

  async runOcr(imageBufferOrBase64: Buffer | string): Promise<OcrCnicResponseDto> {
    return this.ocrService.processCnicImage(imageBufferOrBase64);
  }

  async verifyNadra(dto: VerifyNadraDto): Promise<VerifyNadraResponseDto> {
    const kycCase = this.db.getKycCase(dto.caseId);
    if (!kycCase) {
      throw new NotFoundException(`KYC case '${dto.caseId}' not found.`);
    }

    const verification = this.nadraService.verifyCnic(dto.cnic, dto.name, dto.dob);

    kycCase.cnic = dto.cnic;
    kycCase.name = dto.name;
    kycCase.dob = dto.dob;
    kycCase.issueDate = dto.issueDate;
    kycCase.status = verification.status;
    kycCase.matchScore = verification.score;
    kycCase.citizenData = verification.citizen;
    kycCase.updatedAt = new Date();

    if (verification.status === 'approved') {
      const session = this.db.getOnboardingSession(kycCase.onboardingSessionId);
      if (session) {
        session.status = 'kyc_decided';

        // Pre-create customer record (pending PIN activation)
        const customerId = crypto.randomUUID();
        const accountId = crypto.randomUUID();
        const rawAccountNum = Math.floor(100000000000 + Math.random() * 900000000000).toString();
        const iban = `PK36BANK00${rawAccountNum}`;

        const customer: StoredCustomer = {
          id: customerId,
          phone: session.phone,
          phoneHash: this.db.hash(session.phone),
          cnic: dto.cnic,
          cnicHash: this.db.hash(dto.cnic),
          fullName: verification.citizen?.fullName || dto.name || 'Verified Customer',
          fatherName: verification.citizen?.fatherName,
          dob: verification.citizen?.dob || dto.dob || '1995-01-01',
          status: 'pending_activation',
          failedPinAttempts: 0,
          accountId,
          iban,
          createdAt: new Date(),
        };

        this.db.saveCustomer(customer);
        session.customerId = customerId;
        kycCase.citizenData.customerId = customerId;
        kycCase.citizenData.iban = iban;
      }
    }

    this.db.saveKycCase(kycCase);

    return {
      caseId: kycCase.caseId,
      status: kycCase.status,
      matchScore: verification.score,
      message: verification.message,
      next: verification.status === 'approved' ? 'device_bind' : undefined,
      citizen: verification.citizen,
    };
  }

  async getKycStatus(caseId: string): Promise<StoredKycCase> {
    const kycCase = this.db.getKycCase(caseId);
    if (!kycCase) {
      throw new NotFoundException(`KYC case '${caseId}' not found.`);
    }
    return kycCase;
  }
}
