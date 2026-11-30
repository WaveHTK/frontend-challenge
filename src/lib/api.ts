import axios, { AxiosError } from 'axios';
import { QueryClient } from '@tanstack/react-query';
import type { ApiErrorResponse } from '../features/marketplace/marketplace';

export const SESSION_STORAGE_KEY = 'jungle_nft_session_v1';

export const apiClient = axios.create({
  baseURL: '/api',
  timeout: 8000,
});

apiClient.interceptors.request.use((config) => {
  const rawSession = localStorage.getItem(SESSION_STORAGE_KEY);
  if (rawSession) {
    try {
      const session = JSON.parse(rawSession) as { token?: string };
      if (session.token) {
        config.headers.Authorization = `Bearer ${session.token}`;
      }
    } catch {
      // ignora sessão malformada
    }
  }
  return config;
});

export function parseApiError(error: unknown): ApiErrorResponse {
  if (error instanceof AxiosError && error.response?.data) {
    return error.response.data as ApiErrorResponse;
  }
  if (error instanceof AxiosError && error.code === 'ECONNABORTED') {
    return { code: 'TRANSIENT_ERROR', message: 'Tempo limite esgotado na requisição.' };
  }
  return { code: 'TRANSIENT_ERROR', message: 'Falha de comunicação com o servidor.' };
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 10_000,
      refetchOnWindowFocus: true,
      retry: (failureCount, error) => {
        const parsed = parseApiError(error);
        if (
          parsed.code === 'UNAUTHORIZED' ||
          parsed.code === 'SESSION_EXPIRED' ||
          parsed.code === 'NOT_FOUND'
        ) {
          return false;
        }
        return failureCount < 1;
      },
    },
  },
});