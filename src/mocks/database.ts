import Decimal from 'decimal.js';
import type {
  AuthSession,
  CartItem,
  CartQuote,
  NetworkId,
  NftItem,
  OrderRecord,
  UserProfile,
  WalletItem,
} from '../features/marketplace/marketplace';
import { calculateTotalsEth, multiplyEth, toDecimal } from '../lib/eth';

const DB_STORAGE_KEY = 'jungle_nft_mock_db_v1';

export type MockScenario =
  | 'default'
  | 'empty-cart'
  | 'low-stock'
  | 'stock-conflict'
  | 'transient-error'
  | 'expired-session';

export interface MockDbState {
  scenario: MockScenario;
  nfts: NftItem[];
  cart: CartItem[];
  couponCode: string | null;
  walletsByUser: Record<string, WalletItem[]>;
  ordersByUser: Record<string, OrderRecord[]>;
  users: Record<string, { profile: UserProfile; password: string }>;
  activeSession: AuthSession | null;
  idempotencyCache: Record<string, { order: OrderRecord; wasReplay: boolean }>;
  versionCounter: number;
}

const SAMPLE_IMAGES = {
  amberRelic:
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><defs><radialGradient id="g" cx="50%" cy="40%" r="60%"><stop offset="0%" stop-color="#e58a3c"/><stop offset="55%" stop-color="#5c2d12"/><stop offset="100%" stop-color="#120b06"/></radialGradient></defs><rect width="600" height="600" fill="url(#g)"/><circle cx="300" cy="290" r="140" fill="none" stroke="#f7efe8" stroke-opacity="0.35" stroke-width="2"/><polygon points="300,155 415,355 185,355" fill="#26180f" stroke="#e58a3c" stroke-width="4"/></svg>`,
    ),
  obsidianForge:
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#2b170b"/><stop offset="100%" stop-color="#120b06"/></linearGradient></defs><rect width="600" height="600" fill="url(#bg)"/><rect x="140" y="140" width="320" height="320" rx="28" fill="#1b110a" stroke="#cf7427" stroke-width="3"/><circle cx="300" cy="300" r="78" fill="#e58a3c" fill-opacity="0.22" stroke="#e58a3c" stroke-width="3"/></svg>`,
    ),
  duneMonolith:
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600"><rect width="600" height="600" fill="#160d07"/><path d="M90 450 L240 170 L360 360 L450 220 L520 450 Z" fill="#3a2518" stroke="#e58a3c" stroke-width="3"/><circle cx="430" cy="150" r="46" fill="#e58a3c"/></svg>`,
    ),
};

