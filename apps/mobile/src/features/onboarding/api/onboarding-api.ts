import { apiClient } from '@/services/api-client';
import { secureStorage } from '@/services/secure-storage';

export interface SendOtpPayload {
  phone: string; // e.g. "+923001234567"
  purpose?: 'onboarding' | 'device_change' | 'step_up';
  consents: Array<{ type: string; version: string }>;
  challengeId?: string;
}

export interface SendOtpResponse {
  challengeId: string;
  expiresIn: number;
  resendAfter: number;
  codeLength: number;
  channel: string;
  debugCode?: string;
}

export interface VerifyOtpPayload {
  challengeId: string;
  phone: string;
  code: string;
}

export interface VerifyOtpResponse {
  onboardingToken: string;
  expiresIn: number;
  next: 'kyc' | 'resume_kyc' | 'login';
  onboardingSessionId: string;
}

export interface InitKycResponse {
  caseId: string;
  status: string;
  requiredDocuments: Array<{ docType: string; uploadUrl: string }>;
}

export interface VerifyNadraPayload {
  caseId: string;
  cnic: string;
  name?: string;
  dob?: string;
  issueDate?: string;
}

export interface VerifyNadraResponse {
  caseId: string;
  status: 'approved' | 'rejected' | 'manual_review' | 'pending_external';
  matchScore: number;
  message: string;
  next?: string;
  citizen?: any;
}

export interface RegisterDevicePayload {
  deviceId: string;
  platform: string;
  model: string;
  osVersion: string;
  appVersion: string;
  publicKey?: string;
}

export interface RegisterDeviceResponse {
  deviceId: string;
  status: string;
  pinChallenge: {
    nonce: string;
    expiresIn: number;
  };
}

export const onboardingApi = {
  /**
   * Request 6-digit OTP for Pakistani mobile number
   */
  async sendOtp(phone: string, challengeId?: string): Promise<SendOtpResponse> {
    // Normalise phone to E.164 (+923XX)
    let formattedPhone = phone.trim();
    if (formattedPhone.startsWith('03')) {
      formattedPhone = `+92${formattedPhone.slice(1)}`;
    } else if (formattedPhone.startsWith('3')) {
      formattedPhone = `+92${formattedPhone}`;
    } else if (!formattedPhone.startsWith('+')) {
      formattedPhone = `+${formattedPhone}`;
    }

    const payload: SendOtpPayload = {
      phone: formattedPhone,
      purpose: 'onboarding',
      consents: [
        { type: 'terms', version: '2026-11' },
        { type: 'nadra_verification', version: '2026-11' },
      ],
      challengeId,
    };

    return apiClient.post<SendOtpResponse>('/v1/onboarding/otp', payload);
  },

  /**
   * Verify the 6-digit OTP and store the onboardingToken
   */
  async verifyOtp(challengeId: string, phone: string, code: string): Promise<VerifyOtpResponse> {
    let formattedPhone = phone.trim();
    if (formattedPhone.startsWith('03')) {
      formattedPhone = `+92${formattedPhone.slice(1)}`;
    } else if (formattedPhone.startsWith('3')) {
      formattedPhone = `+92${formattedPhone}`;
    } else if (!formattedPhone.startsWith('+')) {
      formattedPhone = `+${formattedPhone}`;
    }

    const payload: VerifyOtpPayload = {
      challengeId,
      phone: formattedPhone,
      code,
    };

    const res = await apiClient.post<VerifyOtpResponse>('/v1/onboarding/otp/verify', payload);

    if (res.onboardingToken) {
      await secureStorage.saveTokens({ onboardingToken: res.onboardingToken });
    }

    return res;
  },

  /**
   * Initialize KYC session using stored onboardingToken
   */
  async initKyc(onboardingToken?: string): Promise<InitKycResponse> {
    const token = onboardingToken || (await secureStorage.getOnboardingToken());
    return apiClient.post<InitKycResponse>('/v1/onboarding/kyc/init', { onboardingToken: token });
  },

  /**
   * Free CNIC OCR scanning using Tesseract.js backend
   */
  async runOcr(imageBase64?: string): Promise<any> {
    return apiClient.post('/v1/onboarding/kyc/ocr', { imageBase64 });
  },

  /**
   * Mock NADRA Verisys verification
   */
  async verifyNadra(payload: VerifyNadraPayload): Promise<VerifyNadraResponse> {
    return apiClient.post<VerifyNadraResponse>('/v1/onboarding/kyc/verify-nadra', payload);
  },

  /**
   * Poll KYC status
   */
  async getKycStatus(caseId: string): Promise<any> {
    return apiClient.get(`/v1/onboarding/kyc/${caseId}`);
  },

  /**
   * Register Hardware Device Public Key
   */
  async registerDevice(payload: RegisterDevicePayload): Promise<RegisterDeviceResponse> {
    return apiClient.post<RegisterDeviceResponse>('/v1/devices', payload);
  },
};
