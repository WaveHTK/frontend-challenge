import axios, {
  AxiosError,
  type AxiosResponse,
  type InternalAxiosRequestConfig,
} from 'axios';
import { QueryClient } from '@tanstack/react-query';
import type {
  ApiErrorResponse,
  AuthSession,
  CartItem,
  CartQuote,
  NetworkId,
  NftItem,
  OrderRecord,
  UserProfile,
  WalletItem,
} from '../features/marketplace/marketplace';

export const SESSION_STORAGE_KEY = 'jungle_nft_session_v1';
const MOCK_DB_STORAGE_KEY = 'jungle_nft_mock_db_v1';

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

interface MockDatabase {
  nfts: NftItem[];
  cartItems: CartItem[];
  couponCode: string | null;
  profile: UserProfile;
  wallets: WalletItem[];
  orders: OrderRecord[];
}

function createInitialDb(): MockDatabase {
  return {
    nfts: [
      {
        id: 'nft-1',
        title: 'Cyber Miau X-99',
        collection: 'Jungle Cats',
        network: 'ethereum',
        imageUrl: "/Nft's/nft1.png",
        artVariant: 'amber-relic',
        gallery: ["/Nft's/nft1.png"],
        description: 'Relíquia digital felina da série Cyber Miau na Jungle Forge.',
        creatorName: 'Jungle Studio',
        ownerName: 'Jungle Forge Vault',
        priceEth: '0.2500',
        availableStock: 4,
        totalSupply: 10,
        editions: [
          {
            id: 'ed-1-std',
            label: 'Standard Edition',
            priceEth: '0.2500',
            availableStock: 4,
            totalSupply: 10,
          },
        ],
        version: 1,
      },
      {
        id: 'nft-2',
        title: 'Gato Forge #02',
        collection: 'Jungle Cats',
        network: 'ethereum',
        imageUrl: "/Nft's/nft2.png",
        artVariant: 'obsidian-forge',
        gallery: ["/Nft's/nft2.png"],
        description: 'Edição forjada em órbita com estética espacial retro.',
        creatorName: 'Jungle Studio',
        ownerName: 'Jungle Forge Vault',
        priceEth: '0.1800',
        availableStock: 7,
        totalSupply: 15,
        editions: [
          {
            id: 'ed-2-std',
            label: 'Standard Edition',
            priceEth: '0.1800',
            availableStock: 7,
            totalSupply: 15,
          },
        ],
        version: 1,
      },
      {
        id: 'nft-3',
        title: 'Felino Neon #03',
        collection: 'Jungle Cats',
        network: 'polygon',
        imageUrl: "/Nft's/nft3.png",
        artVariant: 'dune-monolith',
        gallery: ["/Nft's/nft3.png"],
        description: 'Visual cyberpunk com visor vermelho e alta velocidade.',
        creatorName: 'Jungle Studio',
        ownerName: 'Jungle Forge Vault',
        priceEth: '0.3200',
        availableStock: 3,
        totalSupply: 8,
        editions: [
          {
            id: 'ed-3-std',
            label: 'Standard Edition',
            priceEth: '0.3200',
            availableStock: 3,
            totalSupply: 8,
          },
        ],
        version: 1,
      },
      {
        id: 'nft-4',
        title: 'Mestre da Selva #04',
        collection: 'Jungle Cats',
        network: 'solana',
        imageUrl: "/Nft's/nft4.png",
        artVariant: 'ember-dusk',
        gallery: ["/Nft's/nft4.png"],
        description: 'Guardião lendário da selva com armadura de batalha.',
        creatorName: 'Jungle Studio',
        ownerName: 'Jungle Forge Vault',
        priceEth: '0.4100',
        availableStock: 5,
        totalSupply: 10,
        editions: [
          {
            id: 'ed-4-std',
            label: 'Standard Edition',
            priceEth: '0.4100',
            availableStock: 5,
            totalSupply: 10,
          },
        ],
        version: 1,
      },
    ],
    cartItems: [],
    couponCode: null,
    profile: {
      id: 'user-lucas',
      name: 'Lucas Demo',
      handle: '@lucas_jungle',
      email: 'lucas@junglegaming.io',
      avatarUrl: "/Nft's/nft1.png",
      bio: 'Colecionador na Jungle Forge.',
    },
    wallets: [
      {
        id: 'wallet-1',
        label: 'Carteira Principal',
        address: '0x71C9A4B82E10F4429D08C31A55B9012E7F449A2F',
        network: 'ethereum',
        provider: 'MetaMask',
        isPrimary: true,
      },
    ],
    orders: [],
  };
}

