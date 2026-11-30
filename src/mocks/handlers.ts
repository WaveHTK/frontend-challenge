import { http, HttpResponse, ws } from 'msw';
import type {
  ApiErrorResponse,
  CartItem,
  NetworkId,
  NftItem,
  NftUpdatedPayload,
  OrderRecord,
  OrderUpdatedPayload,
  RealtimeEnvelope,
} from '../features/marketplace/marketplace';
import { calculateTotalsEth, multiplyEth, toDecimal } from '../lib/eth';
import { mockDb } from './database';

export const realtimeChannel = ws.link('wss://realtime.junglegaming.local');

type RealtimeClient = Parameters<
  Parameters<typeof realtimeChannel.addEventListener<'connection'>>[1]
>[0]['client'];

const connectedClients = new Set<RealtimeClient>();
const idempotencyFingerprints = new Map<string, string>();

function syncNftAggregateStock(nft: NftItem): void {
  if (nft.editions.length > 0) {
    nft.availableStock = nft.editions.reduce(
      (sum, ed) => sum + Math.max(0, ed.availableStock),
      0,
    );
  }
}

function sendToAllClients(event: string, data: unknown): void {
  const payload = JSON.stringify({ event, data });
  for (const client of connectedClients) {
    try {
      client.send(payload);
    } catch {
      connectedClients.delete(client);
    }
  }
}

function jsonError(
  status: number,
  code: ApiErrorResponse['code'],
  message: string,
  fieldErrors?: Record<string, string>,
) {
  const body: ApiErrorResponse = { code, message, fieldErrors };
  return HttpResponse.json(body, { status });
}

function requireAuth(request: Request) {
  const state = mockDb.getState();

  if (state.scenario === 'expired-session') {
    return jsonError(401, 'SESSION_EXPIRED', 'A tua sessão expirou. Inicia sessão novamente.');
  }

  const authHeader = request.headers.get('Authorization');
  const token = authHeader?.replace('Bearer ', '').trim();

  if (!state.activeSession) {
    return jsonError(401, 'UNAUTHORIZED', 'Autenticação necessária para esta ação.');
  }

  if (token && token !== state.activeSession.token) {
    state.activeSession = {
      ...state.activeSession,
      token,
    };
    mockDb.persist();
  }

  if (!token && !state.activeSession.token) {
    return jsonError(401, 'UNAUTHORIZED', 'Autenticação necessária para esta ação.');
  }

  if (new Date(state.activeSession.expiresAt).getTime() <= Date.now()) {
    return jsonError(401, 'SESSION_EXPIRED', 'A tua sessão expirou.');
  }

  return null;
}

export function broadcastNftUpdated(nftId: string): void {
  const state = mockDb.getState();
  const nft = state.nfts.find((item) => item.id === nftId);
  if (!nft) return;

  syncNftAggregateStock(nft);
  const version = mockDb.nextVersion();
  nft.version = version;
  mockDb.persist();

  const envelope: RealtimeEnvelope<NftUpdatedPayload> = {
    eventId: `evt-nft-${nft.id}-v${version}-${Date.now()}`,
    resourceId: nft.id,
    version,
    occurredAt: new Date().toISOString(),
    payload: {
      nftId: nft.id,
      priceEth: nft.priceEth,
      availableStock: nft.availableStock,
      editions: nft.editions,
    },
  };

  sendToAllClients('nft.updated', envelope);
}

export function broadcastOrderUpdated(order: OrderRecord): void {
  const version = mockDb.nextVersion();
  order.version = version;
  order.updatedAt = new Date().toISOString();
  mockDb.persist();

  const envelope: RealtimeEnvelope<OrderUpdatedPayload> = {
    eventId: `evt-ord-${order.id}-v${version}-${Date.now()}`,
    resourceId: order.id,
    version,
    occurredAt: order.updatedAt,
    payload: {
      orderId: order.id,
      status: order.status,
      txHash: order.txHash,
      failureReason: order.failureReason,
    },
  };

  sendToAllClients('order.updated', envelope);
}

