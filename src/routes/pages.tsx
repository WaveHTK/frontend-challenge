import { NftArtwork } from '../features/marketplace/NftArtwork';
import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Check,
  ChevronRight,
  Copy,
  ExternalLink,
  LogOut,
  Minus,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Wallet,
} from 'lucide-react';
import type { NetworkId, NftItem, OrderRecord } from '../features/marketplace/marketplace';
import { formatEth, multiplyEth } from '../lib/eth';
import { realtimeManager } from '../lib/realtime';
import {
  CatalogSkeletonGrid,
  NetworkBadge,
  OrderStatusBadge,
  StateFeedbackCard,
  type AppRoutePath,
  type ToastMessage,
} from '../features/marketplace/components';
import {
  parseApiError,
  useAddToCartMutation,
  useApplyCouponMutation,
  useCartQuery,
  useCreateOrderMutation,
  useCreateWalletMutation,
  useDeleteWalletMutation,
  useLoginMutation,
  useLogoutMutation,
  useNftDetailQuery,
  useNftsQuery,
  useOrderDetailQuery,
  useOrdersQuery,
  useProfileQuery,
  useRemoveCartItemMutation,
  useResetScenarioMutation,
  useSetPrimaryWalletMutation,
  useUpdateCartItemMutation,
  useUpdateProfileMutation,
  useWalletsQuery,
  type CatalogFilters,
} from '../features/marketplace/hooks';

