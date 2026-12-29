import { User } from '@/types';

import { ApiEnvelope, apiRequest } from './apiClient';
import { API_ENDPOINTS } from './apiEndpoints';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
  termsAccepted: boolean;
  termsVersion?: string;
}

export interface AuthTokenBundle {
  accessToken: string;
  refreshToken: string;
  user: User;
}

export interface UpdateProfilePayload {
  fullName: string;
  email: string;
  homeCity?: string;
  bio?: string;
  profileImage?: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

export interface ResetPasswordPayload {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

/**
 * Live authentication & user profile service connected to Wanderly FastAPI backend.
 */
export const authApi = {
  async login(payload: LoginPayload): Promise<ApiEnvelope<AuthTokenBundle>> {
    return apiRequest<AuthTokenBundle>(API_ENDPOINTS.auth.login, {
      method: 'POST',
      body: {
        email: payload.email.trim(),
        password: payload.password,
      },
    });
  },

  async register(payload: RegisterPayload): Promise<ApiEnvelope<AuthTokenBundle>> {
    return apiRequest<AuthTokenBundle>(API_ENDPOINTS.auth.register, {
      method: 'POST',
      body: {
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        password: payload.password,
        confirmPassword: payload.confirmPassword,
        termsAccepted: payload.termsAccepted,
        termsVersion: payload.termsVersion ?? '1.0',
      },
    });
  },

  async getMe(): Promise<ApiEnvelope<User>> {
    return apiRequest<User>(API_ENDPOINTS.auth.me, {
      method: 'GET',
      requiresAuth: true,
    });
  },

  async forgotPassword(email: string): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.auth.forgotPassword, {
      method: 'POST',
      body: { email: email.trim() },
    });
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.auth.resetPassword, {
      method: 'POST',
      body: payload,
    });
  },

  async updateProfile(
    payload: UpdateProfilePayload,
    _currentUser?: User
  ): Promise<ApiEnvelope<User>> {
    void _currentUser;
    return apiRequest<User>(API_ENDPOINTS.users.profile, {
      method: 'PUT',
      requiresAuth: true,
      body: {
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        homeCity: payload.homeCity?.trim() || null,
        bio: payload.bio?.trim() || null,
        profileImage: payload.profileImage?.trim() || null,
      },
    });
  },

  async changePassword(payload: ChangePasswordPayload): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.users.changePassword, {
      method: 'PATCH',
      requiresAuth: true,
      body: payload,
    });
  },

  async logout(refreshToken?: string | null): Promise<ApiEnvelope<null>> {
    return apiRequest<null>(API_ENDPOINTS.auth.logout, {
      method: 'POST',
      requiresAuth: true,
      body: refreshToken ? { refreshToken } : {},
    });
  },
};
