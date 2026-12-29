import { tokenStorage } from '../storage/tokenStorage';
import { API_ENDPOINTS } from './apiEndpoints';

/**
 * Wanderly HTTP client connecting to the Python FastAPI backend while
 * keeping the standard ApiEnvelope<T> contract intact.
 */

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: PaginationMeta;
}

export class ApiServiceError extends Error {
  readonly statusCode: number;

  constructor(message: string, statusCode = 400) {
    super(message);
    this.name = 'ApiServiceError';
    this.statusCode = statusCode;
  }
}

export function simulateNetworkDelay(ms = 320): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

const DEFAULT_TIMEOUT_MS = 12000;

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  requiresAuth?: boolean;
  skipRefresh?: boolean;
  timeoutMs?: number;
  headers?: Record<string, string>;
}

interface RefreshedTokenPayload {
  accessToken: string;
  refreshToken: string;
  user: Record<string, unknown>;
}

type SessionExpiredListener = () => void;
let sessionExpiredListener: SessionExpiredListener | null = null;

export function registerSessionExpiredListener(listener: SessionExpiredListener | null): void {
  sessionExpiredListener = listener;
}

let inFlightRefresh: Promise<string | null> | null = null;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

async function performTokenRefresh(): Promise<string | null> {
  const refreshToken = await tokenStorage.getRefreshToken();
  if (!refreshToken) {
    await tokenStorage.clearSession();
    sessionExpiredListener?.();
    return null;
  }

  try {
    const response = await fetchWithTimeout(
      API_ENDPOINTS.auth.refresh,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ refreshToken }),
      },
      DEFAULT_TIMEOUT_MS
    );

    if (!response.ok) {
      await tokenStorage.clearSession();
      sessionExpiredListener?.();
      return null;
    }

    const envelope = (await response.json()) as ApiEnvelope<RefreshedTokenPayload | null>;
    if (!envelope.success || !envelope.data?.accessToken || !envelope.data?.refreshToken) {
      await tokenStorage.clearSession();
      sessionExpiredListener?.();
      return null;
    }

    await tokenStorage.saveSession(
      envelope.data.accessToken,
      envelope.data.refreshToken,
      JSON.stringify(envelope.data.user)
    );
    return envelope.data.accessToken;
  } catch {
    return null;
  }
}

async function refreshAccessTokenSingleFlight(): Promise<string | null> {
  if (!inFlightRefresh) {
    inFlightRefresh = performTokenRefresh().finally(() => {
      inFlightRefresh = null;
    });
  }
  return inFlightRefresh;
}

export async function apiRequest<T>(
  url: string,
  options: RequestOptions = {}
): Promise<ApiEnvelope<T>> {
  const {
    method = 'GET',
    body,
    requiresAuth = false,
    skipRefresh = false,
    timeoutMs = DEFAULT_TIMEOUT_MS,
    headers: customHeaders = {},
  } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
    ...customHeaders,
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (requiresAuth) {
    const accessToken = await tokenStorage.getAccessToken();
    if (!accessToken) {
      sessionExpiredListener?.();
      throw new ApiServiceError('Your session has expired. Please log in again.', 401);
    }
    headers.Authorization = `Bearer ${accessToken}`;
  }

  let response: Response;
  try {
    response = await fetchWithTimeout(
      url,
      {
        method,
        headers,
        body: body !== undefined ? JSON.stringify(body) : undefined,
      },
      timeoutMs
    );
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    throw new ApiServiceError(
      isAbort
        ? 'Request timed out. Please check your connection and try again.'
        : 'Unable to reach the Wanderly server. Verify FastAPI is running and check your network/API URL.',
      0
    );
  }

  if (response.status === 401 && requiresAuth && !skipRefresh) {
    const freshAccessToken = await refreshAccessTokenSingleFlight();
    if (freshAccessToken) {
      return apiRequest<T>(url, {
        ...options,
        skipRefresh: true,
        headers: {
          ...customHeaders,
          Authorization: `Bearer ${freshAccessToken}`,
        },
      });
    }
    throw new ApiServiceError('Your session has expired. Please log in again.', 401);
  }

  let parsedBody: ApiEnvelope<T> | null = null;
  try {
    parsedBody = (await response.json()) as ApiEnvelope<T>;
  } catch {
    parsedBody = null;
  }

  if (!response.ok || !parsedBody?.success) {
    const fallbackMessage =
      response.status >= 500
        ? 'Server error. Please try again shortly.'
        : 'Request failed. Please check your details.';
    throw new ApiServiceError(
      parsedBody?.message || fallbackMessage,
      response.status || 400
    );
  }

  return parsedBody;
}
