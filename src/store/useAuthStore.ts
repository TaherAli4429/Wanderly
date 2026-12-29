import { create } from 'zustand';

import {
  ApiServiceError,
  registerSessionExpiredListener,
} from '@/services/api/apiClient';
import {
  authApi,
  ChangePasswordPayload,
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '@/services/api/authApi';
import { tokenStorage } from '@/services/storage/tokenStorage';
import { User } from '@/types';

interface SessionHooks {
  onAuthenticated?: () => Promise<void> | void;
  onCleared?: () => void;
}

let sessionHooks: SessionHooks = {};

export function registerAuthSessionHooks(hooks: SessionHooks): void {
  sessionHooks = hooks;
  registerSessionExpiredListener(() => {
    useAuthStore.setState({
      user: null,
      isAuthenticated: false,
      errorMessage: null,
    });
    sessionHooks.onCleared?.();
  });
}

interface AuthState {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  isHydrated: boolean;
  errorMessage: string | null;
  rememberMe: boolean;
  rememberedEmail: string;
  hydrate: () => Promise<void>;
  refreshCurrentUser: () => Promise<void>;
  setRememberMe: (value: boolean) => void;
  clearError: () => void;
  login: (
    payload: LoginPayload & { rememberMe: boolean; requireAdmin?: boolean }
  ) => Promise<boolean>;
  register: (payload: RegisterPayload) => Promise<boolean>;
  forgotPassword: (
    email: string
  ) => Promise<{ ok: boolean; message: string; previewNotice?: string }>;
  updateProfile: (payload: UpdateProfilePayload) => Promise<boolean>;
  changePassword: (payload: ChangePasswordPayload) => Promise<{ ok: boolean; message: string }>;
  incrementReviewCount: () => void;
  logout: () => Promise<void>;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  isAuthenticated: false,
  isLoading: false,
  isHydrated: false,
  errorMessage: null,
  rememberMe: false,
  rememberedEmail: '',

  hydrate: async () => {
    try {
      const [accessToken, userJson, remembered] = await Promise.all([
        tokenStorage.getAccessToken(),
        tokenStorage.getUserJson(),
        tokenStorage.getRememberedCredentials(),
      ]);

      let parsedUser: User | null = null;
      if (userJson) {
        try {
          parsedUser = JSON.parse(userJson) as User;
        } catch {
          parsedUser = null;
        }
      }

      const hasSession = Boolean(accessToken && parsedUser);
      set({
        user: hasSession ? parsedUser : null,
        isAuthenticated: hasSession,
        rememberMe: remembered.rememberMe,
        rememberedEmail: remembered.email,
        isHydrated: true,
      });

      if (hasSession) {
        void get().refreshCurrentUser();
      }
    } catch {
      set({ isHydrated: true });
    }
  },

  refreshCurrentUser: async () => {
    try {
      const res = await authApi.getMe();
      await tokenStorage.saveUserJson(JSON.stringify(res.data));
      set({ user: res.data, isAuthenticated: true });
    } catch (error) {
      if (
        error instanceof ApiServiceError &&
        (error.statusCode === 401 || error.statusCode === 403)
      ) {
        await tokenStorage.clearSession();
        set({ user: null, isAuthenticated: false });
        sessionHooks.onCleared?.();
      }
    }
  },

  setRememberMe: (value) => set({ rememberMe: value }),

  clearError: () => set({ errorMessage: null }),

  login: async ({ email, password, rememberMe, requireAdmin = false }) => {
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await authApi.login({ email, password });
      const { accessToken, refreshToken, user } = res.data;

      if (requireAdmin && !user.isAdmin) {
        set({
          user: null,
          isAuthenticated: false,
          isLoading: false,
          errorMessage: 'Admin access denied',
        });
        return false;
      }

      sessionHooks.onCleared?.();
      await Promise.all([
        tokenStorage.saveSession(accessToken, refreshToken, JSON.stringify(user)),
        tokenStorage.saveRememberMe(rememberMe, email),
      ]);

      set({
        user,
        isAuthenticated: true,
        isLoading: false,
        rememberMe,
        rememberedEmail: rememberMe ? email.trim() : '',
      });
      void sessionHooks.onAuthenticated?.();
      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Login failed. Please check your credentials.';
      set({ isLoading: false, errorMessage: message });
      return false;
    }
  },

  register: async (payload) => {
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await authApi.register(payload);
      const { accessToken, refreshToken, user } = res.data;

      sessionHooks.onCleared?.();
      await tokenStorage.saveSession(accessToken, refreshToken, JSON.stringify(user));

      set({
        user,
        isAuthenticated: true,
        isLoading: false,
      });
      void sessionHooks.onAuthenticated?.();
      return true;
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : 'Registration failed. Please check your details.';
      set({ isLoading: false, errorMessage: message });
      return false;
    }
  },

  forgotPassword: async (email) => {
    try {
      const res = await authApi.forgotPassword(email);
      return {
        ok: true,
        message: res.message,
      };
    } catch (error) {
      return {
        ok: false,
        message:
          error instanceof Error ? error.message : 'Unable to process reset request.',
      };
    }
  },

  updateProfile: async (payload) => {
    const current = get().user;
    if (!current) return false;
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await authApi.updateProfile(payload, current);
      await tokenStorage.saveUserJson(JSON.stringify(res.data));
      set({ user: res.data, isLoading: false });
      return true;
    } catch (error) {
      set({
        isLoading: false,
        errorMessage: error instanceof Error ? error.message : 'Failed to update profile.',
      });
      return false;
    }
  },

  changePassword: async (payload) => {
    set({ isLoading: true, errorMessage: null });
    try {
      const res = await authApi.changePassword(payload);
      await tokenStorage.clearSession();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
      });
      sessionHooks.onCleared?.();
      return { ok: true, message: res.message };
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Failed to update password.';
      set({ isLoading: false, errorMessage: message });
      return { ok: false, message };
    }
  },

  incrementReviewCount: () => {
    const current = get().user;
    if (!current) return;
    const updated: User = { ...current, reviewsCount: current.reviewsCount + 1 };
    set({ user: updated });
    void tokenStorage.saveUserJson(JSON.stringify(updated));
  },

  logout: async () => {
    set({ isLoading: true });
    try {
      const refreshToken = await tokenStorage.getRefreshToken();
      await authApi.logout(refreshToken);
    } catch {
      // Proceed to clear local session tokens even if remote token already expired or offline.
    } finally {
      await tokenStorage.clearSession();
      set({
        user: null,
        isAuthenticated: false,
        isLoading: false,
        errorMessage: null,
      });
      sessionHooks.onCleared?.();
    }
  },
}));
