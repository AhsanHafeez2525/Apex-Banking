import { Platform } from 'react-native';
import { secureStorage } from './secure-storage';

export interface ApiResponse<T = any> {
  data: T;
  status: number;
}

export class ApiError extends Error {
  status: number;
  error?: string;
  meta?: any;
  retryAfter?: number;

  constructor(status: number, message: string, error?: string, meta?: any, retryAfter?: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.error = error;
    this.meta = meta;
    this.retryAfter = retryAfter;
  }
}

/**
 * Transforms raw backend exceptions and status codes into clean,
 * human-friendly, localized error messages for all mobile UI screens.
 */
export function formatHumanFriendlyErrorMessage(
  status: number,
  data?: any,
  fallbackMessage?: string,
): string {
  const rawMessage = Array.isArray(data?.message)
    ? data.message.join('. ')
    : typeof data?.message === 'string'
    ? data.message
    : typeof data?.error === 'string'
    ? data.error
    : fallbackMessage || '';

  const errorCode = typeof data?.error === 'string' ? data.error : '';

  // 1. Specific Banking & Onboarding domain errors
  if (errorCode === 'OTP_INVALID') {
    const attempts = data?.meta?.attemptsRemaining;
    if (typeof attempts === 'number') {
      return `Invalid verification code. You have ${attempts} attempt${attempts === 1 ? '' : 's'} remaining.`;
    }
    return 'Invalid verification code. Please check and try again.';
  }

  if (errorCode === 'OTP_EXPIRED') {
    return 'Verification code has expired. Please request a new code.';
  }

  if (errorCode === 'OTP_LOCKED') {
    const retryAfter = data?.retryAfter;
    if (retryAfter) {
      const minutes = Math.ceil(retryAfter / 60);
      return `Too many incorrect attempts. Account locked for security. Please try again in ${minutes} minute${minutes === 1 ? '' : 's'}.`;
    }
    return 'Too many incorrect attempts. Account locked for security. Please try again later.';
  }

  if (errorCode === 'RATE_LIMITED') {
    return 'Too many requests. Please wait a moment and try again.';
  }

  if (errorCode === 'ACCOUNT_LOCKED') {
    return 'Account temporarily locked for security due to multiple failed attempts.';
  }

  if (errorCode === 'PIN_INVALID') {
    const attempts = data?.meta?.attemptsRemaining;
    if (typeof attempts === 'number') {
      return `Incorrect PIN. ${attempts} attempt${attempts === 1 ? '' : 's'} remaining.`;
    }
    return 'Incorrect PIN. Please try again.';
  }

  if (errorCode === 'ACCOUNT_NOT_ACTIVE') {
    return 'Account is not yet active. Please complete registration first.';
  }

  if (errorCode === 'CNIC_INVALID' || errorCode === 'NADRA_MISMATCH') {
    return 'NADRA was unable to match your CNIC details. Please check and try again.';
  }

  // 2. HTTP Status Code fallbacks
  switch (status) {
    case 400:
      if (rawMessage && !rawMessage.toLowerCase().includes('status')) {
        const clean = rawMessage
          .replace(/([a-z])([A-Z])/g, '$1 $2')
          .replace(/must not be empty/gi, 'is required')
          .replace(/must be a valid/gi, 'is invalid');
        return clean.charAt(0).toUpperCase() + clean.slice(1);
      }
      return 'Please check the information you entered and try again.';

    case 401:
      return 'Session expired or authentication failed. Please sign in again.';

    case 403:
      return 'Access restricted. You do not have permission for this action.';

    case 404:
      return 'Requested banking service is temporarily unavailable. Please try again.';

    case 422:
      if (rawMessage && !rawMessage.toLowerCase().includes('status') && !rawMessage.includes('{')) {
        return rawMessage;
      }
      return 'Unable to process your request. Please review your details and try again.';

    case 429:
      return 'Too many requests. Please wait a moment before trying again.';

    case 500:
    case 502:
    case 503:
    case 504:
      return 'Our banking servers are currently experiencing high traffic. Please try again in a few moments.';

    case 0:
      return 'Network connection issue. Please check your internet connection.';

    default:
      if (rawMessage && !rawMessage.toLowerCase().includes('request failed with status') && !rawMessage.includes('{')) {
        return rawMessage;
      }
      return 'Something went wrong. Please try again.';
  }
}

