import { Injectable, Logger } from '@nestjs/common';

export interface NadraCitizenRecord {
  cnic: string;
  fullName: string;
  fatherName: string;
  gender: 'MALE' | 'FEMALE';
  dob: string;
  issueDate: string;
  expiryDate: string;
  birthPlace: string;
  permanentAddress: string;
  presentAddress: string;
  familyNumber: string;
  verisysRef: string;
  verifiedAt: string;
}

export interface NadraVerificationResult {
  match: boolean;
  status: 'approved' | 'rejected' | 'manual_review' | 'pending_external';
  score: number;
  reasonCode?: 'MATCHED' | 'NADRA_MISMATCH' | 'BORDERLINE_SCORE' | 'NADRA_DOWN' | 'INVALID_CNIC_FORMAT';
  message: string;
  citizen?: NadraCitizenRecord;
}

@Injectable()
export class NadraMockService {
  private readonly logger = new Logger(NadraMockService.name);

  verifyCnic(
    cnic: string,
    providedName?: string,
    providedDob?: string,
  ): NadraVerificationResult {
    const cleanCnic = cnic.replace(/\D/g, '');

    // 1. Validate 13-digit length
    if (cleanCnic.length !== 13) {
      return {
        match: false,
        status: 'rejected',
        score: 0,
        reasonCode: 'INVALID_CNIC_FORMAT',
        message: 'CNIC must be exactly 13 digits (format: XXXXX-XXXXXXX-X).',
      };
    }

    const formattedCnic = `${cleanCnic.slice(0, 5)}-${cleanCnic.slice(5, 12)}-${cleanCnic.slice(12)}`;
    const lastDigit = parseInt(cleanCnic[12], 10);
    const gender = lastDigit % 2 === 1 ? 'MALE' : 'FEMALE';

    this.logger.log(`[NADRA Mock] Verifying CNIC: ${formattedCnic}`);

    // 2. Simulation Scenario: Outage / Timeout (starts with 999)
    if (cleanCnic.startsWith('999')) {
      return {
        match: false,
        status: 'pending_external',
        score: 0,
        reasonCode: 'NADRA_DOWN',
        message: 'NADRA gateway timeout or under scheduled maintenance. Will retry asynchronously.',
      };
    }

    // 3. Simulation Scenario: Mismatch (ends with 0000000)
    if (cleanCnic.endsWith('0000000') || cleanCnic.endsWith('00000000')) {
      return {
        match: false,
        status: 'rejected',
        score: 20,
        reasonCode: 'NADRA_MISMATCH',
        message: 'Citizen record not found in NADRA Verisys database.',
      };
    }

    // 4. Simulation Scenario: Manual Review (ends with 888)
    if (cleanCnic.endsWith('888')) {
      return {
        match: false,
        status: 'manual_review',
        score: 72,
        reasonCode: 'BORDERLINE_SCORE',
        message: 'Name spelling mismatch requires manual compliance review by a back-office officer.',
      };
    }

    // 5. Default Simulation: 100% Match & Verified
    const fullName = providedName?.trim() || (gender === 'MALE' ? 'Muhammad Hamza' : 'Ayesha Tariq');
    const fatherName = gender === 'MALE' ? 'Tariq Mehmood' : 'Mehmood Ahmed';
    const dob = providedDob || '1995-08-14';

    const citizen: NadraCitizenRecord = {
      cnic: formattedCnic,
      fullName,
      fatherName,
      gender,
      dob,
      issueDate: '2020-05-10',
      expiryDate: '2030-05-10',
      birthPlace: 'Lahore, Pakistan',
      permanentAddress: 'House 14-B, Street 3, Gulberg III, Lahore, Pakistan',
      presentAddress: 'House 14-B, Street 3, Gulberg III, Lahore, Pakistan',
      familyNumber: '920048172',
      verisysRef: `NADRA-${Date.now().toString(36).toUpperCase()}`,
      verifiedAt: new Date().toISOString(),
    };

    return {
      match: true,
      status: 'approved',
      score: 100,
      reasonCode: 'MATCHED',
      message: 'Citizen verified successfully with 100% confidence via NADRA Verisys.',
      citizen,
    };
  }
}
