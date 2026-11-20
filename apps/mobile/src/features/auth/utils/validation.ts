import { PinValidationResult } from '../types';

/**
 * Checks if a string has sequential ascending or descending digits
 * e.g. 123456, 234567, 654321, etc.
 */
export function isSequential(pin: string): boolean {
  if (pin.length < 3) return false;
  let ascending = true;
  let descending = true;

  for (let i = 1; i < pin.length; i++) {
    const prev = parseInt(pin[i - 1], 10);
    const curr = parseInt(pin[i], 10);
    if (curr !== prev + 1) ascending = false;
    if (curr !== prev - 1) descending = false;
  }

  return ascending || descending;
}

/**
 * Checks if all digits or most digits are repeating
 * e.g. 111111, 222222
 */
export function isRepetitive(pin: string): boolean {
  if (pin.length < 3) return false;
  // All identical digits
  const first = pin[0];
  return pin.split('').every((char) => char === first);
}

/**
 * Validates a 6-digit MPIN against SBP and OWASP financial standards
 */
export function validatePin(
  pin: string,
  confirmPin?: string,
  currentPin?: string
): PinValidationResult {
  const digitsOnly = pin.replace(/\D/g, '');
  const lengthValid = digitsOnly.length === 6;
  const noSeq = lengthValid ? !isSequential(digitsOnly) : true;
  const noRep = lengthValid ? !isRepetitive(digitsOnly) : true;

  let matchesConfirm = true;
  if (confirmPin !== undefined) {
    matchesConfirm = digitsOnly === confirmPin.replace(/\D/g, '') && digitsOnly.length > 0;
  }

  let differentFromCurrent = true;
  if (currentPin !== undefined && currentPin.length > 0) {
    differentFromCurrent = digitsOnly !== currentPin.replace(/\D/g, '');
  }

  const isValid =
    lengthValid &&
    noSeq &&
    noRep &&
    (confirmPin !== undefined ? matchesConfirm : true) &&
    (currentPin !== undefined ? differentFromCurrent : true);

  return {
    isValid,
    lengthValid,
    noSequential: noSeq,
    noRepetitive: noRep,
    matchesConfirm,
    differentFromCurrent,
  };
}

/**
 * Formats a 13-digit Pakistani CNIC into XXXXX-XXXXXXX-X format
 */
export function formatCNIC(raw: string): string {
  const cleaned = raw.replace(/\D/g, '').slice(0, 13);
  if (cleaned.length <= 5) return cleaned;
  if (cleaned.length <= 12) {
    return `${cleaned.slice(0, 5)}-${cleaned.slice(5)}`;
  }
  return `${cleaned.slice(0, 5)}-${cleaned.slice(5, 12)}-${cleaned.slice(12, 13)}`;
}
