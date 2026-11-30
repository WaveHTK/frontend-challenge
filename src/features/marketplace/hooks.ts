import { useEffect, useState } from 'react';
import { useMutation, useQuery } from '@tanstack/react-query';
import type {
  AuthSession,
  CartItem,
  CartQuote,
  NetworkId,
  NftItem,
  OrderRecord,
  UserProfile,
  WalletItem,
} from './marketplace';
import { apiClient, parseApiError, queryClient, SESSION_STORAGE_KEY } from '../../lib/api';
import { realtimeManager, type RealtimeConnectionStatus } from '../../lib/realtime';

export interface CatalogFilters {
  search: string;
  collection: string;
  network: string;
  maxPrice: string;
  sort: string;
}

export function useRealtimeStatus(): RealtimeConnectionStatus {
  const [status, setStatus] = useState<RealtimeConnectionStatus>(() =>
    realtimeManager.getStatus(),
  );

  useEffect(() => {
    return realtimeManager.subscribeStatus(setStatus);
  }, []);

  return status;
}

export function useNftsQuery(filters: CatalogFilters) {
  return useQuery({
    queryKey: ['nfts', filters],
    queryFn: async () => {
      const { data } = await apiClient.get<{ items: NftItem[]; total: number }>('/nfts', {
        params: {
          search: filters.search || undefined,
          collection:
            filters.collection && filters.collection !== 'all' ? filters.collection : undefined,
          network: filters.network && filters.network !== 'all' ? filters.network : undefined,
          maxPrice: filters.maxPrice || undefined,
          sort: filters.sort || 'featured',
        },
      });
      return data;
    },
  });
}

export function useNftDetailQuery(nftId: string) {
  return useQuery({
    queryKey: ['nft', nftId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ item: NftItem }>(`/nfts/${nftId}`);
      return data.item;
    },
    enabled: Boolean(nftId),
  });
}

export function useCartQuery() {
  return useQuery({
    queryKey: ['cart'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ items: CartItem[]; quote: CartQuote }>('/cart');
      return data;
    },
  });
}

export function useAddToCartMutation() {
  return useMutation({
    mutationFn: async (payload: { nftId: string; editionId?: string; quantity?: number }) => {
      const { data } = await apiClient.post<{ items: CartItem[]; quote: CartQuote }>(
        '/cart/items',
        payload,
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
    },
  });
}

export function useUpdateCartItemMutation() {
  return useMutation({
    mutationFn: async (payload: { nftId: string; editionId?: string; quantity: number }) => {
      const { data } = await apiClient.patch<{ items: CartItem[]; quote: CartQuote }>(
        `/cart/items/${payload.nftId}`,
        { quantity: payload.quantity, editionId: payload.editionId },
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
    },
  });
}

export function useRemoveCartItemMutation() {
  return useMutation({
    mutationFn: async (nftId: string) => {
      const { data } = await apiClient.delete<{ items: CartItem[]; quote: CartQuote }>(
        `/cart/items/${nftId}`,
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
    },
  });
}

export function useApplyCouponMutation() {
  return useMutation({
    mutationFn: async (code: string) => {
      const { data } = await apiClient.post<{ items: CartItem[]; quote: CartQuote }>(
        '/cart/coupon',
        { code },
      );
      return data;
    },
    onSuccess: (data) => {
      queryClient.setQueryData(['cart'], data);
    },
  });
}

export function useCreateOrderMutation() {
  return useMutation({
    mutationFn: async (payload: {
      walletId?: string;
      network?: NetworkId;
      idempotencyKey: string;
    }) => {
      const { data } = await apiClient.post<{ order: OrderRecord; idempotentReplay: boolean }>(
        '/checkout/orders',
        { walletId: payload.walletId, network: payload.network },
        {
          headers: {
            'Idempotency-Key': payload.idempotencyKey,
          },
        },
      );
      return data;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['cart'] });
      queryClient.invalidateQueries({ queryKey: ['nfts'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useOrdersQuery(enabled = true) {
  return useQuery({
    queryKey: ['orders'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ orders: OrderRecord[] }>('/orders');
      return data.orders;
    },
    enabled,
  });
}

export function useOrderDetailQuery(orderId: string, enabled = true) {
  return useQuery({
    queryKey: ['order', orderId],
    queryFn: async () => {
      const { data } = await apiClient.get<{ order: OrderRecord }>(`/orders/${orderId}`);
      return data.order;
    },
    enabled: Boolean(orderId) && enabled,
  });
}

export function useProfileQuery() {
  return useQuery({
    queryKey: ['profile'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ profile: UserProfile }>('/profile');
      return data.profile;
    },
    retry: false,
  });
}

export function useUpdateProfileMutation() {
  return useMutation({
    mutationFn: async (payload: { name: string; handle: string; bio: string }) => {
      const { data } = await apiClient.patch<{ profile: UserProfile }>('/profile', payload);
      return data.profile;
    },
    onSuccess: (profile) => {
      queryClient.setQueryData(['profile'], profile);
    },
  });
}

export function useWalletsQuery(enabled = true) {
  return useQuery({
    queryKey: ['wallets'],
    queryFn: async () => {
      const { data } = await apiClient.get<{ wallets: WalletItem[] }>('/wallets');
      return data.wallets;
    },
    enabled,
  });
}

export function useCreateWalletMutation() {
  return useMutation({
    mutationFn: async (payload: {
      label: string;
      address: string;
      network: NetworkId;
      provider?: string;
    }) => {
      const { data } = await apiClient.post<{ wallet: WalletItem }>('/wallets', payload);
      return data.wallet;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
    },
  });
}

export function useSetPrimaryWalletMutation() {
  return useMutation({
    mutationFn: async (walletId: string) => {
      const { data } = await apiClient.patch<{ wallets: WalletItem[] }>(
        `/wallets/${walletId}/primary`,
      );
      return data.wallets;
    },
    onSuccess: (wallets) => {
      queryClient.setQueryData(['wallets'], wallets);
    },
  });
}

export function useDeleteWalletMutation() {
  return useMutation({
    mutationFn: async (walletId: string) => {
      const { data } = await apiClient.delete<{ wallets: WalletItem[] }>(`/wallets/${walletId}`);
      return data.wallets;
    },
    onSuccess: (wallets) => {
      queryClient.setQueryData(['wallets'], wallets);
    },
  });
}

export function useLoginMutation() {
  return useMutation({
    mutationFn: async (payload: { email: string; password: string }) => {
      const { data } = await apiClient.post<{ session: AuthSession }>('/auth/login', payload);
      return data.session;
    },
    onSuccess: (session) => {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useLogoutMutation() {
  return useMutation({
    mutationFn: async () => {
      await apiClient.post('/auth/logout');
    },
    onSuccess: () => {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      queryClient.invalidateQueries({ queryKey: ['profile'] });
      queryClient.invalidateQueries({ queryKey: ['wallets'] });
      queryClient.invalidateQueries({ queryKey: ['orders'] });
    },
  });
}

export function useResetScenarioMutation() {
  return useMutation({
    mutationFn: async (scenario: string) => {
      const { data } = await apiClient.post<{
        ok: boolean;
        scenario: string;
        session?: AuthSession | null;
      }>('/debug/reset', { scenario });
      return data;
    },
    onSuccess: (data) => {
      if (data.session) {
        localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(data.session));
      } else if (data.scenario === 'expired-session') {
        localStorage.removeItem(SESSION_STORAGE_KEY);
      }
      queryClient.invalidateQueries();
    },
  });
}

export { parseApiError };