function buildOrderFingerprint(payload: {
  walletId?: string;
  network?: NetworkId;
  cart: CartItem[];
  couponCode: string | null;
}): string {
  return JSON.stringify({
    walletId: payload.walletId ?? null,
    network: payload.network ?? null,
    couponCode: payload.couponCode,
    items: payload.cart.map((c) => ({
      nftId: c.nftId,
      editionId: c.editionId,
      quantity: c.quantity,
      unitPriceEth: c.unitPriceEth,
    })),
  });
}

export const handlers = [
  realtimeChannel.addEventListener('connection', ({ client }) => {
    connectedClients.add(client);

    client.addEventListener('close', () => {
      connectedClients.delete(client);
    });

    client.addEventListener('message', (event) => {
      try {
        const parsed = JSON.parse(String(event.data)) as {
          type?: string;
          nftId?: string;
          priceDeltaEth?: string;
          stockDelta?: number;
        };

        if (parsed.type === 'SIMULATE_NFT_CHANGE' && parsed.nftId) {
          const state = mockDb.getState();
          const nft = state.nfts.find((n) => n.id === parsed.nftId);
          if (nft) {
            const targetEdition =
              nft.editions.find((ed) => ed.availableStock > 0) ?? nft.editions[0];

            if (parsed.priceDeltaEth) {
              if (targetEdition) {
                targetEdition.priceEth = toDecimal(targetEdition.priceEth)
                  .plus(parsed.priceDeltaEth)
                  .toFixed(4);
                nft.priceEth = targetEdition.priceEth;
              } else {
                nft.priceEth = toDecimal(nft.priceEth).plus(parsed.priceDeltaEth).toFixed(4);
              }
            }

            if (typeof parsed.stockDelta === 'number') {
              if (targetEdition) {
                targetEdition.availableStock = Math.max(
                  0,
                  targetEdition.availableStock + parsed.stockDelta,
                );
                syncNftAggregateStock(nft);
              } else {
                nft.availableStock = Math.max(0, nft.availableStock + parsed.stockDelta);
              }
            }

            broadcastNftUpdated(nft.id);
          }
        }
      } catch {
        // ignora mensagens não estruturadas
      }
    });
  }),

  http.post('/api/debug/reset', async ({ request }) => {
    const body = (await request.json().catch(() => ({}))) as { scenario?: string };
    const nextScenario = (body.scenario ?? 'default') as Parameters<typeof mockDb.reset>[0];
    idempotencyFingerprints.clear();
    const state = mockDb.reset(nextScenario);
    return HttpResponse.json({
      ok: true,
      scenario: state.scenario,
      session: state.activeSession,
    });
  }),

  http.get('/api/nfts', ({ request }) => {
    const state = mockDb.getState();
    if (state.scenario === 'transient-error') {
      return jsonError(503, 'TRANSIENT_ERROR', 'Instabilidade temporária ao carregar o catálogo.');
    }

    for (const item of state.nfts) {
      syncNftAggregateStock(item);
    }

    const url = new URL(request.url);
    const search = (url.searchParams.get('search') ?? '').trim().toLowerCase();
    const collection = url.searchParams.get('collection') ?? '';
    const network = url.searchParams.get('network') ?? '';
    const maxPrice = url.searchParams.get('maxPrice') ?? '';
    const sort = url.searchParams.get('sort') ?? 'featured';

    let items = [...state.nfts];

    if (search) {
      items = items.filter(
        (n) =>
          n.title.toLowerCase().includes(search) ||
          n.collection.toLowerCase().includes(search) ||
          n.creatorName.toLowerCase().includes(search),
      );
    }
    if (collection && collection !== 'all') {
      items = items.filter((n) => n.collection === collection);
    }
    if (network && network !== 'all') {
      items = items.filter((n) => n.network === network);
    }
    if (maxPrice) {
      const cap = toDecimal(maxPrice);
      items = items.filter((n) => toDecimal(n.priceEth).lte(cap));
    }

    if (sort === 'price-asc') {
      items.sort((a, b) => toDecimal(a.priceEth).cmp(toDecimal(b.priceEth)));
    } else if (sort === 'price-desc') {
      items.sort((a, b) => toDecimal(b.priceEth).cmp(toDecimal(a.priceEth)));
    } else if (sort === 'stock-desc') {
      items.sort((a, b) => b.availableStock - a.availableStock);
    }

    return HttpResponse.json({ items, total: items.length });
  }),

  http.get('/api/nfts/:id', ({ params }) => {
    const state = mockDb.getState();
    const nft = state.nfts.find((item) => item.id === params.id);
    if (!nft) {
      return jsonError(404, 'NOT_FOUND', 'NFT não encontrado.');
    }
    syncNftAggregateStock(nft);
    return HttpResponse.json({ item: nft });
  }),

  http.get('/api/cart', () => {
    const state = mockDb.getState();
    return HttpResponse.json({
      items: state.cart,
      quote: mockDb.getQuote(),
    });
  }),

  http.post('/api/cart/items', async ({ request }) => {
    const state = mockDb.getState();
    const body = (await request.json()) as {
      nftId?: string;
      editionId?: string;
      quantity?: number;
    };

    const qty = Number(body.quantity ?? 1);
    if (!body.nftId || !Number.isInteger(qty) || qty < 1) {
      return jsonError(400, 'VALIDATION_ERROR', 'Quantidade inválida para adicionar ao carrinho.', {
        quantity: 'Informe uma quantidade inteira maior que zero.',
      });
    }

    const nft = state.nfts.find((n) => n.id === body.nftId);
    if (!nft) {
      return jsonError(404, 'NOT_FOUND', 'NFT não encontrado.');
    }

    const edition = body.editionId
      ? nft.editions.find((e) => e.id === body.editionId)
      : nft.editions.find((e) => e.availableStock >= qty) ?? nft.editions[0];

    const available = edition ? edition.availableStock : nft.availableStock;
    const unitPrice = edition ? edition.priceEth : nft.priceEth;

    if (available < qty) {
      return jsonError(409, 'STOCK_CONFLICT', 'Stock insuficiente para a quantidade solicitada.');
    }

    const editionKey = edition?.id ?? 'default';
    const existing = state.cart.find(
      (c) => c.nftId === nft.id && c.editionId === editionKey,
    );

    if (existing) {
      if (existing.quantity + qty > available) {
        return jsonError(409, 'STOCK_CONFLICT', 'Limite de stock disponível atingido no carrinho.');
      }
      existing.quantity += qty;
      existing.unitPriceEth = unitPrice;
      existing.availableStock = available;
    } else {
      const newItem: CartItem = {
        nftId: nft.id,
        editionId: editionKey,
        title: nft.title,
        collection: nft.collection,
        network: nft.network,
        imageUrl: nft.imageUrl,
        unitPriceEth: unitPrice,
        quantity: qty,
        availableStock: available,
        version: nft.version,
      };
      state.cart.push(newItem);
    }

    mockDb.persist();
    return HttpResponse.json({ items: state.cart, quote: mockDb.getQuote() }, { status: 201 });
  }),

  http.patch('/api/cart/items/:nftId', async ({ params, request }) => {
    const state = mockDb.getState();
    const body = (await request.json()) as { quantity?: number; editionId?: string };
    const qty = Number(body.quantity);

    if (!Number.isInteger(qty)) {
      return jsonError(400, 'VALIDATION_ERROR', 'Quantidade inválida.');
    }

    const idx = state.cart.findIndex(
      (c) => c.nftId === params.nftId && (!body.editionId || c.editionId === body.editionId),
    );
    if (idx === -1) {
      return jsonError(404, 'NOT_FOUND', 'Item não encontrado no carrinho.');
    }

    if (qty <= 0) {
      state.cart.splice(idx, 1);
    } else {
      const nft = state.nfts.find((n) => n.id === params.nftId);
      const edition = nft?.editions.find((e) => e.id === state.cart[idx].editionId);
      const available = edition ? edition.availableStock : nft?.availableStock ?? 0;

      if (qty > available) {
        return jsonError(409, 'STOCK_CONFLICT', 'A quantidade excede o stock disponível.');
      }
      state.cart[idx].quantity = qty;
      state.cart[idx].availableStock = available;
    }

    mockDb.persist();
    return HttpResponse.json({ items: state.cart, quote: mockDb.getQuote() });
  }),

  http.delete('/api/cart/items/:nftId', ({ params }) => {
    const state = mockDb.getState();
    state.cart = state.cart.filter((c) => c.nftId !== params.nftId);
    mockDb.persist();
    return HttpResponse.json({ items: state.cart, quote: mockDb.getQuote() });
  }),

  http.post('/api/cart/coupon', async ({ request }) => {
    const state = mockDb.getState();
    const body = (await request.json()) as { code?: string };
    const normalized = (body.code ?? '').trim().toUpperCase();

    if (!normalized) {
      state.couponCode = null;
      mockDb.persist();
      return HttpResponse.json({ items: state.cart, quote: mockDb.getQuote() });
    }

    if (normalized !== 'JUNGLE10') {
      return jsonError(400, 'VALIDATION_ERROR', 'Cupão inválido. Experimenta JUNGLE10.', {
        code: 'Código promocional não reconhecido.',
      });
    }

    state.couponCode = normalized;
    mockDb.persist();
    return HttpResponse.json({ items: state.cart, quote: mockDb.getQuote() });
  }),

  http.post('/api/checkout/orders', async ({ request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const state = mockDb.getState();
    const userId = mockDb.getCurrentUserId()!;
    const idempotencyKey =
      request.headers.get('Idempotency-Key') ?? `idem-${Date.now()}-${Math.random()}`;

    const body = (await request.json()) as {
      walletId?: string;
      network?: NetworkId;
    };

    const currentFingerprint = buildOrderFingerprint({
      walletId: body.walletId,
      network: body.network,
      cart: state.cart,
      couponCode: state.couponCode,
    });

    const cachedEntry = state.idempotencyCache[idempotencyKey];
    const previousFingerprint = idempotencyFingerprints.get(idempotencyKey);

    if (cachedEntry) {
      if (previousFingerprint && previousFingerprint !== currentFingerprint) {
        return jsonError(
          409,
          'STOCK_CONFLICT',
          'Chave de idempotência reutilizada com conteúdo diferente do pedido original.',
        );
      }
      return HttpResponse.json(
        { order: cachedEntry.order, idempotentReplay: true },
        { status: 200 },
      );
    }

    if (state.scenario === 'transient-error') {
      return jsonError(
        503,
        'TRANSIENT_ERROR',
        'Falha temporária no processamento do pedido. Tenta novamente.',
      );
    }

    if (state.cart.length === 0) {
      return jsonError(400, 'VALIDATION_ERROR', 'O teu carrinho está vazio.');
    }

    const userWallets = state.walletsByUser[userId] ?? [];
    const selectedWallet =
      userWallets.find((w) => w.id === body.walletId) ??
      userWallets.find((w) => w.isPrimary) ??
      userWallets[0];

    if (!selectedWallet) {
      return jsonError(400, 'VALIDATION_ERROR', 'Seleciona uma carteira válida para concluir.');
    }

    const network = body.network ?? selectedWallet.network;

    for (const item of state.cart) {
      const nft = state.nfts.find((n) => n.id === item.nftId);
      const edition = nft?.editions.find((e) => e.id === item.editionId);
      const available = edition ? edition.availableStock : nft?.availableStock ?? 0;
      const currentUnitPrice = edition ? edition.priceEth : nft?.priceEth;

      if (!nft || available < item.quantity || state.scenario === 'stock-conflict') {
        if (state.scenario === 'stock-conflict') {
          state.scenario = 'default';
        }
        return jsonError(
          409,
          'STOCK_CONFLICT',
          `Conflito de stock em "${item.title}". Atualiza o carrinho antes de concluir.`,
        );
      }

      if (currentUnitPrice && toDecimal(currentUnitPrice).cmp(toDecimal(item.unitPriceEth)) !== 0) {
        return jsonError(
          409,
          'STOCK_CONFLICT',
          `O preço de "${item.title}" mudou para ${currentUnitPrice} ETH. Revê e confirma novamente.`,
        );
      }
    }

    let subtotalDec = toDecimal('0');
    const orderItems = state.cart.map((item) => {
      const nft = state.nfts.find((n) => n.id === item.nftId)!;
      const edition = nft.editions.find((e) => e.id === item.editionId);
      const unitPrice = edition ? edition.priceEth : nft.priceEth;

      if (edition) {
        edition.availableStock = Math.max(0, edition.availableStock - item.quantity);
        syncNftAggregateStock(nft);
      } else {
        nft.availableStock = Math.max(0, nft.availableStock - item.quantity);
      }
      nft.version = mockDb.nextVersion();

      subtotalDec = subtotalDec.plus(multiplyEth(unitPrice, item.quantity));

      return {
        nftId: item.nftId,
        editionId: item.editionId,
        title: item.title,
        imageUrl: item.imageUrl,
        unitPriceEth: unitPrice,
        quantity: item.quantity,
      };
    });

    const subtotalEth = subtotalDec.toFixed();
    const discountEth =
      state.couponCode === 'JUNGLE10' ? subtotalDec.mul('0.10').toFixed() : '0';
    const networkFeeEth = mockDb.getNetworkFeeFor(network);
    const totals = calculateTotalsEth({ subtotalEth, discountEth, networkFeeEth });

    const orderId = `ord-${Math.floor(1000 + Math.random() * 9000)}`;
    const txHash = `0x${Array.from({ length: 64 }, () =>
      Math.floor(Math.random() * 16).toString(16),
    ).join('')}`;

    const order: OrderRecord = {
      id: orderId,
      idempotencyKey,
      status: 'pending',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      version: mockDb.nextVersion(),
      txHash,
      explorerUrl: `https://etherscan.io/tx/${txHash}`,
      walletId: selectedWallet.id,
      network,
      items: orderItems,
      ...totals,
    };

    state.ordersByUser[userId] = [order, ...(state.ordersByUser[userId] ?? [])];
    state.cart = [];
    state.couponCode = null;
    state.idempotencyCache[idempotencyKey] = {
      order,
      wasReplay: false,
    };
    idempotencyFingerprints.set(idempotencyKey, currentFingerprint);
    mockDb.persist();

    for (const item of orderItems) {
      broadcastNftUpdated(item.nftId);
    }

    setTimeout(() => {
      const currentOrder = (mockDb.getState().ordersByUser[userId] ?? []).find(
        (o) => o.id === order.id,
      );
      if (currentOrder && currentOrder.status === 'pending') {
        currentOrder.status = 'confirmed';
        broadcastOrderUpdated(currentOrder);
      }
    }, 1200);

    return HttpResponse.json({ order, idempotentReplay: false }, { status: 201 });
  }),

  http.get('/api/orders', ({ request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const orders = mockDb.getState().ordersByUser[userId] ?? [];
    return HttpResponse.json({ orders });
  }),

  http.get('/api/orders/:id', ({ params, request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const order = (mockDb.getState().ordersByUser[userId] ?? []).find(
      (o) => o.id === params.id,
    );
    if (!order) {
      return jsonError(404, 'NOT_FOUND', 'Pedido não encontrado.');
    }
    return HttpResponse.json({ order });
  }),

  http.post('/api/auth/login', async ({ request }) => {
    const body = (await request.json()) as { email?: string; password?: string };
    const email = (body.email ?? '').trim().toLowerCase();
    const password = body.password ?? '';

    const state = mockDb.getState();
    const account = state.users[email];

    if (!account || account.password !== password) {
      return jsonError(401, 'UNAUTHORIZED', 'E-mail ou palavra-passe incorretos.');
    }

    state.scenario = 'default';
    state.activeSession = {
      token: `mock-session-token-${account.profile.id}-${Date.now()}`,
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
      user: account.profile,
    };
    mockDb.persist();

    return HttpResponse.json({ session: state.activeSession });
  }),

  http.post('/api/auth/logout', () => {
    const state = mockDb.getState();
    state.activeSession = null;
    mockDb.persist();
    return HttpResponse.json({ ok: true });
  }),

  http.get('/api/profile', ({ request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const state = mockDb.getState();
    const userRecord = Object.values(state.users).find((u) => u.profile.id === userId);
    if (!userRecord) {
      return jsonError(404, 'NOT_FOUND', 'Perfil não encontrado.');
    }
    return HttpResponse.json({ profile: userRecord.profile });
  }),

  http.patch('/api/profile', async ({ request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const state = mockDb.getState();
    const userRecord = Object.values(state.users).find((u) => u.profile.id === userId);
    if (!userRecord) {
      return jsonError(404, 'NOT_FOUND', 'Perfil não encontrado.');
    }

    const body = (await request.json()) as { name?: string; handle?: string; bio?: string };
    const name = (body.name ?? userRecord.profile.name).trim();
    const handle = (body.handle ?? userRecord.profile.handle).trim();
    const bio = (body.bio ?? userRecord.profile.bio).trim();

    if (name.length < 2) {
      return jsonError(400, 'VALIDATION_ERROR', 'O nome deve ter pelo menos 2 caracteres.', {
        name: 'Nome obrigatório.',
      });
    }

    userRecord.profile = {
      ...userRecord.profile,
      name,
      handle: handle.startsWith('@') ? handle : `@${handle}`,
      bio,
    };
    if (state.activeSession) {
      state.activeSession.user = userRecord.profile;
    }
    mockDb.persist();

    return HttpResponse.json({ profile: userRecord.profile });
  }),

  http.get('/api/wallets', ({ request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const wallets = mockDb.getState().walletsByUser[userId] ?? [];
    return HttpResponse.json({ wallets });
  }),

  http.post('/api/wallets', async ({ request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const body = (await request.json()) as {
      label?: string;
      address?: string;
      network?: NetworkId;
      provider?: string;
    };

    const label = (body.label ?? '').trim();
    const address = (body.address ?? '').trim();
    if (!label || address.length < 6) {
      return jsonError(400, 'VALIDATION_ERROR', 'Preenche o nome e o endereço da carteira.', {
        label: !label ? 'Nome obrigatório.' : '',
        address: address.length < 6 ? 'Endereço inválido.' : '',
      });
    }

    const state = mockDb.getState();
    const list = state.walletsByUser[userId] ?? [];
    const wallet = {
      id: `wal-${Date.now()}`,
      label,
      address,
      network: body.network ?? ('ethereum' as NetworkId),
      provider: body.provider ?? 'Jungle Vault',
      isPrimary: list.length === 0,
    };

    state.walletsByUser[userId] = [...list, wallet];
    mockDb.persist();
    return HttpResponse.json({ wallet }, { status: 201 });
  }),

  http.patch('/api/wallets/:id/primary', ({ params, request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const state = mockDb.getState();
    const list = state.walletsByUser[userId] ?? [];
    const target = list.find((w) => w.id === params.id);
    if (!target) {
      return jsonError(404, 'NOT_FOUND', 'Carteira não encontrada.');
    }

    state.walletsByUser[userId] = list.map((w) => ({
      ...w,
      isPrimary: w.id === params.id,
    }));
    mockDb.persist();
    return HttpResponse.json({ wallets: state.walletsByUser[userId] });
  }),

  http.delete('/api/wallets/:id', ({ params, request }) => {
    const authErr = requireAuth(request);
    if (authErr) return authErr;

    const userId = mockDb.getCurrentUserId()!;
    const state = mockDb.getState();
    const list = state.walletsByUser[userId] ?? [];
    const remaining = list.filter((w) => w.id !== params.id);
    if (remaining.length > 0 && !remaining.some((w) => w.isPrimary)) {
      remaining[0].isPrimary = true;
    }
    state.walletsByUser[userId] = remaining;
    mockDb.persist();
    return HttpResponse.json({ wallets: remaining });
  }),
];