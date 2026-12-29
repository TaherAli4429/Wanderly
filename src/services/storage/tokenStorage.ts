import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import { SECURE_STORAGE_KEYS } from './storageKeys';

const memoryCache = new Map<string, string>();

async function setSecureItem(key: string, value: string): Promise<void> {
  memoryCache.set(key, value);
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.setItem(key, value);
      return;
    }
    await SecureStore.setItemAsync(key, value);
  } catch {
    await AsyncStorage.setItem(key, value);
  }
}

async function getSecureItem(key: string): Promise<string | null> {
  const cached = memoryCache.get(key);
  if (cached !== undefined) {
    return cached;
  }
  try {
    const value =
      Platform.OS === 'web'
        ? await AsyncStorage.getItem(key)
        : await SecureStore.getItemAsync(key);
    if (value !== null) {
      memoryCache.set(key, value);
    }
    return value;
  } catch {
    return AsyncStorage.getItem(key);
  }
}

async function deleteSecureItem(key: string): Promise<void> {
  memoryCache.delete(key);
  try {
    if (Platform.OS === 'web') {
      await AsyncStorage.removeItem(key);
      return;
    }
    await SecureStore.deleteItemAsync(key);
  } catch {
    await AsyncStorage.removeItem(key);
  }
}

export const tokenStorage = {
  async saveSession(accessToken: string, refreshToken: string, userJson: string): Promise<void> {
    await Promise.all([
      setSecureItem(SECURE_STORAGE_KEYS.accessToken, accessToken),
      setSecureItem(SECURE_STORAGE_KEYS.refreshToken, refreshToken),
      setSecureItem(SECURE_STORAGE_KEYS.userData, userJson),
    ]);
  },

  async saveUserJson(userJson: string): Promise<void> {
    await setSecureItem(SECURE_STORAGE_KEYS.userData, userJson);
  },

  async getAccessToken(): Promise<string | null> {
    return getSecureItem(SECURE_STORAGE_KEYS.accessToken);
  },

  async getRefreshToken(): Promise<string | null> {
    return getSecureItem(SECURE_STORAGE_KEYS.refreshToken);
  },

  async getUserJson(): Promise<string | null> {
    return getSecureItem(SECURE_STORAGE_KEYS.userData);
  },

  async clearSession(): Promise<void> {
    await Promise.all([
      deleteSecureItem(SECURE_STORAGE_KEYS.accessToken),
      deleteSecureItem(SECURE_STORAGE_KEYS.refreshToken),
      deleteSecureItem(SECURE_STORAGE_KEYS.userData),
    ]);
  },

  async saveRememberMe(enabled: boolean, email: string): Promise<void> {
    await setSecureItem(SECURE_STORAGE_KEYS.rememberMeEnabled, enabled ? 'true' : 'false');
    if (enabled && email.trim().length > 0) {
      await setSecureItem(SECURE_STORAGE_KEYS.rememberedEmail, email.trim());
    } else if (!enabled) {
      await deleteSecureItem(SECURE_STORAGE_KEYS.rememberedEmail);
    }
  },

  async getRememberedCredentials(): Promise<{ rememberMe: boolean; email: string }> {
    const [enabledRaw, email] = await Promise.all([
      getSecureItem(SECURE_STORAGE_KEYS.rememberMeEnabled),
      getSecureItem(SECURE_STORAGE_KEYS.rememberedEmail),
    ]);
    return {
      rememberMe: enabledRaw === 'true',
      email: email ?? '',
    };
  },
};