function createSeedState(): MockDbState {
  const user1: UserProfile = {
    id: 'usr-collector-1',
    name: 'Lucas Andrade',
    handle: '@lucas.eth',
    email: 'lucas@junglegaming.io',
    avatarUrl: SAMPLE_IMAGES.amberRelic,
    bio: 'Colecionador de arte generativa e relíquias em modo escuro.',
  };

  const user2: UserProfile = {
    id: 'usr-collector-2',
    name: 'Marina Costa',
    handle: '@marina.vault',
    email: 'marina@junglegaming.io',
    avatarUrl: SAMPLE_IMAGES.obsidianForge,
    bio: 'Curadora de edições limitadas multi-rede.',
  };

  const nfts: NftItem[] = [
    {
      id: 'nft-101',
      title: 'Miaurício Clássico #01',
      collection: 'Gatos da Jungle',
      network: 'ethereum',
      imageUrl: SAMPLE_IMAGES.amberRelic,
      gallery: [SAMPLE_IMAGES.amberRelic, SAMPLE_IMAGES.obsidianForge],
      description: 'Retrato em pixel art de um gato branco de olhos azuis, com visual clássico e bigodes afiados.',
      creatorName: 'Estúdio Basalto',
      ownerName: 'Forja Oficial',
      priceEth: '0.4500',
      availableStock: 6,
      totalSupply: 10,
      version: 1,
      editions: [
        { id: 'ed-101-std', label: 'Edição Padrão', priceEth: '0.4500', availableStock: 4, totalSupply: 7 },
        { id: 'ed-101-vip', label: 'Edição Forjada', priceEth: '0.8500', availableStock: 2, totalSupply: 3 },
      ],
    },
    {
      id: 'nft-102',
      title: 'Catronauta Orbital',
      collection: 'Gatos da Jungle',
      network: 'polygon',
      imageUrl: SAMPLE_IMAGES.obsidianForge,
      gallery: [SAMPLE_IMAGES.obsidianForge, SAMPLE_IMAGES.duneMonolith],
      description: 'Gato astronauta em órbita profunda com capacete espacial e estrelas ao redor.',
      creatorName: 'Núcleo Bronze',
      ownerName: 'Cofre Central',
      priceEth: '0.1800',
      availableStock: 12,
      totalSupply: 20,
      version: 1,
      editions: [
        { id: 'ed-102-std', label: 'Edição Padrão', priceEth: '0.1800', availableStock: 12, totalSupply: 20 },
      ],
    },
    {
      id: 'nft-103',
      title: 'Cyber Miau X-99',
      collection: 'Tropa Felina',
      network: 'solana',
      imageUrl: SAMPLE_IMAGES.duneMonolith,
      gallery: [SAMPLE_IMAGES.duneMonolith, SAMPLE_IMAGES.amberRelic],
      description: 'Gato ciborgue de óculos escuros e lente vermelha brilhante pronto para ação.',
      creatorName: 'Atelier Solis',
      ownerName: 'Cofre Central',
      priceEth: '0.3200',
      availableStock: 5,
      totalSupply: 8,
      version: 1,
      editions: [
        { id: 'ed-103-std', label: 'Edição Padrão', priceEth: '0.3200', availableStock: 5, totalSupply: 8 },
      ],
    },
    {
      id: 'nft-104',
      title: 'Gato da Cicatriz',
      collection: 'Tropa Felina',
      network: 'ethereum',
      imageUrl: SAMPLE_IMAGES.obsidianForge,
      gallery: [SAMPLE_IMAGES.obsidianForge],
      description: 'Guerreiro felino com armadura escura, espada nas costas e olhar de fogo.',
      creatorName: 'Estúdio Basalto',
      ownerName: 'Forja Oficial',
      priceEth: '0.6200',
      availableStock: 3,
      totalSupply: 5,
      version: 1,
      editions: [
        { id: 'ed-104-std', label: 'Edição Padrão', priceEth: '0.6200', availableStock: 3, totalSupply: 5 },
      ],
    },
  ];

  const walletsUser1: WalletItem[] = [
    {
      id: 'wal-1',
      label: 'Carteira Principal',
      address: '0x71C9...94A2',
      network: 'ethereum',
      provider: 'Jungle Vault',
      isPrimary: true,
    },
    {
      id: 'wal-2',
      label: 'Cofre Rápido',
      address: '0x3B81...19F0',
      network: 'polygon',
      provider: 'Jungle Vault',
      isPrimary: false,
    },
  ];

  const walletsUser2: WalletItem[] = [
    {
      id: 'wal-201',
      label: 'Vault Marina',
      address: '0x9A40...77C1',
      network: 'ethereum',
      provider: 'Jungle Vault',
      isPrimary: true,
    },
  ];

  const initialOrdersUser1: OrderRecord[] = [
    {
      id: 'ord-9001',
      idempotencyKey: 'seed-idem-9001',
      status: 'confirmed',
      createdAt: '2026-11-20T14:30:00.000Z',
      updatedAt: '2026-11-20T14:30:05.000Z',
      version: 1,
      txHash: '0x8f9d2a1c44b0e91234567890abcdef1234567890abcdef1234567890abcdef99',
      explorerUrl: 'https://etherscan.io/tx/0x8f9d2a1c44b0e91234567890abcdef1234567890abcdef1234567890abcdef99',
      walletId: 'wal-1',
      network: 'ethereum',
      items: [
        {
          nftId: 'nft-102',
          editionId: 'ed-102-std',
          title: 'Catronauta Orbital',
          imageUrl: SAMPLE_IMAGES.obsidianForge,
          unitPriceEth: '0.1800',
          quantity: 1,
        },
      ],
      subtotalEth: '0.1800',
      discountEth: '0',
      networkFeeEth: '0.0050',
      totalEth: '0.1850',
    },
  ];

  return {
    scenario: 'default',
    nfts,
    cart: [
      {
        nftId: 'nft-101',
        editionId: 'ed-101-std',
        title: 'Miaurício Clássico #01',
        collection: 'Gatos da Jungle',
        network: 'ethereum',
        imageUrl: SAMPLE_IMAGES.amberRelic,
        unitPriceEth: '0.4500',
        quantity: 1,
        availableStock: 4,
        version: 1,
      },
    ],
    couponCode: null,
    walletsByUser: {
      [user1.id]: walletsUser1,
      [user2.id]: walletsUser2,
    },
    ordersByUser: {
      [user1.id]: initialOrdersUser1,
      [user2.id]: [],
    },
    users: {
      [user1.email]: { profile: user1, password: 'Password123!' },
      [user2.email]: { profile: user2, password: 'Password123!' },
    },
    activeSession: {
      token: 'mock-session-token-collector-1',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      user: user1,
    },
    idempotencyCache: {},
    versionCounter: 10,
  };
}