function resolveBaseUrl(): string {
  // If explicitly configured in environment:
  if (process.env.EXPO_PUBLIC_API_URL) {
    return process.env.EXPO_PUBLIC_API_URL.replace(/\/$/, '');
  }

  // Android emulator loopback alias
  if (Platform.OS === 'android') {
    return 'http://10.0.2.2:3000';
  }

  // iOS Simulator & Web default
  return 'http://localhost:3000';
}

const BASE_URL = resolveBaseUrl();

async function request<T = any>(
  endpoint: string,
  options: {
    method?: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
    body?: any;
    headers?: Record<string, string>;
    requiresAuth?: boolean;
    useOnboardingToken?: boolean;
  } = {},
): Promise<T> {
  const method = options.method || 'GET';
  const url = `${BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    ...(options.headers || {}),
  };

  // Inject Bearer tokens if needed
  if (options.useOnboardingToken) {
    const obToken = await secureStorage.getOnboardingToken();
    if (obToken) {
      headers['Authorization'] = `Bearer ${obToken}`;
    }
  } else if (options.requiresAuth) {
    const token = await secureStorage.getAccessToken();
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
  }

  // 1. Console Log Outgoing Request
  console.log(`🌐 [API Request] ${method} ${url}`, {
    headers: { ...headers, Authorization: headers['Authorization'] ? 'Bearer [HIDDEN]' : undefined },
    body: options.body,
  });

  try {
    const response = await fetch(url, {
      method,
      headers,
      body: options.body ? JSON.stringify(options.body) : undefined,
    });

    const text = await response.text();
    let data: any;
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      data = { rawText: text };
    }

    // 2. Console Log Response
    if (response.ok) {
      console.log(`✅ [API Response ${response.status}] ${method} ${endpoint}:`, data);
      return data as T;
    } else {
      console.log(`❌ [API Error ${response.status}] ${method} ${endpoint}:`, data);
      const friendlyMessage = formatHumanFriendlyErrorMessage(
        response.status,
        data,
        data.message || data.error,
      );
      throw new ApiError(
        response.status,
        friendlyMessage,
        data.error,
        data.meta,
        data.retryAfter,
      );
    }
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    console.log(`❌ [Network Exception] ${method} ${endpoint}:`, err.message);
    const friendlyNetMessage = formatHumanFriendlyErrorMessage(0, null, err.message);
    throw new ApiError(0, friendlyNetMessage);
  }
}

export const apiClient = {
  get: <T = any>(endpoint: string, options?: { headers?: Record<string, string>; requiresAuth?: boolean }) =>
    request<T>(endpoint, { method: 'GET', ...options }),

  post: <T = any>(
    endpoint: string,
    body?: any,
    options?: { headers?: Record<string, string>; requiresAuth?: boolean; useOnboardingToken?: boolean },
  ) => request<T>(endpoint, { method: 'POST', body, ...options }),

  put: <T = any>(
    endpoint: string,
    body?: any,
    options?: { headers?: Record<string, string>; requiresAuth?: boolean },
  ) => request<T>(endpoint, { method: 'PUT', body, ...options }),

  patch: <T = any>(
    endpoint: string,
    body?: any,
    options?: { headers?: Record<string, string>; requiresAuth?: boolean },
  ) => request<T>(endpoint, { method: 'PATCH', body, ...options }),

  delete: <T = any>(endpoint: string, options?: { headers?: Record<string, string>; requiresAuth?: boolean }) =>
    request<T>(endpoint, { method: 'DELETE', ...options }),

  getBaseUrl: () => BASE_URL,
};
