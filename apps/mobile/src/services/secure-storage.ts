import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

const ACCESS_TOKEN_KEY = 'bank_access_token';
const REFRESH_TOKEN_KEY = 'bank_refresh_token';
const ONBOARDING_TOKEN_KEY = 'bank_onboarding_token';
const USER_PROFILE_KEY = 'bank_user_profile';
const REGISTERED_PHONE_KEY = 'bank_registered_phone';
const REGISTERED_CNIC_KEY = 'bank_registered_cnic';

// In-memory fallback for web testing or when secure-store is unavailable
const memoryFallback = new Map<string, string>();

async function setItem(key: string, value: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.setItem(key, value);
    } catch {
      memoryFallback.set(key, value);
    }
    return;
  }
  try {
    await SecureStore.setItemAsync(key, value);
  } catch (err) {
    console.warn(`[SecureStore Warning] Failed to write ${key}:`, err);
    memoryFallback.set(key, value);
  }
}

async function getItem(key: string): Promise<string | null> {
  if (Platform.OS === 'web') {
    try {
      return localStorage.getItem(key) || memoryFallback.get(key) || null;
    } catch {
      return memoryFallback.get(key) || null;
    }
  }
  try {
    return await SecureStore.getItemAsync(key);
  } catch (err) {
    console.warn(`[SecureStore Warning] Failed to read ${key}:`, err);
    return memoryFallback.get(key) || null;
  }
}

async function deleteItem(key: string): Promise<void> {
  if (Platform.OS === 'web') {
    try {
      localStorage.removeItem(key);
    } catch {}
    memoryFallback.delete(key);
    return;
  }
  try {
    await SecureStore.deleteItemAsync(key);
  } catch (err) {
    console.warn(`[SecureStore Warning] Failed to delete ${key}:`, err);
    memoryFallback.delete(key);
  }
}

export const secureStorage = {
  async saveTokens(tokens: { accessToken?: string; refreshToken?: string; onboardingToken?: string }): Promise<void> {
    if (tokens.accessToken) await setItem(ACCESS_TOKEN_KEY, tokens.accessToken);
    if (tokens.refreshToken) await setItem(REFRESH_TOKEN_KEY, tokens.refreshToken);
    if (tokens.onboardingToken) await setItem(ONBOARDING_TOKEN_KEY, tokens.onboardingToken);
  },

  async getAccessToken(): Promise<string | null> {
    return getItem(ACCESS_TOKEN_KEY);
  },

  async getRefreshToken(): Promise<string | null> {
    return getItem(REFRESH_TOKEN_KEY);
  },

  async getOnboardingToken(): Promise<string | null> {
    return getItem(ONBOARDING_TOKEN_KEY);
  },

  async saveUserProfile(user: any): Promise<void> {
    await setItem(USER_PROFILE_KEY, JSON.stringify(user));
  },

  async getUserProfile(): Promise<any | null> {
    const raw = await getItem(USER_PROFILE_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  async saveRegisteredPhone(phone: string): Promise<void> {
    await setItem(REGISTERED_PHONE_KEY, phone);
  },

  async getRegisteredPhone(): Promise<string | null> {
    return getItem(REGISTERED_PHONE_KEY);
  },

  async saveRegisteredCnic(cnic: string): Promise<void> {
    await setItem(REGISTERED_CNIC_KEY, cnic);
  },

  async getRegisteredCnic(): Promise<string | null> {
    return getItem(REGISTERED_CNIC_KEY);
  },

  async clearTokens(): Promise<void> {
    await deleteItem(ACCESS_TOKEN_KEY);
    await deleteItem(REFRESH_TOKEN_KEY);
    await deleteItem(ONBOARDING_TOKEN_KEY);
    await deleteItem(USER_PROFILE_KEY);
  },
};