function loadDb(): MockDatabase {
  try {
    const raw = localStorage.getItem(MOCK_DB_STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<MockDatabase>;
      const initial = createInitialDb();
      return {
        nfts: Array.isArray(parsed.nfts) && parsed.nfts.length > 0 ? parsed.nfts : initial.nfts,
        cartItems: Array.isArray(parsed.cartItems) ? parsed.cartItems : [],
        couponCode: typeof parsed.couponCode === 'string' ? parsed.couponCode : null,
        profile: parsed.profile ? { ...initial.profile, ...parsed.profile } : initial.profile,
        wallets: Array.isArray(parsed.wallets) ? parsed.wallets : initial.wallets,
        orders: Array.isArray(parsed.orders) ? parsed.orders : [],
      };
    }
  } catch {
    // ignora storage inválido
  }
  const initial = createInitialDb();
  saveDb(initial);
  return initial;
}

function saveDb(db: MockDatabase): void {
  try {
    localStorage.setItem(MOCK_DB_STORAGE_KEY, JSON.stringify(db));
  } catch {
    // ignora erro de quota
  }
}

function computeQuote(items: CartItem[], couponCode: string | null): CartQuote {
  const subtotalNum = items.reduce(
    (sum, item) => sum + Number(item.unitPriceEth || 0) * item.quantity,
    0,
  );
  const discountRate =
    couponCode && couponCode.trim().toUpperCase() === 'JUNGLE10' ? 0.1 : 0;
  const discountNum = subtotalNum * discountRate;
  const afterDiscount = Math.max(0, subtotalNum - discountNum);
  const networkFeeNum = items.length > 0 ? 0.005 : 0;
  const totalNum = afterDiscount + networkFeeNum;

  return {
    subtotalEth: subtotalNum.toFixed(4),
    discountEth: discountNum.toFixed(4),
    networkFeeEth: networkFeeNum.toFixed(4),
    totalEth: totalNum.toFixed(4),
    couponCode: discountRate > 0 ? 'JUNGLE10' : null,
    quoteVersion: `q-${Date.now()}`,
    hasPriceOrStockChanges: false,
  };
}

function parseBody(raw: unknown): Record<string, unknown> {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  if (typeof raw === 'object') {
    return raw as Record<string, unknown>;
  }
  return {};
}

function syncNftStock(db: MockDatabase, nftId: string, editionId?: string): void {
  const nft = db.nfts.find((item) => item.id === nftId);
  if (!nft) return;

  const reservedInCart = db.cartItems
    .filter((c) => c.nftId === nftId && (!editionId || c.editionId === editionId))
    .reduce((acc, c) => acc + c.quantity, 0);

  const orderedTotal = db.orders
    .filter((o) => o.status !== 'rejected')
    .flatMap((o) => o.items)
    .filter((i) => i.nftId === nftId && (!editionId || i.editionId === editionId))
    .reduce((acc, i) => acc + i.quantity, 0);

  const baseEdition = nft.editions[0];
  const supply = baseEdition ? baseEdition.totalSupply : nft.totalSupply;
  const remaining = Math.max(0, supply - reservedInCart - orderedTotal);

  nft.availableStock = remaining;
  nft.editions = nft.editions.map((ed, idx) =>
    idx === 0 ? { ...ed, availableStock: remaining } : ed,
  );
  nft.version += 1;

  db.cartItems = db.cartItems.map((c) =>
    c.nftId === nftId ? { ...c, availableStock: remaining } : c,
  );
}

function hasActiveSession(): boolean {
  const rawSession = localStorage.getItem(SESSION_STORAGE_KEY);
  if (!rawSession) return false;
  try {
    const parsed = JSON.parse(rawSession) as { token?: string };
    return Boolean(parsed?.token);
  } catch {
    return false;
  }
}

