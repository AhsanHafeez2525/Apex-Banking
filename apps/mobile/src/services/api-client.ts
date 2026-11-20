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
      console.error(`❌ [API Error ${response.status}] ${method} ${endpoint}:`, data);
      throw new ApiError(
        response.status,
        data.message || data.error || `Request failed with status ${response.status}`,
        data.error,
        data.meta,
        data.retryAfter,
      );
    }
  } catch (err: any) {
    if (err instanceof ApiError) {
      throw err;
    }
    console.error(`❌ [Network/Fetch Exception] ${method} ${endpoint}:`, err.message);
    throw new ApiError(0, err.message || 'Network connection failed. Is the API server running?');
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

  delete: <T = any>(endpoint: string, options?: { headers?: Record<string, string>; requiresAuth?: boolean }) =>
    request<T>(endpoint, { method: 'DELETE', ...options }),

  getBaseUrl: () => BASE_URL,
};
