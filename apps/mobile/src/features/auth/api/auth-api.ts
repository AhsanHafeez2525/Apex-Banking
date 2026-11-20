import { apiClient } from '@/services/api-client';
import { secureStorage } from '@/services/secure-storage';

export interface SetPinPayload {
  deviceId: string;
  pin: string;
  confirmPin?: string;
  nonce?: string;
}

export interface LoginPayload {
  accountIdentifier: string; // Phone (+923XX / 03XX) or CNIC (42101-...)
  pin: string;
  rememberMe?: boolean;
  deviceId?: string;
  nonce?: string;
}

export interface AuthSessionResponse {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  customer: {
    id: string;
    fullName: string;
    phone: string;
    cnic: string;
    status: string;
    accountId: string;
    iban: string;
  };
}

export interface ChangePinPayload {
  accountIdentifier: string;
  currentPin: string;
  newPin: string;
  confirmPin?: string;
}

export interface ForgotPinRequestPayload {
  phone: string;
  cnic: string;
}

export interface ForgotPinRequestResponse {
  challengeId: string;
  expiresIn: number;
  channel: string;
  debugCode?: string;
}

export interface ResetPinPayload {
  challengeId: string;
  phone: string;
  otp: string;
  newPin: string;
  confirmPin?: string;
}

export const authApi = {
  /**
   * Set 6-digit MPIN and activate account
   */
  async setPin(payload: SetPinPayload): Promise<AuthSessionResponse> {
    const res = await apiClient.post<AuthSessionResponse>('/v1/auth/pin', payload);
    if (res.accessToken && res.refreshToken) {
      await secureStorage.saveTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      });
      if (res.customer) {
        await secureStorage.saveUserProfile(res.customer);
      }
    }
    return res;
  },

  /**
   * Request fresh 60s login challenge nonce
   */
  async getLoginChallenge(deviceId?: string): Promise<{ nonce: string; expiresIn: number }> {
    return apiClient.post('/v1/auth/login/challenge', { deviceId });
  },

  /**
   * Login via Mobile Number or CNIC + 6-digit MPIN
   */
  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    const res = await apiClient.post<AuthSessionResponse>('/v1/auth/login', payload);
    if (res.accessToken && res.refreshToken) {
      await secureStorage.saveTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      });
      if (res.customer) {
        await secureStorage.saveUserProfile(res.customer);
      }
    }
    return res;
  },

  /**
   * Rotate and refresh access token
   */
  async refresh(): Promise<{ accessToken: string; refreshToken: string }> {
    const currentRefresh = await secureStorage.getRefreshToken();
    if (!currentRefresh) throw new Error('No refresh token stored.');

    const res = await apiClient.post('/v1/auth/refresh', { refreshToken: currentRefresh });
    if (res.accessToken && res.refreshToken) {
      await secureStorage.saveTokens({
        accessToken: res.accessToken,
        refreshToken: res.refreshToken,
      });
    }
    return res;
  },

  /**
   * Logout current session
   */
  async logout(): Promise<void> {
    try {
      const currentRefresh = await secureStorage.getRefreshToken();
      if (currentRefresh) {
        await apiClient.post('/v1/auth/logout', { refreshToken: currentRefresh });
      }
    } finally {
      await secureStorage.clearTokens();
    }
  },

  /**
   * Get logged-in user profile, IBAN, and account balance
   */
  async getProfile(): Promise<any> {
    return apiClient.get('/v1/auth/me', { requiresAuth: true });
  },

  /**
   * Change MPIN
   */
  async changePin(payload: ChangePinPayload): Promise<{ success: boolean; message: string }> {
    return apiClient.post('/v1/auth/pin/change', payload);
  },

  /**
   * Request Forgot PIN OTP
   */
  async forgotPinRequest(payload: ForgotPinRequestPayload): Promise<ForgotPinRequestResponse> {
    let formattedPhone = payload.phone.trim();
    if (formattedPhone.startsWith('03')) {
      formattedPhone = `+92${formattedPhone.slice(1)}`;
    } else if (formattedPhone.startsWith('3')) {
      formattedPhone = `+92${formattedPhone}`;
    } else if (!formattedPhone.startsWith('+')) {
      formattedPhone = `+${formattedPhone}`;
    }

    return apiClient.post<ForgotPinRequestResponse>('/v1/auth/pin/forgot-request', {
      phone: formattedPhone,
      cnic: payload.cnic,
    });
  },

  /**
   * Reset PIN with verified OTP
   */
  async resetPin(payload: ResetPinPayload): Promise<{ success: boolean; message: string }> {
    let formattedPhone = payload.phone.trim();
    if (formattedPhone.startsWith('03')) {
      formattedPhone = `+92${formattedPhone.slice(1)}`;
    } else if (formattedPhone.startsWith('3')) {
      formattedPhone = `+92${formattedPhone}`;
    } else if (!formattedPhone.startsWith('+')) {
      formattedPhone = `+${formattedPhone}`;
    }

    return apiClient.post<{ success: boolean; message: string }>('/v1/auth/pin/reset', {
      ...payload,
      phone: formattedPhone,
    });
  },
};