function handleMockRequest(config: InternalAxiosRequestConfig): unknown {
  const method = (config.method ?? 'get').toLowerCase();
  const rawUrl = config.url ?? '';
  const path = rawUrl.split('?')[0];
  const body = parseBody(config.data);
  const db = loadDb();

  // --- NFTs ---
  if (path === '/nfts' && method === 'get') {
    const params = (config.params ?? {}) as Record<string, string | undefined>;
    let list = [...db.nfts];
    if (params.search) {
      const q = params.search.toLowerCase();
      list = list.filter(
        (n) =>
          n.title.toLowerCase().includes(q) || n.collection.toLowerCase().includes(q),
      );
    }
    if (params.collection) {
      list = list.filter(
        (n) => n.collection.toLowerCase() === params.collection!.toLowerCase(),
      );
    }
    if (params.network) {
      list = list.filter(
        (n) => n.network.toLowerCase() === params.network!.toLowerCase(),
      );
    }
    if (params.maxPrice) {
      const max = Number(params.maxPrice);
      if (!Number.isNaN(max)) {
        list = list.filter((n) => Number(n.priceEth) <= max);
      }
    }
    return { items: list, total: list.length };
  }

  const nftDetailMatch = path.match(/^\/nfts\/([^/]+)$/);
  if (nftDetailMatch && method === 'get') {
    const nft = db.nfts.find((n) => n.id === nftDetailMatch[1]) ?? db.nfts[0];
    return { item: nft };
  }

  // --- Cart ---
  if (path === '/cart' && method === 'get') {
    return {
      items: db.cartItems,
      quote: computeQuote(db.cartItems, db.couponCode),
    };
  }

  if (path === '/cart/items' && method === 'post') {
    const nftId = String(body.nftId ?? '');
    const quantityToAdd = Math.max(1, Number(body.quantity ?? 1));
    const nft = db.nfts.find((n) => n.id === nftId);

    if (!nft) {
      return {
        items: db.cartItems,
        quote: computeQuote(db.cartItems, db.couponCode),
      };
    }

    const editionId = String(body.editionId ?? nft.editions[0]?.id ?? 'ed-std');
    const existing = db.cartItems.find(
      (c) => c.nftId === nft.id && c.editionId === editionId,
    );

    if (existing) {
      existing.quantity += quantityToAdd;
    } else {
      db.cartItems.push({
        nftId: nft.id,
        editionId,
        title: nft.title,
        collection: nft.collection,
        network: nft.network,
        imageUrl: nft.imageUrl,
        artVariant: nft.artVariant,
        unitPriceEth: nft.priceEth,
        quantity: quantityToAdd,
        availableStock: nft.availableStock,
        version: nft.version,
      });
    }

    syncNftStock(db, nft.id, editionId);
    saveDb(db);

    return {
      items: db.cartItems,
      quote: computeQuote(db.cartItems, db.couponCode),
    };
  }

  const cartItemMatch = path.match(/^\/cart\/items\/([^/]+)$/);
  if (cartItemMatch && method === 'patch') {
    const nftId = cartItemMatch[1];
    const nextQty = Number(body.quantity ?? 1);
    if (nextQty <= 0) {
      db.cartItems = db.cartItems.filter((c) => c.nftId !== nftId);
    } else {
      db.cartItems = db.cartItems.map((c) =>
        c.nftId === nftId ? { ...c, quantity: nextQty } : c,
      );
    }
    syncNftStock(db, nftId);
    saveDb(db);
    return {
      items: db.cartItems,
      quote: computeQuote(db.cartItems, db.couponCode),
    };
  }

  if (cartItemMatch && method === 'delete') {
    const nftId = cartItemMatch[1];
    db.cartItems = db.cartItems.filter((c) => c.nftId !== nftId);
    syncNftStock(db, nftId);
    saveDb(db);
    return {
      items: db.cartItems,
      quote: computeQuote(db.cartItems, db.couponCode),
    };
  }

  if (path === '/cart/coupon' && method === 'post') {
    const code = String(body.code ?? '').trim().toUpperCase();
    db.couponCode = code || null;
    saveDb(db);
    return {
      items: db.cartItems,
      quote: computeQuote(db.cartItems, db.couponCode),
    };
  }

  // --- Checkout & Orders ---
  if (path === '/checkout/orders' && method === 'post') {
    const quote = computeQuote(db.cartItems, db.couponCode);
    const primaryWallet =
      db.wallets.find((w) => w.id === body.walletId) ??
      db.wallets.find((w) => w.isPrimary) ??
      db.wallets[0];

    const network = (body.network as NetworkId) ?? primaryWallet?.network ?? 'ethereum';
    const orderId = `ord-${Date.now()}`;
    const now = new Date().toISOString();

    const newOrder: OrderRecord = {
      id: orderId,
      idempotencyKey: String(body.idempotencyKey ?? `idem-${Date.now()}`),
      status: 'confirmed',
      createdAt: now,
      updatedAt: now,
      version: 1,
      txHash: `0x${Math.random().toString(16).slice(2, 10)}${Math.random().toString(16).slice(2, 10)}`,
      explorerUrl: 'https://etherscan.io',
      walletId: primaryWallet?.id ?? 'wallet-1',
      network,
      items: db.cartItems.map((c) => ({
        nftId: c.nftId,
        editionId: c.editionId,
        title: c.title,
        imageUrl: c.imageUrl,
        unitPriceEth: c.unitPriceEth,
        quantity: c.quantity,
      })),
      subtotalEth: quote.subtotalEth,
      discountEth: quote.discountEth,
      networkFeeEth: quote.networkFeeEth,
      totalEth: quote.totalEth,
    };

    db.orders.unshift(newOrder);
    db.cartItems = [];
    db.couponCode = null;
    db.nfts.forEach((n) => syncNftStock(db, n.id));
    saveDb(db);

    return { order: newOrder, idempotentReplay: false };
  }

  if (path === '/orders' && method === 'get') {
    return { orders: db.orders };
  }

  const orderDetailMatch = path.match(/^\/orders\/([^/]+)$/);
  if (orderDetailMatch && method === 'get') {
    const order = db.orders.find((o) => o.id === orderDetailMatch[1]) ?? db.orders[0];
    return { order };
  }

  // --- Profile ---
  if (path === '/profile' && method === 'get') {
    if (!hasActiveSession()) {
      throw Object.assign(new Error('Unauthorized'), {
        isMockUnauthorized: true,
      });
    }
    return { profile: db.profile };
  }

  if (path === '/profile' && method === 'patch') {
    db.profile = {
      ...db.profile,
      name: typeof body.name === 'string' ? body.name : db.profile.name,
      handle: typeof body.handle === 'string' ? body.handle : db.profile.handle,
      bio: typeof body.bio === 'string' ? body.bio : db.profile.bio,
    };
    saveDb(db);
    return { profile: db.profile };
  }

  // --- Wallets ---
  if (path === '/wallets' && method === 'get') {
    return { wallets: db.wallets };
  }

  if (path === '/wallets' && method === 'post') {
    const newWallet: WalletItem = {
      id: `wallet-${Date.now()}`,
      label: String(body.label || 'Nova Carteira'),
      address: String(body.address || '0x0000...0000'),
      network: (body.network as NetworkId) || 'ethereum',
      provider: String(body.provider || 'Browser Wallet'),
      isPrimary: db.wallets.length === 0,
    };
    db.wallets.push(newWallet);
    saveDb(db);
    return { wallet: newWallet };
  }

  const walletPrimaryMatch = path.match(/^\/wallets\/([^/]+)\/primary$/);
  if (walletPrimaryMatch && method === 'patch') {
    const targetId = walletPrimaryMatch[1];
    db.wallets = db.wallets.map((w) => ({
      ...w,
      isPrimary: w.id === targetId,
    }));
    saveDb(db);
    return { wallets: db.wallets };
  }

  const walletDeleteMatch = path.match(/^\/wallets\/([^/]+)$/);
  if (walletDeleteMatch && method === 'delete') {
    const targetId = walletDeleteMatch[1];
    db.wallets = db.wallets.filter((w) => w.id !== targetId);
    if (db.wallets.length > 0 && !db.wallets.some((w) => w.isPrimary)) {
      db.wallets[0].isPrimary = true;
    }
    saveDb(db);
    return { wallets: db.wallets };
  }

  // --- Auth & Debug ---
  if (path === '/auth/login' && method === 'post') {
    const email = String(body.email || db.profile.email);
    const defaultName = email.toLowerCase().includes('marina')
      ? 'Marina Demo'
      : db.profile.name || 'Lucas Demo';

    db.profile = {
      ...db.profile,
      email,
      name: defaultName,
    };
    saveDb(db);

    const session: AuthSession = {
      token: `demo-token-${Date.now()}`,
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      user: db.profile,
    };
    return { session };
  }

  if (path === '/auth/logout' && method === 'post') {
    localStorage.removeItem(SESSION_STORAGE_KEY);
    return { ok: true };
  }

  if (path === '/debug/reset' && method === 'post') {
    const scenario = String(body.scenario ?? 'default');
    const fresh = createInitialDb();

    if (scenario === 'low-stock') {
      fresh.nfts = fresh.nfts.map((n, idx) =>
        idx === 0
          ? {
              ...n,
              availableStock: 1,
              editions: n.editions.map((ed) => ({ ...ed, availableStock: 1 })),
            }
          : n,
      );
    }

    saveDb(fresh);

    if (scenario === 'expired-session') {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return { ok: true, scenario, session: null };
    }

    const session: AuthSession = {
      token: `demo-token-${Date.now()}`,
      expiresAt: new Date(Date.now() + 86_400_000).toISOString(),
      user: fresh.profile,
    };
    localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    return { ok: true, scenario, session };
  }

  return {};
}

apiClient.interceptors.response.use(
  (response) => response,
  (error: unknown) => {
    if (
      error &&
      typeof error === 'object' &&
      'isMockUnauthorized' in error &&
      (error as { isMockUnauthorized?: boolean }).isMockUnauthorized
    ) {
      const authErrorPayload: ApiErrorResponse = {
        code: 'UNAUTHORIZED',
        message: 'Sessão encerrada.',
      };
      return Promise.reject(
        new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', undefined, undefined, {
          status: 401,
          statusText: 'Unauthorized',
          headers: {},
          config: {} as InternalAxiosRequestConfig,
          data: authErrorPayload,
        }),
      );
    }

    if (error instanceof AxiosError && error.config) {
      const status = error.response?.status;
      if (status === 404 || !error.response) {
        const mockResponse: AxiosResponse = {
          data: handleMockRequest(error.config),
          status: 200,
          statusText: 'OK (Mock LocalStorage)',
          headers: {},
          config: error.config,
        };
        return Promise.resolve(mockResponse);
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