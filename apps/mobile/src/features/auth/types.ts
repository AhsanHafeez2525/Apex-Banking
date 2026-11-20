export interface LoginCredentials {
  accountIdentifier: string; // Mobile (e.g. 3001234567) or CNIC (e.g. 42101-1234567-1)
  pin: string; // 6-digit MPIN
  rememberMe: boolean;
}

export interface PinValidationResult {
  isValid: boolean;
  lengthValid: boolean;
  noSequential: boolean;
  noRepetitive: boolean;
  matchesConfirm?: boolean;
  differentFromCurrent?: boolean;
}

export type ForgotPasswordStep = 'identity' | 'otp' | 'new-pin' | 'success';

export interface ForgotPasswordForm {
  phone: string;
  cnic: string;
  otp: string;
  newPin: string;
  confirmPin: string;
}

export interface ChangePasswordForm {
  currentPin: string;
  newPin: string;
  confirmPin: string;
}