class MockDatabase {
  private state: MockDbState;

  constructor() {
    this.state = this.loadFromStorage() ?? createSeedState();
    this.persist();
  }

  private loadFromStorage(): MockDbState | null {
    try {
      const raw = localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as MockDbState;
    } catch {
      return null;
    }
  }

  public persist(): void {
    try {
      localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // ignora erro de quota em ambientes restritos
    }
  }

  public nextVersion(): number {
    this.state.versionCounter += 1;
    return this.state.versionCounter;
  }

  public getState(): MockDbState {
    return this.state;
  }

  public reset(scenario: MockScenario = 'default'): MockDbState {
    const fresh = createSeedState();
    fresh.scenario = scenario;

    if (scenario === 'empty-cart') {
      fresh.cart = [];
      fresh.couponCode = null;
    } else if (scenario === 'low-stock') {
      fresh.versionCounter += 1;
      fresh.nfts[0].availableStock = 1;
      fresh.nfts[0].editions[0].availableStock = 1;
      fresh.cart = [
        {
          nftId: 'nft-101',
          editionId: 'ed-101-std',
          title: 'Miaurício Clássico #01',
          collection: 'Gatos da Jungle',
          network: 'ethereum',
          imageUrl: SAMPLE_IMAGES.amberRelic,
          unitPriceEth: '0.4500',
          quantity: 1,
          availableStock: 1,
          version: fresh.versionCounter,
        },
      ];
    } else if (scenario === 'expired-session' && fresh.activeSession) {
      fresh.activeSession.expiresAt = new Date(Date.now() - 60_000).toISOString();
    }

    this.state = fresh;
    this.persist();
    return this.state;
  }

  public getQuote(): CartQuote {
    let subtotalDec = new Decimal('0');
    let hasPriceOrStockChanges = false;

    for (const item of this.state.cart) {
      const nft = this.state.nfts.find((n) => n.id === item.nftId);
      const edition = nft?.editions.find((e) => e.id === item.editionId);
      const livePrice = edition?.priceEth ?? nft?.priceEth ?? item.unitPriceEth;
      const liveStock = edition?.availableStock ?? nft?.availableStock ?? 0;

      if (livePrice !== item.unitPriceEth || liveStock < item.quantity) {
        hasPriceOrStockChanges = true;
      }

      subtotalDec = subtotalDec.plus(toDecimal(multiplyEth(livePrice, item.quantity)));
    }

    const subtotalEth = subtotalDec.toFixed();
    const discountEth =
      this.state.couponCode === 'JUNGLE10'
        ? subtotalDec.mul('0.10').toFixed()
        : '0';
    const networkFeeEth = this.state.cart.length > 0 ? '0.0050' : '0';

    const totals = calculateTotalsEth({
      subtotalEth,
      discountEth,
      networkFeeEth,
    });

    return {
      ...totals,
      couponCode: this.state.couponCode,
      quoteVersion: `q-${this.state.versionCounter}`,
      hasPriceOrStockChanges,
    };
  }

  public getCurrentUserId(): string | null {
    if (!this.state.activeSession) return null;
    if (new Date(this.state.activeSession.expiresAt).getTime() <= Date.now()) {
      return null;
    }
    return this.state.activeSession.user.id;
  }

  public getNetworkFeeFor(network: NetworkId): string {
    if (network === 'ethereum') return '0.0050';
    if (network === 'polygon') return '0.0010';
    return '0.0005';
  }
}

export const mockDb = new MockDatabase();
