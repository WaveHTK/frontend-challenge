export type NetworkId = 'ethereum' | 'polygon' | 'solana';

export type OrderStatus = 'pending' | 'confirmed' | 'rejected';

export type NftArtVariant =
  | 'amber-relic'
  | 'obsidian-forge'
  | 'dune-monolith'
  | 'ember-dusk';

export interface NftEdition {
  id: string;
  label: string;
  priceEth: string;
  availableStock: number;
  totalSupply: number;
}

export interface NftItem {
  id: string;
  title: string;
  collection: string;
  network: NetworkId;
  imageUrl: string;
  artVariant?: NftArtVariant;
  gallery: string[];
  description: string;
  creatorName: string;
  ownerName: string;
  priceEth: string;
  availableStock: number;
  totalSupply: number;
  editions: NftEdition[];
  version: number;
}

export interface CartItem {
  nftId: string;
  editionId: string;
  title: string;
  collection: string;
  network: NetworkId;
  imageUrl: string;
  artVariant?: NftArtVariant;
  unitPriceEth: string;
  quantity: number;
  availableStock: number;
  version: number;
}

export interface CartQuote {
  subtotalEth: string;
  discountEth: string;
  networkFeeEth: string;
  totalEth: string;
  couponCode: string | null;
  quoteVersion: string;
  hasPriceOrStockChanges: boolean;
}

export interface WalletItem {
  id: string;
  label: string;
  address: string;
  network: NetworkId;
  provider: string;
  isPrimary: boolean;
}

export interface OrderSnapshotItem {
  nftId: string;
  editionId: string;
  title: string;
  imageUrl: string;
  unitPriceEth: string;
  quantity: number;
}

export interface OrderRecord {
  id: string;
  idempotencyKey: string;
  status: OrderStatus;
  createdAt: string;
  updatedAt: string;
  version: number;
  txHash: string;
  explorerUrl: string;
  walletId: string;
  network: NetworkId;
  items: OrderSnapshotItem[];
  subtotalEth: string;
  discountEth: string;
  networkFeeEth: string;
  totalEth: string;
  failureReason?: string;
}

export interface UserProfile {
  id: string;
  name: string;
  handle: string;
  email: string;
  avatarUrl: string;
  bio: string;
}

export interface AuthSession {
  token: string;
  expiresAt: string;
  user: UserProfile;
}

export interface ApiErrorResponse {
  code:
    | 'VALIDATION_ERROR'
    | 'UNAUTHORIZED'
    | 'SESSION_EXPIRED'
    | 'FORBIDDEN'
    | 'NOT_FOUND'
    | 'STOCK_CONFLICT'
    | 'QUOTE_STALE'
    | 'IDEMPOTENCY_CONFLICT'
    | 'TRANSIENT_ERROR';
  message: string;
  fieldErrors?: Record<string, string>;
}

export interface RealtimeEnvelope<TPayload> {
  eventId: string;
  resourceId: string;
  version: number;
  occurredAt: string;
  payload: TPayload;
}

export type NftUpdatedPayload = {
  nftId: string;
  priceEth: string;
  availableStock: number;
  editions: NftEdition[];
};

export type OrderUpdatedPayload = {
  orderId: string;
  status: OrderStatus;
  txHash: string;
  failureReason?: string;
};