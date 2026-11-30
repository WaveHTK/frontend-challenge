import axios, { AxiosError, type AxiosResponse, type InternalAxiosRequestConfig } from 'axios';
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
      const session = JSON.parse(rawSession) as { token?: string; accessToken?: string };
      const token = session.token || session.accessToken;
      if (token) {
        config.headers.Authorization = `Bearer ${token}`;
      }
    } catch {
      // ignora sessão malformada
    }
  }
  return config;
});

const FALLBACK_NFTS = [
  {
    id: 'nft-1',
    name: 'Cyber Miau X-99',
    title: 'Cyber Miau X-99',
    priceEth: '0.2500',
    stock: 4,
    featured: true,
    image: "/Nft's/nft1.png",
    imageUrl: "/Nft's/nft1.png",
    thumbnail: "/Nft's/nft1.png",
    network: 'ethereum',
    collection: 'Jungle Cats',
  },
  {
    id: 'nft-2',
    name: 'Gato Forge #02',
    title: 'Gato Forge #02',
    priceEth: '0.1800',
    stock: 7,
    featured: true,
    image: "/Nft's/nft2.png",
    imageUrl: "/Nft's/nft2.png",
    thumbnail: "/Nft's/nft2.png",
    network: 'ethereum',
    collection: 'Jungle Cats',
  },
  {
    id: 'nft-3',
    name: 'Felino Neon #03',
    title: 'Felino Neon #03',
    priceEth: '0.3200',
    stock: 2,
    featured: true,
    image: "/Nft's/nft3.png",
    imageUrl: "/Nft's/nft3.png",
    thumbnail: "/Nft's/nft3.png",
    network: 'polygon',
    collection: 'Jungle Cats',
  },
  {
    id: 'nft-4',
    name: 'Mestre da Selva #04',
    title: 'Mestre da Selva #04',
    priceEth: '0.4100',
    stock: 5,
    featured: true,
    image: "/Nft's/nft4.png",
    imageUrl: "/Nft's/nft4.png",
    thumbnail: "/Nft's/nft4.png",
    network: 'arbitrum',
    collection: 'Jungle Cats',
  },
];

const FALLBACK_PROFILE = {
  id: 'demo-user',
  name: 'Lucas Demo',
  handle: '@lucas_jungle',
  bio: 'Colecionador na Jungle Forge.',
  walletAddress: '0x71C...9A2F',
  balanceEth: '2.5000',
};

const FALLBACK_CART = {
  items: [],
  quote: {
    subtotalEth: '0.0000',
    discountEth: '0.0000',
    networkFeeEth: '0.0000',
    totalEth: '0.0000',
    itemCount: 0,
  },
};

function buildMockResponse(
  config: InternalAxiosRequestConfig,
  status = 200,
): AxiosResponse {
  const url = config.url ?? '';
  let data: unknown = {};

  if (url.includes('/nfts')) {
    data = {
      items: FALLBACK_NFTS,
      total: FALLBACK_NFTS.length,
    };
  } else if (url.includes('/profile')) {
    data = {
      profile: FALLBACK_PROFILE,
    };
  } else if (url.includes('/cart')) {
    data = FALLBACK_CART;
  } else if (url.includes('/auth/login')) {
    let email = 'lucas@junglegaming.io';
    try {
      const parsedBody =
        typeof config.data === 'string' ? JSON.parse(config.data) : config.data;
      if (parsedBody?.email) {
        email = String(parsedBody.email);
      }
    } catch {
      // mantém e-mail padrão
    }

    const displayName = email.toLowerCase().includes('marina') ? 'Marina Demo' : 'Lucas Demo';

    data = {
      session: {
        token: 'demo-session-token',
        accessToken: 'demo-session-token',
        expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
        user: {
          ...FALLBACK_PROFILE,
          name: displayName,
          email,
        },
      },
    };
  } else if (url.includes('/auth/logout')) {
    data = { ok: true };
  } else if (url.includes('/orders')) {
    data = { orders: [] };
  } else if (url.includes('/wallets')) {
    data = { wallets: [] };
  }

  return {
    data,
    status,
    statusText: 'OK (Fallback)',
    headers: {},
    config,
  };
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (error instanceof AxiosError && error.config) {
      const status = error.response?.status;
      if (status === 404 || !error.response) {
        return Promise.resolve(buildMockResponse(error.config));
      }
    }
    return Promise.reject(error);
  },
);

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