export function HomePage({
  onNavigate,
  onNotify,
}: {
  onNavigate: (path: AppRoutePath | `/nfts/${string}`) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const { data, isLoading, isError, refetch } = useNftsQuery({
    search: '',
    collection: 'all',
    network: 'all',
    maxPrice: '',
    sort: 'featured',
  });
  const addToCart = useAddToCartMutation();

  const items = data?.items ?? [];
  const featured = items[0];

  const handleQuickAdd = async (nft: NftItem) => {
    try {
      await addToCart.mutateAsync({
        nftId: nft.id,
        editionId: nft.editions[0]?.id,
        quantity: 1,
      });
      onNotify({
        tone: 'success',
        title: 'Adicionado ao carrinho',
        description: `${nft.title} (${formatEth(nft.priceEth)})`,
      });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Não foi possível adicionar', description: apiErr.message });
    }
  };

  return (
    <div className="space-y-12">
      <section className="relative overflow-hidden rounded-3xl border border-[var(--color-border-subtle)] bg-gradient-to-br from-[#2b170b] via-[var(--color-bg-surface)] to-[var(--color-bg-canvas)] p-6 sm:p-10">
        <div className="grid items-center gap-8 lg:grid-cols-12">
          <div className="space-y-5 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border border-[var(--color-accent)]/40 bg-[var(--color-accent)]/10 px-3.5 py-1 text-xs font-semibold text-[var(--color-accent)]">
              <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
              Drop Exclusivo • Precisão Decimal em ETH
            </span>
            <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">
              Coleciona relíquias digitais na{' '}
              <span className="text-[var(--color-accent)]">Jungle Forge</span>
            </h1>
            <p className="max-w-xl text-sm leading-relaxed text-[var(--color-text-muted)] sm:text-base">
              Explora coleções multi-rede, acompanha atualizações de stock e preços em tempo real e conclui compras com cotação transparente e confirmação instantânea.
            </p>
            <div className="flex flex-wrap items-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => onNavigate('/nfts')}
                className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-5 py-3 text-sm font-bold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
              >
                Explorar Catálogo
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('/cart')}
                className="inline-flex items-center gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] px-5 py-3 text-sm font-semibold text-[var(--color-text-primary)] transition hover:border-[var(--color-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
              >
                Ver Carrinho
              </button>
            </div>
          </div>

          <div className="lg:col-span-5">
            {featured ? (
              <div className="rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] p-4 shadow-2xl">
                <NftArtwork
                  nftId={featured.id}
                  imageUrl={featured.imageUrl}
                  alt={featured.title}
                  className="rounded-xl"
                />
                <div className="mt-4 flex items-center justify-between gap-2">
                  <div>
                    <p className="text-xs text-[var(--color-text-muted)]">{featured.collection}</p>
                    <h2 className="text-lg font-bold">{featured.title}</h2>
                  </div>
                  <NetworkBadge network={featured.network} />
                </div>
                <div className="mt-4 flex items-center justify-between border-t border-[var(--color-border-subtle)] pt-3">
                  <div>
                    <span className="block text-xs text-[var(--color-text-muted)]">Preço</span>
                    <span className="text-base font-bold text-[var(--color-accent)]">
                      {formatEth(featured.priceEth)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/nfts/${featured.id}`)}
                    className="rounded-xl bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--color-text-primary)] ring-1 ring-[var(--color-border-subtle)] transition hover:ring-[var(--color-accent)]"
                  >
                    Ver Detalhes
                  </button>
                </div>
              </div>
            ) : (
              <div className="skeleton-shimmer aspect-square w-full rounded-2xl" />
            )}
          </div>
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold sm:text-2xl">Destaques do Catálogo</h2>
            <p className="text-sm text-[var(--color-text-muted)]">
              Edições ativas prontas para adicionar ao carrinho.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/nfts')}
            className="text-sm font-semibold text-[var(--color-accent)] hover:underline"
          >
            Ver todos
          </button>
        </div>

        {isLoading && <CatalogSkeletonGrid />}

        {isError && (
          <StateFeedbackCard
            tone="error"
            title="Falha ao carregar destaques"
            description="Não foi possível obter os NFTs em destaque neste momento."
            actionLabel="Tentar novamente"
            onAction={() => refetch()}
          />
        )}

        {!isLoading && !isError && (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.slice(0, 4).map((nft) => (
              <article
                key={nft.id}
                className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 transition hover:border-[var(--color-accent)]/60"
              >
                <div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/nfts/${nft.id}`)}
                    className="group block w-full overflow-hidden rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                  >
                    <NftArtwork
                      nftId={nft.id}
                      imageUrl={nft.imageUrl}
                      alt={nft.title}
                      className="transition duration-300 group-hover:scale-105"
                    />
                  </button>
                  <div className="mt-3 flex items-center justify-between gap-2">
                    <span className="text-xs text-[var(--color-text-muted)]">{nft.collection}</span>
                    <NetworkBadge network={nft.network} />
                  </div>
                  <h3 className="mt-1 text-base font-bold">{nft.title}</h3>
                  <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                    Stock disponível:{' '}
                    <strong className="text-[var(--color-text-primary)]">{nft.availableStock}</strong>
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3">
                  <span className="text-sm font-bold text-[var(--color-accent)]">
                    {formatEth(nft.priceEth)}
                  </span>
                  <button
                    type="button"
                    disabled={nft.availableStock <= 0 || addToCart.isPending}
                    onClick={() => handleQuickAdd(nft)}
                    className="rounded-xl bg-[var(--color-accent)] px-3 py-2 text-xs font-bold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {nft.availableStock <= 0 ? 'Esgotado' : 'Adicionar'}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}

export function CatalogPage({
  onNavigate,
  onNotify,
}: {
  onNavigate: (path: AppRoutePath | `/nfts/${string}`) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const [filters, setFilters] = useState<CatalogFilters>({
    search: '',
    collection: 'all',
    network: 'all',
    maxPrice: '',
    sort: 'featured',
  });

  const { data, isLoading, isError, refetch } = useNftsQuery(filters);
  const addToCart = useAddToCartMutation();

  const items = data?.items ?? [];

  const clearFilters = () => {
    setFilters({
      search: '',
      collection: 'all',
      network: 'all',
      maxPrice: '',
      sort: 'featured',
    });
  };

  const handleAdd = async (nft: NftItem) => {
    try {
      await addToCart.mutateAsync({
        nftId: nft.id,
        editionId: nft.editions[0]?.id,
        quantity: 1,
      });
      onNotify({
        tone: 'success',
        title: 'Item adicionado',
        description: `${nft.title} foi adicionado ao carrinho.`,
      });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Erro ao adicionar', description: apiErr.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">Explorar NFTs</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Pesquisa por título, coleção ou criador e filtra por rede ou preço máximo em ETH.
          </p>
        </div>
        <span className="text-xs font-medium text-[var(--color-text-muted)]">
          {items.length} {items.length === 1 ? 'resultado' : 'resultados'}
        </span>
      </div>

      <section
        aria-label="Filtros do catálogo"
        className="grid grid-cols-1 gap-3 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 sm:grid-cols-2 lg:grid-cols-5"
      >
        <label className="relative block lg:col-span-2">
          <span className="sr-only">Pesquisar NFTs</span>
          <Search
            className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={filters.search}
            onChange={(e) => setFilters((prev) => ({ ...prev, search: e.target.value }))}
            placeholder="Buscar por nome, coleção ou criador..."
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] py-2 pr-3 pl-9 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-accent)] focus:outline-none"
          />
        </label>

        <label className="block">
          <span className="sr-only">Coleção</span>
          <select
            value={filters.collection}
            onChange={(e) => setFilters((prev) => ({ ...prev, collection: e.target.value }))}
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] focus:outline-none"
          >
            <option value="all">Todas as coleções</option>
            <option value="Relíquias da Forja">Relíquias da Forja</option>
            <option value="Horizonte Terracota">Horizonte Terracota</option>
          </select>
        </label>

        <label className="block">
          <span className="sr-only">Rede</span>
          <select
            value={filters.network}
            onChange={(e) => setFilters((prev) => ({ ...prev, network: e.target.value }))}
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] focus:outline-none"
          >
            <option value="all">Todas as redes</option>
            <option value="ethereum">Ethereum</option>
            <option value="polygon">Polygon</option>
            <option value="solana">Solana</option>
          </select>
        </label>

        <div className="flex gap-2">
          <label className="block flex-1">
            <span className="sr-only">Preço máximo em ETH</span>
            <input
              type="number"
              step="0.01"
              min="0"
              value={filters.maxPrice}
              onChange={(e) => setFilters((prev) => ({ ...prev, maxPrice: e.target.value }))}
              placeholder="Máx ETH"
              className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-sm text-[var(--color-text-primary)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-accent)] focus:outline-none"
            />
          </label>

          <label className="block">
            <span className="sr-only">Ordenar por</span>
            <select
              value={filters.sort}
              onChange={(e) => setFilters((prev) => ({ ...prev, sort: e.target.value }))}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-2.5 py-2 text-sm text-[var(--color-text-primary)] focus:border-[var(--color-accent)] focus:outline-none"
            >
              <option value="featured">Destaque</option>
              <option value="price-asc">Menor preço</option>
              <option value="price-desc">Maior preço</option>
              <option value="stock-desc">Maior stock</option>
            </select>
          </label>
        </div>
      </section>

      {isLoading && <CatalogSkeletonGrid />}

      {isError && (
        <StateFeedbackCard
          tone="error"
          title="Erro ao carregar o catálogo"
          description="O servidor simulado retornou uma falha temporária. Tenta recarregar."
          actionLabel="Recarregar catálogo"
          onAction={() => refetch()}
        />
      )}

      {!isLoading && !isError && items.length === 0 && (
        <StateFeedbackCard
          title="Nenhum NFT encontrado"
          description="Não existem itens que correspondam aos filtros selecionados."
          actionLabel="Limpar filtros"
          onAction={clearFilters}
        />
      )}

      {!isLoading && !isError && items.length > 0 && (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {items.map((nft) => (
            <article
              key={nft.id}
              className="flex flex-col justify-between rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 transition hover:border-[var(--color-accent)]/70"
            >
              <div>
                <button
                  type="button"
                  onClick={() => onNavigate(`/nfts/${nft.id}`)}
                  className="group block w-full overflow-hidden rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
                >
                  <NftArtwork
                    nftId={nft.id}
                    imageUrl={nft.imageUrl}
                    alt={nft.title}
                    className="transition duration-300 group-hover:scale-105"
                  />
                </button>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <span className="truncate text-xs text-[var(--color-text-muted)]">
                    {nft.collection}
                  </span>
                  <NetworkBadge network={nft.network} />
                </div>
                <h2 className="mt-1 text-base font-bold">{nft.title}</h2>
                <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                  Por {nft.creatorName} • Stock:{' '}
                  <strong className="text-[var(--color-text-primary)]">{nft.availableStock}</strong>
                </p>
              </div>

              <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--color-border-subtle)] pt-3">
                <span className="text-sm font-bold text-[var(--color-accent)]">
                  {formatEth(nft.priceEth)}
                </span>
                <button
                  type="button"
                  disabled={nft.availableStock <= 0 || addToCart.isPending}
                  onClick={() => handleAdd(nft)}
                  className="rounded-xl bg-[var(--color-accent)] px-3 py-2 text-xs font-bold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {nft.availableStock <= 0 ? 'Esgotado' : 'Adicionar'}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export function NftDetailPage({
  nftId,
  onNavigate,
  onNotify,
}: {
  nftId: string;
  onNavigate: (path: AppRoutePath) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const { data: nft, isLoading, isError, refetch } = useNftDetailQuery(nftId);
  const addToCart = useAddToCartMutation();

  const [selectedEditionId, setSelectedEditionId] = useState<string>('');
  const [selectedImage, setSelectedImage] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);

  useEffect(() => {
    if (nft) {
      setSelectedEditionId(nft.editions[0]?.id ?? '');
      setSelectedImage(nft.imageUrl);
      setQuantity(1);
    }
  }, [nft]);

  if (isLoading) {
    return (
      <div className="grid gap-8 lg:grid-cols-12">
        <div className="skeleton-shimmer aspect-square rounded-3xl lg:col-span-6" />
        <div className="space-y-4 lg:col-span-6">
          <div className="skeleton-shimmer h-8 w-2/3 rounded" />
          <div className="skeleton-shimmer h-24 w-full rounded" />
          <div className="skeleton-shimmer h-12 w-40 rounded" />
        </div>
      </div>
    );
  }

  if (isError || !nft) {
    return (
      <StateFeedbackCard
        tone="error"
        title="NFT não encontrado"
        description="A peça solicitada não existe ou ocorreu um erro ao carregar os detalhes."
        actionLabel="Voltar ao catálogo"
        onAction={() => onNavigate('/nfts')}
      />
    );
  }

  const activeEdition =
    nft.editions.find((e) => e.id === selectedEditionId) ?? nft.editions[0];
  const unitPrice = activeEdition?.priceEth ?? nft.priceEth;
  const availableStock = activeEdition?.availableStock ?? nft.availableStock;
  const totalEthPreview = multiplyEth(unitPrice, quantity);

  const handleAdd = async () => {
    try {
      await addToCart.mutateAsync({
        nftId: nft.id,
        editionId: activeEdition?.id,
        quantity,
      });
      onNotify({
        tone: 'success',
        title: 'Adicionado ao carrinho',
        description: `${quantity}x ${nft.title} (${formatEth(totalEthPreview)})`,
      });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Falha ao adicionar', description: apiErr.message });
    }
  };

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('/nfts')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar ao catálogo
      </button>

      <div className="grid gap-8 lg:grid-cols-12">
        <div className="space-y-3 lg:col-span-6">
          <div className="overflow-hidden rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-2">
            <NftArtwork
              nftId={nft.id}
              imageUrl={selectedImage || nft.imageUrl}
              alt={nft.title}
              className="rounded-2xl"
            />
          </div>
          {nft.gallery.length > 1 && (
            <div className="flex gap-3">
              {nft.gallery.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`w-16 overflow-hidden rounded-xl border p-0.5 ${
                    (selectedImage || nft.imageUrl) === img
                      ? 'border-[var(--color-accent)]'
                      : 'border-[var(--color-border-subtle)]'
                  }`}
                >
                  <NftArtwork
                    nftId={nft.id}
                    imageUrl={img}
                    alt={`${nft.title} vista ${idx + 1}`}
                    className="rounded-lg"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-6 rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 lg:col-span-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold tracking-wider text-[var(--color-accent)] uppercase">
              {nft.collection}
            </span>
            <NetworkBadge network={nft.network} />
          </div>

          <div>
            <h1 className="text-2xl font-bold sm:text-3xl">{nft.title}</h1>
            <p className="mt-2 text-sm leading-relaxed text-[var(--color-text-muted)]">
              {nft.description}
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-4 text-xs">
            <div>
              <span className="text-[var(--color-text-muted)]">Criador</span>
              <p className="mt-0.5 font-semibold text-[var(--color-text-primary)]">
                {nft.creatorName}
              </p>
            </div>
            <div>
              <span className="text-[var(--color-text-muted)]">Custódia</span>
              <p className="mt-0.5 font-semibold text-[var(--color-text-primary)]">
                {nft.ownerName}
              </p>
            </div>
          </div>

          {nft.editions.length > 0 && (
            <div className="space-y-2">
              <span className="block text-xs font-semibold text-[var(--color-text-muted)]">
                Selecionar edição
              </span>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {nft.editions.map((ed) => {
                  const isSelected = ed.id === activeEdition?.id;
                  return (
                    <button
                      key={ed.id}
                      type="button"
                      onClick={() => {
                        setSelectedEditionId(ed.id);
                        setQuantity(1);
                      }}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left text-xs transition ${
                        isSelected
                          ? 'border-[var(--color-accent)] bg-[var(--color-bg-elevated)]'
                          : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]'
                      }`}
                    >
                      <div>
                        <p className="font-bold text-[var(--color-text-primary)]">{ed.label}</p>
                        <p className="text-[var(--color-text-muted)]">
                          Stock: {ed.availableStock}/{ed.totalSupply}
                        </p>
                      </div>
                      <span className="font-bold text-[var(--color-accent)]">
                        {formatEth(ed.priceEth)}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[var(--color-border-subtle)] pt-4">
            <div>
              <span className="block text-xs text-[var(--color-text-muted)]">Total estimado</span>
              <strong className="text-2xl font-bold text-[var(--color-accent)]">
                {formatEth(totalEthPreview)}
              </strong>
              <span className="ml-2 text-xs text-[var(--color-text-muted)]">
                ({availableStock} disponíveis)
              </span>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                aria-label="Diminuir quantidade"
                disabled={quantity <= 1}
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] disabled:opacity-40"
              >
                <Minus className="h-4 w-4" aria-hidden="true" />
              </button>
              <span className="min-w-8 text-center text-sm font-bold">{quantity}</span>
              <button
                type="button"
                aria-label="Aumentar quantidade"
                disabled={quantity >= availableStock}
                onClick={() => setQuantity((q) => Math.min(availableStock, q + 1))}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] disabled:opacity-40"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <button
              type="button"
              disabled={availableStock <= 0 || addToCart.isPending}
              onClick={handleAdd}
              className="flex-1 rounded-xl bg-[var(--color-accent)] px-5 py-3 text-sm font-bold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
            >
              {availableStock <= 0 ? 'Sem stock disponível' : 'Adicionar ao Carrinho'}
            </button>
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] px-4 py-3 text-xs font-semibold text-[var(--color-text-primary)] hover:border-[var(--color-accent)]"
            >
              Atualizar stock
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export function CartPage({
  onNavigate,
  onNotify,
}: {
  onNavigate: (path: AppRoutePath) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const { data, isLoading, isError, refetch } = useCartQuery();
  const updateItem = useUpdateCartItemMutation();
  const removeItem = useRemoveCartItemMutation();
  const applyCoupon = useApplyCouponMutation();

  const [couponInput, setCouponInput] = useState('');

  useEffect(() => {
    if (data?.quote.couponCode) {
      setCouponInput(data.quote.couponCode);
    }
  }, [data?.quote.couponCode]);

  if (isLoading) {
    return <CatalogSkeletonGrid />;
  }

  if (isError || !data) {
    return (
      <StateFeedbackCard
        tone="error"
        title="Falha ao carregar o carrinho"
        description="Não foi possível consultar os itens ou a cotação atual."
        actionLabel="Tentar novamente"
        onAction={() => refetch()}
      />
    );
  }

  const { items, quote } = data;

  const handleQtyChange = async (nftId: string, editionId: string, nextQty: number) => {
    try {
      await updateItem.mutateAsync({ nftId, editionId, quantity: nextQty });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Conflito de stock', description: apiErr.message });
    }
  };

  const handleRemove = async (nftId: string) => {
    try {
      await removeItem.mutateAsync(nftId);
      onNotify({ tone: 'info', title: 'Item removido do carrinho' });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Erro ao remover', description: apiErr.message });
    }
  };

  const handleCouponSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await applyCoupon.mutateAsync(couponInput);
      onNotify({
        tone: 'success',
        title: couponInput.trim() ? 'Cupão aplicado' : 'Cupão removido',
        description: couponInput.trim() ? 'Desconto de 10% calculado em ETH.' : undefined,
      });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Cupão inválido', description: apiErr.message });
    }
  };

  if (items.length === 0) {
    return (
      <StateFeedbackCard
        title="O teu carrinho está vazio"
        description="Adiciona NFTs do catálogo para calcular a cotação em ETH e prosseguir para o checkout."
        actionLabel="Explorar NFTs"
        onAction={() => onNavigate('/nfts')}
      />
    );
  }

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-8">
        <h1 className="text-2xl font-bold">Carrinho ({items.length})</h1>

        {quote.hasPriceOrStockChanges && (
          <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-4 text-xs text-amber-200">
            Foram detetadas alterações recentes de preço ou stock nos itens do carrinho. A cotação abaixo reflete os valores atuais.
          </div>
        )}

        {items.map((item) => (
          <div
            key={`${item.nftId}-${item.editionId}`}
            className="flex flex-col justify-between gap-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 sm:flex-row sm:items-center"
          >
            <div className="flex items-center gap-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl">
                <NftArtwork
                  nftId={item.nftId}
                  imageUrl={item.imageUrl}
                  alt={item.title}
                />
              </div>
              <div>
                <span className="text-xs text-[var(--color-text-muted)]">{item.collection}</span>
                <h2 className="text-base font-bold">{item.title}</h2>
                <p className="text-xs text-[var(--color-text-muted)]">
                  Unitário:{' '}
                  <strong className="text-[var(--color-accent)]">{formatEth(item.unitPriceEth)}</strong>{' '}
                  • Stock: {item.availableStock}
                </p>
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 sm:justify-end">
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  aria-label={`Diminuir quantidade de ${item.title}`}
                  disabled={updateItem.isPending}
                  onClick={() => handleQtyChange(item.nftId, item.editionId, item.quantity - 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]"
                >
                  <Minus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <span className="min-w-6 text-center text-sm font-bold">{item.quantity}</span>
                <button
                  type="button"
                  aria-label={`Aumentar quantidade de ${item.title}`}
                  disabled={item.quantity >= item.availableStock || updateItem.isPending}
                  onClick={() => handleQtyChange(item.nftId, item.editionId, item.quantity + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] disabled:opacity-40"
                >
                  <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              <div className="text-right">
                <span className="block text-sm font-bold text-[var(--color-text-primary)]">
                  {formatEth(multiplyEth(item.unitPriceEth, item.quantity))}
                </span>
                <button
                  type="button"
                  onClick={() => handleRemove(item.nftId)}
                  className="mt-1 inline-flex items-center gap-1 text-xs text-rose-400 hover:underline"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remover
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      <aside className="h-fit space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 lg:col-span-4">
        <h2 className="text-lg font-bold">Resumo da Cotação</h2>

        <form onSubmit={handleCouponSubmit} className="flex gap-2">
          <label className="sr-only" htmlFor="coupon-code-input">
            Código promocional
          </label>
          <input
            id="coupon-code-input"
            type="text"
            value={couponInput}
            onChange={(e) => setCouponInput(e.target.value)}
            placeholder="Cupão (ex: JUNGLE10)"
            className="flex-1 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-xs text-[var(--color-text-primary)] uppercase focus:border-[var(--color-accent)] focus:outline-none"
          />
          <button
            type="submit"
            disabled={applyCoupon.isPending}
            className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] px-3 py-2 text-xs font-semibold hover:border-[var(--color-accent)]"
          >
            Aplicar
          </button>
        </form>

        <dl className="space-y-2.5 border-t border-[var(--color-border-subtle)] pt-4 text-sm">
          <div className="flex justify-between">
            <dt className="text-[var(--color-text-muted)]">Subtotal</dt>
            <dd className="font-medium">{formatEth(quote.subtotalEth)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--color-text-muted)]">Desconto</dt>
            <dd className="font-medium text-emerald-400">-{formatEth(quote.discountEth)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[var(--color-text-muted)]">Taxa de rede</dt>
            <dd className="font-medium">{formatEth(quote.networkFeeEth)}</dd>
          </div>
          <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-3 text-base font-bold">
            <dt>Total</dt>
            <dd className="text-[var(--color-accent)]">{formatEth(quote.totalEth)}</dd>
          </div>
        </dl>

        <button
          type="button"
          onClick={() => onNavigate('/checkout')}
          className="w-full rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-bold text-[#120b06] transition hover:bg-[var(--color-accent-hover)]"
        >
          Prosseguir para Checkout
        </button>
      </aside>
    </div>
  );
}

export function CheckoutPage({
  onNavigate,
  onNotify,
}: {
  onNavigate: (path: AppRoutePath | `/orders/${string}`) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const { data: cartData } = useCartQuery();
  const { data: wallets = [] } = useWalletsQuery(true);
  const createOrder = useCreateOrderMutation();

  const [selectedWalletId, setSelectedWalletId] = useState<string>('');
  const [selectedNetwork, setSelectedNetwork] = useState<NetworkId>('ethereum');
  const [idempotencyKey, setIdempotencyKey] = useState<string>(() => `idem-${Date.now()}`);

  useEffect(() => {
    const primary = wallets.find((w) => w.isPrimary) ?? wallets[0];
    if (primary) {
      setSelectedWalletId(primary.id);
      setSelectedNetwork(primary.network);
    }
  }, [wallets]);

  const handleConfirmOrder = async () => {
    try {
      const result = await createOrder.mutateAsync({
        walletId: selectedWalletId,
        network: selectedNetwork,
        idempotencyKey,
      });

      setIdempotencyKey(`idem-${Date.now()}`);
      onNotify({
        tone: 'success',
        title: result.idempotentReplay ? 'Pedido já registado' : 'Pedido enviado!',
        description: `Pedido ${result.order.id} em processamento na rede.`,
      });
      onNavigate(`/orders/${result.order.id}`);
    } catch (err) {
      const apiErr = parseApiError(err);
      if (apiErr.code === 'SESSION_EXPIRED' || apiErr.code === 'UNAUTHORIZED') {
        onNotify({
          tone: 'error',
          title: 'Sessão expirada',
          description: 'Inicia sessão novamente para concluir a compra.',
        });
        onNavigate('/login');
        return;
      }
      onNotify({
        tone: 'error',
        title: 'Falha no checkout',
        description: apiErr.message,
      });
    }
  };

  const quote = cartData?.quote;
  const items = cartData?.items ?? [];

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-6 lg:col-span-7">
        <h1 className="text-2xl font-bold">Checkout</h1>

        <section className="space-y-3 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
          <h2 className="text-base font-bold">1. Carteira conectada</h2>
          {wallets.length === 0 ? (
            <p className="text-sm text-[var(--color-text-muted)]">
              Nenhuma carteira disponível. Adiciona uma em{' '}
              <button
                type="button"
                onClick={() => onNavigate('/wallets')}
                className="font-semibold text-[var(--color-accent)] underline"
              >
                Carteiras
              </button>
              .
            </p>
          ) : (
            <div className="space-y-2">
              {wallets.map((wallet) => (
                <label
                  key={wallet.id}
                  className={`flex cursor-pointer items-center justify-between rounded-xl border p-3.5 text-sm ${
                    selectedWalletId === wallet.id
                      ? 'border-[var(--color-accent)] bg-[var(--color-bg-elevated)]'
                      : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="checkout-wallet"
                      checked={selectedWalletId === wallet.id}
                      onChange={() => {
                        setSelectedWalletId(wallet.id);
                        setSelectedNetwork(wallet.network);
                      }}
                    />
                    <div>
                      <p className="font-bold">{wallet.label}</p>
                      <p className="text-xs text-[var(--color-text-muted)]">{wallet.address}</p>
                    </div>
                  </div>
                  <NetworkBadge network={wallet.network} />
                </label>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-3 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5">
          <h2 className="text-base font-bold">2. Rede de liquidação</h2>
          <div className="grid grid-cols-3 gap-2">
            {(['ethereum', 'polygon', 'solana'] as NetworkId[]).map((net) => (
              <button
                key={net}
                type="button"
                onClick={() => setSelectedNetwork(net)}
                className={`rounded-xl border py-2.5 text-xs font-bold capitalize ${
                  selectedNetwork === net
                    ? 'border-[var(--color-accent)] bg-[var(--color-bg-elevated)] text-[var(--color-accent)]'
                    : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] text-[var(--color-text-muted)]'
                }`}
              >
                {net}
              </button>
            ))}
          </div>
        </section>
      </div>

      <aside className="h-fit space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-5 lg:col-span-5">
        <h2 className="text-lg font-bold">Resumo do Pedido</h2>
        <div className="divide-y divide-[var(--color-border-subtle)] text-sm">
          {items.map((item) => (
            <div key={`${item.nftId}-${item.editionId}`} className="flex justify-between py-2.5">
              <span>
                {item.quantity}x {item.title}
              </span>
              <span className="font-semibold">
                {formatEth(multiplyEth(item.unitPriceEth, item.quantity))}
              </span>
            </div>
          ))}
        </div>

        {quote && (
          <dl className="space-y-2 border-t border-[var(--color-border-subtle)] pt-3 text-sm">
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-muted)]">Subtotal</dt>
              <dd>{formatEth(quote.subtotalEth)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-muted)]">Desconto</dt>
              <dd className="text-emerald-400">-{formatEth(quote.discountEth)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-[var(--color-text-muted)]">Taxa de rede</dt>
              <dd>{formatEth(quote.networkFeeEth)}</dd>
            </div>
            <div className="flex justify-between border-t border-[var(--color-border-subtle)] pt-2.5 text-base font-bold">
              <dt>Total a pagar</dt>
              <dd className="text-[var(--color-accent)]">{formatEth(quote.totalEth)}</dd>
            </div>
          </dl>
        )}

        <button
          type="button"
          disabled={createOrder.isPending || items.length === 0}
          onClick={handleConfirmOrder}
          className="w-full rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-bold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] disabled:cursor-not-allowed disabled:opacity-50"
        >
          {createOrder.isPending ? 'A processar pedido...' : 'Confirmar Compra'}
        </button>
      </aside>
    </div>
  );
}

export function OrdersPage({
  onNavigate,
}: {
  onNavigate: (path: `/orders/${string}` | '/login') => void;
}) {
  const { data: orders = [], isLoading, isError, error, refetch } = useOrdersQuery(true);

  if (isLoading) {
    return <CatalogSkeletonGrid />;
  }

  if (isError) {
    const apiErr = parseApiError(error);
    if (apiErr.code === 'UNAUTHORIZED' || apiErr.code === 'SESSION_EXPIRED') {
      return (
        <StateFeedbackCard
          tone="error"
          title="Sessão necessária"
          description={apiErr.message}
          actionLabel="Ir para Login"
          onAction={() => onNavigate('/login')}
        />
      );
    }
    return (
      <StateFeedbackCard
        tone="error"
        title="Erro ao carregar pedidos"
        description={apiErr.message}
        actionLabel="Tentar novamente"
        onAction={() => refetch()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold">Histórico de Pedidos</h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            Acompanha o estado dos teus pedidos e hashes de transação em tempo real.
          </p>
        </div>
        <button
          type="button"
          onClick={() => refetch()}
          className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-3.5 py-2 text-xs font-semibold hover:border-[var(--color-accent)]"
        >
          Atualizar lista
        </button>
      </div>

      {orders.length === 0 ? (
        <StateFeedbackCard
          title="Ainda não tens pedidos"
          description="Quando concluíres um checkout, os teus pedidos aparecerão aqui."
        />
      ) : (
        <div className="space-y-3">
          {orders.map((order: OrderRecord) => (
            <button
              key={order.id}
              type="button"
              onClick={() => onNavigate(`/orders/${order.id}`)}
              className="flex w-full flex-col justify-between gap-3 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4 text-left transition hover:border-[var(--color-accent)] sm:flex-row sm:items-center"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2.5">
                  <span className="font-mono text-sm font-bold">{order.id}</span>
                  <OrderStatusBadge status={order.status} />
                  <NetworkBadge network={order.network} />
                </div>
                <p className="font-mono text-xs text-[var(--color-text-muted)]">
                  TX: {order.txHash.slice(0, 18)}...
                </p>
              </div>
              <div className="text-right">
                <span className="block text-base font-bold text-[var(--color-accent)]">
                  {formatEth(order.totalEth)}
                </span>
                <span className="text-xs text-[var(--color-text-muted)]">
                  {order.items.length} {order.items.length === 1 ? 'item' : 'itens'}
                </span>
              </div>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export function OrderDetailPage({
  orderId,
  onNavigate,
  onNotify,
}: {
  orderId: string;
  onNavigate: (path: AppRoutePath) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const { data: order, isLoading, isError, refetch } = useOrderDetailQuery(orderId, true);
  const [copied, setCopied] = useState(false);

  const handleCopyTx = async (txHash: string) => {
    try {
      await navigator.clipboard.writeText(txHash);
      setCopied(true);
      onNotify({ tone: 'success', title: 'TX Hash copiado' });
      setTimeout(() => setCopied(false), 1800);
    } catch {
      onNotify({ tone: 'info', title: 'Hash da transação', description: txHash });
    }
  };

  if (isLoading) {
    return <CatalogSkeletonGrid />;
  }

  if (isError || !order) {
    return (
      <StateFeedbackCard
        tone="error"
        title="Pedido não encontrado"
        description="Não foi possível localizar o detalhe deste pedido."
        actionLabel="Ver todos os pedidos"
        onAction={() => onNavigate('/orders')}
      />
    );
  }

  return (
    <div className="space-y-6">
      <button
        type="button"
        onClick={() => onNavigate('/orders')}
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-primary)]"
      >
        <ArrowLeft className="h-4 w-4" aria-hidden="true" />
        Voltar aos pedidos
      </button>

      <div className="space-y-6 rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border-subtle)] pb-4">
          <div>
            <span className="text-xs text-[var(--color-text-muted)]">Detalhe do Pedido</span>
            <h1 className="font-mono text-2xl font-bold">{order.id}</h1>
          </div>
          <div className="flex items-center gap-2">
            <OrderStatusBadge status={order.status} />
            <NetworkBadge network={order.network} />
            <button
              type="button"
              onClick={() => refetch()}
              className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] px-3 py-1.5 text-xs font-semibold"
            >
              Atualizar
            </button>
          </div>
        </div>

        <div className="space-y-2 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-4">
          <span className="block text-xs text-[var(--color-text-muted)]">Hash da Transação</span>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <code className="text-xs break-all text-[var(--color-text-primary)]">{order.txHash}</code>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => handleCopyTx(order.txHash)}
                className="inline-flex items-center gap-1 rounded-lg border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-2.5 py-1.5 text-xs font-semibold"
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                    Copiado
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                    Copiar
                  </>
                )}
              </button>
              <a
                href={order.explorerUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-[var(--color-bg-elevated)] px-2.5 py-1.5 text-xs font-semibold text-[var(--color-accent)]"
              >
                Explorer
                <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
            </div>
          </div>
        </div>

        <div className="space-y-3">
          <h2 className="text-sm font-bold">Itens incluídos</h2>
          {order.items.map((item) => (
            <div
              key={`${item.nftId}-${item.editionId}`}
              className="flex items-center justify-between rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] p-3 text-sm"
            >
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg">
                  <NftArtwork
                    nftId={item.nftId}
                    imageUrl={item.imageUrl}
                    alt={item.title}
                  />
                </div>
                <div>
                  <p className="font-bold">{item.title}</p>
                  <p className="text-xs text-[var(--color-text-muted)]">
                    Quantidade: {item.quantity} • Unitário: {formatEth(item.unitPriceEth)}
                  </p>
                </div>
              </div>
              <span className="font-bold text-[var(--color-accent)]">
                {formatEth(multiplyEth(item.unitPriceEth, item.quantity))}
              </span>
            </div>
          ))}
        </div>

        <dl className="grid grid-cols-2 gap-3 border-t border-[var(--color-border-subtle)] pt-4 text-sm sm:grid-cols-4">
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Subtotal</dt>
            <dd className="font-semibold">{formatEth(order.subtotalEth)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Desconto</dt>
            <dd className="font-semibold text-emerald-400">-{formatEth(order.discountEth)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Taxa de rede</dt>
            <dd className="font-semibold">{formatEth(order.networkFeeEth)}</dd>
          </div>
          <div>
            <dt className="text-xs text-[var(--color-text-muted)]">Total pago</dt>
            <dd className="text-base font-bold text-[var(--color-accent)]">
              {formatEth(order.totalEth)}
            </dd>
          </div>
        </dl>
      </div>
    </div>
  );
}

export function AccountPage({
  onNavigate,
  onNotify,
}: {
  onNavigate: (path: AppRoutePath) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const { data: profile, isLoading, isError, error, refetch } = useProfileQuery();
  const updateProfile = useUpdateProfileMutation();
  const logout = useLogoutMutation();
  const resetScenario = useResetScenarioMutation();

  const [name, setName] = useState('');
  const [handle, setHandle] = useState('');
  const [bio, setBio] = useState('');

  useEffect(() => {
    if (profile) {
      setName(profile.name);
      setHandle(profile.handle);
      setBio(profile.bio);
    }
  }, [profile]);

  if (isLoading) {
    return <CatalogSkeletonGrid />;
  }

  if (isError || !profile) {
    const apiErr = parseApiError(error);
    return (
      <StateFeedbackCard
        tone="error"
        title="Sessão indisponível"
        description={apiErr.message}
        actionLabel="Ir para Login"
        onAction={() => onNavigate('/login')}
      />
    );
  }

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await updateProfile.mutateAsync({ name, handle, bio });
      onNotify({ tone: 'success', title: 'Perfil atualizado' });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Erro ao guardar', description: apiErr.message });
    }
  };

  const handleLogout = async () => {
    await logout.mutateAsync();
    onNotify({ tone: 'info', title: 'Sessão terminada' });
    onNavigate('/login');
  };

  const handleTriggerScenario = async (scenario: string) => {
    await resetScenario.mutateAsync(scenario);
    onNotify({
      tone: 'info',
      title: 'Cenário de teste ativado',
      description: `Estado reposto para "${scenario}".`,
    });
    refetch();
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <form
        onSubmit={handleSaveProfile}
        className="space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 lg:col-span-7"
      >
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold">Conta do Colecionador</h1>
            <p className="text-sm text-[var(--color-text-muted)]">{profile.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/30 px-3 py-2 text-xs font-semibold text-rose-300"
          >
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            Sair
          </button>
        </div>

        <label className="block space-y-1 text-sm">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">Nome</span>
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2"
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">Handle</span>
          <input
            type="text"
            value={handle}
            onChange={(e) => setHandle(e.target.value)}
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2"
          />
        </label>

        <label className="block space-y-1 text-sm">
          <span className="text-xs font-semibold text-[var(--color-text-muted)]">Bio</span>
          <textarea
            rows={3}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2"
          />
        </label>

        <button
          type="submit"
          disabled={updateProfile.isPending}
          className="rounded-xl bg-[var(--color-accent)] px-5 py-2.5 text-sm font-bold text-[#120b06] hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
        >
          {updateProfile.isPending ? 'A guardar...' : 'Guardar Alterações'}
        </button>
      </form>

      <aside className="h-fit space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 lg:col-span-5">
        <h2 className="text-base font-bold">Ferramentas de Simulação (QA / E2E)</h2>
        <p className="text-xs text-[var(--color-text-muted)]">
          Dispara cenários determinísticos no banco simulado ou eventos em tempo real no catálogo.
        </p>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => handleTriggerScenario('default')}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-xs font-semibold hover:border-[var(--color-accent)]"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset Padrão
          </button>
          <button
            type="button"
            onClick={() => handleTriggerScenario('low-stock')}
            className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-xs font-semibold hover:border-[var(--color-accent)]"
          >
            Stock Baixo (1)
          </button>
          <button
            type="button"
            onClick={() => handleTriggerScenario('expired-session')}
            className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-xs font-semibold hover:border-[var(--color-accent)]"
          >
            Expirar Sessão
          </button>
          <button
            type="button"
            onClick={() => {
              realtimeManager.emitSimulatedNftChange({
                nftId: 'nft-101',
                priceDeltaEth: '0.05',
                stockDelta: -1,
              });
              onNotify({
                tone: 'info',
                title: 'Evento nft.updated emitido',
                description: 'Preço +0.05 ETH e stock -1 em Coração de Âmbar #01.',
              });
            }}
            className="rounded-xl border border-[var(--color-accent)]/50 bg-[var(--color-accent)]/10 px-3 py-2 text-xs font-semibold text-[var(--color-accent)]"
          >
            Simular Realtime NFT
          </button>
        </div>
      </aside>
    </div>
  );
}

export function WalletsPage({
  onNavigate,
  onNotify,
}: {
  onNavigate: (path: AppRoutePath) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const { data: wallets = [], isLoading, isError, error, refetch } = useWalletsQuery(true);
  const createWallet = useCreateWalletMutation();
  const setPrimary = useSetPrimaryWalletMutation();
  const deleteWallet = useDeleteWalletMutation();

  const [label, setLabel] = useState('');
  const [address, setAddress] = useState('');
  const [network, setNetwork] = useState<NetworkId>('ethereum');

  if (isLoading) {
    return <CatalogSkeletonGrid />;
  }

  if (isError) {
    const apiErr = parseApiError(error);
    if (apiErr.code === 'UNAUTHORIZED' || apiErr.code === 'SESSION_EXPIRED') {
      return (
        <StateFeedbackCard
          tone="error"
          title="Sessão necessária"
          description={apiErr.message}
          actionLabel="Ir para Login"
          onAction={() => onNavigate('/login')}
        />
      );
    }
    return (
      <StateFeedbackCard
        tone="error"
        title="Erro ao carregar carteiras"
        description={apiErr.message}
        actionLabel="Tentar novamente"
        onAction={() => refetch()}
      />
    );
  }

  const handleAddWallet = async (e: FormEvent) => {
    e.preventDefault();
    try {
      await createWallet.mutateAsync({ label, address, network });
      setLabel('');
      setAddress('');
      onNotify({ tone: 'success', title: 'Carteira adicionada' });
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Erro ao adicionar carteira', description: apiErr.message });
    }
  };

  return (
    <div className="grid gap-8 lg:grid-cols-12">
      <div className="space-y-4 lg:col-span-7">
        <h1 className="text-2xl font-bold">Carteiras</h1>
        {wallets.length === 0 ? (
          <StateFeedbackCard
            title="Nenhuma carteira cadastrada"
            description="Adiciona uma carteira ao lado para usar no checkout."
          />
        ) : (
          <div className="space-y-3">
            {wallets.map((wallet) => (
              <div
                key={wallet.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <Wallet className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
                    <span className="font-bold">{wallet.label}</span>
                    {wallet.isPrimary && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-300">
                        <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                        Principal
                      </span>
                    )}
                  </div>
                  <p className="mt-1 font-mono text-xs text-[var(--color-text-muted)]">
                    {wallet.address}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  <NetworkBadge network={wallet.network} />
                  {!wallet.isPrimary && (
                    <button
                      type="button"
                      onClick={() => setPrimary.mutateAsync(wallet.id)}
                      className="rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-1.5 text-xs font-semibold hover:border-[var(--color-accent)]"
                    >
                      Tornar principal
                    </button>
                  )}
                  <button
                    type="button"
                    aria-label={`Remover carteira ${wallet.label}`}
                    onClick={() => deleteWallet.mutateAsync(wallet.id)}
                    className="rounded-xl border border-rose-500/30 bg-rose-950/20 p-2 text-rose-300 hover:bg-rose-950/40"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <form
        onSubmit={handleAddWallet}
        className="h-fit space-y-4 rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 lg:col-span-5"
      >
        <h2 className="text-lg font-bold">Adicionar Carteira</h2>

        <label className="block space-y-1 text-xs font-semibold text-[var(--color-text-muted)]">
          <span>Etiqueta</span>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Ex: Carteira de Jogos"
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-sm text-[var(--color-text-primary)]"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-[var(--color-text-muted)]">
          <span>Endereço</span>
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            placeholder="0x1234...ABCD"
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-sm text-[var(--color-text-primary)]"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-[var(--color-text-muted)]">
          <span>Rede</span>
          <select
            value={network}
            onChange={(e) => setNetwork(e.target.value as NetworkId)}
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2 text-sm text-[var(--color-text-primary)]"
          >
            <option value="ethereum">Ethereum</option>
            <option value="polygon">Polygon</option>
            <option value="solana">Solana</option>
          </select>
        </label>

        <button
          type="submit"
          disabled={createWallet.isPending}
          className="w-full rounded-xl bg-[var(--color-accent)] px-4 py-2.5 text-sm font-bold text-[#120b06] hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
        >
          {createWallet.isPending ? 'A adicionar...' : 'Adicionar Carteira'}
        </button>
      </form>
    </div>
  );
}

export function LoginPage({
  onNavigate,
  onNotify,
}: {
  onNavigate: (path: AppRoutePath) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}) {
  const login = useLoginMutation();
  const [email, setEmail] = useState('lucas@junglegaming.io');
  const [password, setPassword] = useState('Password123!');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      const session = await login.mutateAsync({ email, password });
      onNotify({
        tone: 'success',
        title: `Bem-vindo, ${session.user.name}`,
        description: 'Sessão iniciada com sucesso.',
      });
      onNavigate('/account');
    } catch (err) {
      const apiErr = parseApiError(err);
      onNotify({ tone: 'error', title: 'Falha no login', description: apiErr.message });
    }
  };

  return (
    <div className="mx-auto max-w-md rounded-3xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-6 sm:p-8">
      <h1 className="text-2xl font-bold">Entrar na Conta</h1>
      <p className="mt-1 text-sm text-[var(--color-text-muted)]">
        Usa uma conta de demonstração:{' '}
        <code className="text-[var(--color-accent)]">lucas@junglegaming.io</code> ou{' '}
        <code className="text-[var(--color-accent)]">marina@junglegaming.io</code> (senha:{' '}
        <code className="text-[var(--color-accent)]">Password123!</code>).
      </p>

      <form onSubmit={handleSubmit} className="mt-6 space-y-4">
        <label className="block space-y-1 text-xs font-semibold text-[var(--color-text-muted)]">
          <span>E-mail</span>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2.5 text-sm text-[var(--color-text-primary)]"
          />
        </label>

        <label className="block space-y-1 text-xs font-semibold text-[var(--color-text-muted)]">
          <span>Palavra-passe</span>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            className="w-full rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)] px-3 py-2.5 text-sm text-[var(--color-text-primary)]"
          />
        </label>

        <button
          type="submit"
          disabled={login.isPending}
          className="w-full rounded-xl bg-[var(--color-accent)] px-4 py-3 text-sm font-bold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] disabled:opacity-50"
        >
          {login.isPending ? 'A entrar...' : 'Entrar'}
        </button>
      </form>
    </div>
  );
}