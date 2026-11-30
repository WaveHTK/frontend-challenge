import type { ReactNode } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  Info,
  RefreshCw,
  ShoppingBag,
  User,
  Wallet,
  Wifi,
  WifiOff,
  X,
} from 'lucide-react';
import type { NetworkId, OrderStatus } from './marketplace';
import type { RealtimeConnectionStatus } from '../../lib/realtime';

export type AppRoutePath =
  | '/'
  | '/nfts'
  | '/cart'
  | '/checkout'
  | '/orders'
  | '/account'
  | '/wallets'
  | '/login';

export interface ToastMessage {
  id: string;
  tone: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}

export function NetworkBadge({ network }: { network: NetworkId }) {
  const labelMap: Record<NetworkId, string> = {
    ethereum: 'Ethereum',
    polygon: 'Polygon',
    solana: 'Solana',
  };

  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] px-2.5 py-0.5 text-xs font-medium text-[var(--color-text-primary)]">
      <span className="h-1.5 w-1.5 rounded-full bg-[var(--color-accent)]" />
      {labelMap[network]}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  const styles: Record<OrderStatus, string> = {
    pending: 'border-amber-500/40 bg-amber-500/10 text-amber-300',
    confirmed: 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300',
    rejected: 'border-rose-500/40 bg-rose-500/10 text-rose-300',
  };
  const labels: Record<OrderStatus, string> = {
    pending: 'Pendente',
    confirmed: 'Confirmado',
    rejected: 'Rejeitado',
  };

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${styles[status]}`}
    >
      {labels[status]}
    </span>
  );
}

export function RealtimeIndicator({ status }: { status: RealtimeConnectionStatus }) {
  const config: Record<
    RealtimeConnectionStatus,
    { label: string; dotClass: string; icon: ReactNode }
  > = {
    connected: {
      label: 'Ao vivo',
      dotClass: 'bg-emerald-400',
      icon: <Wifi className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />,
    },
    reconnecting: {
      label: 'A reconectar...',
      dotClass: 'bg-amber-400',
      icon: <RefreshCw className="h-3.5 w-3.5 animate-spin text-amber-400" aria-hidden="true" />,
    },
    disconnected: {
      label: 'Desligado',
      dotClass: 'bg-zinc-500',
      icon: <WifiOff className="h-3.5 w-3.5 text-zinc-400" aria-hidden="true" />,
    },
  };

  const current = config[status];

  return (
    <div
      role="status"
      aria-live="polite"
      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-2.5 py-1 text-xs text-[var(--color-text-muted)]"
    >
      {current.icon}
      <span>{current.label}</span>
    </div>
  );
}

export function CatalogSkeletonGrid() {
  return (
    <div
      aria-label="A carregar catálogo"
      className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4"
    >
      {Array.from({ length: 4 }).map((_, index) => (
        <div
          key={index}
          className="overflow-hidden rounded-2xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] p-4"
        >
          <div className="skeleton-shimmer aspect-square w-full rounded-xl" />
          <div className="skeleton-shimmer mt-4 h-4 w-2/3 rounded" />
          <div className="skeleton-shimmer mt-2 h-3 w-1/2 rounded" />
          <div className="mt-4 flex items-center justify-between">
            <div className="skeleton-shimmer h-5 w-20 rounded" />
            <div className="skeleton-shimmer h-9 w-24 rounded-xl" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function StateFeedbackCard({
  title,
  description,
  actionLabel,
  onAction,
  tone = 'neutral',
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'neutral' | 'error';
}) {
  return (
    <div
      className={`rounded-2xl border p-6 text-center ${
        tone === 'error'
          ? 'border-rose-500/40 bg-rose-950/20'
          : 'border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]'
      }`}
    >
      <div className="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-[var(--color-bg-elevated)] text-[var(--color-accent)]">
        {tone === 'error' ? (
          <AlertTriangle className="h-5 w-5 text-rose-400" aria-hidden="true" />
        ) : (
          <Info className="h-5 w-5" aria-hidden="true" />
        )}
      </div>
      <h3 className="text-base font-semibold text-[var(--color-text-primary)]">{title}</h3>
      <p className="mx-auto mt-1 max-w-md text-sm text-[var(--color-text-muted)]">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          className="mt-4 inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-4 py-2 text-sm font-semibold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
}

export function ToastStack({
  toasts,
  onDismiss,
}: {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}) {
  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed right-4 bottom-20 z-50 flex w-full max-w-sm flex-col gap-2 sm:bottom-5"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="flex items-start justify-between gap-3 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-elevated)] p-3.5 shadow-xl"
        >
          <div className="flex items-start gap-2.5">
            {toast.tone === 'success' && (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" aria-hidden="true" />
            )}
            {toast.tone === 'error' && (
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" aria-hidden="true" />
            )}
            {toast.tone === 'info' && (
              <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-accent)]" aria-hidden="true" />
            )}
            <div>
              <p className="text-sm font-semibold text-[var(--color-text-primary)]">
                {toast.title}
              </p>
              {toast.description && (
                <p className="mt-0.5 text-xs text-[var(--color-text-muted)]">
                  {toast.description}
                </p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            aria-label="Fechar notificação"
            className="rounded-lg p-1 text-[var(--color-text-muted)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      ))}
    </div>
  );
}

export function MarketplaceShell({
  currentPath,
  onNavigate,
  cartCount,
  userHandle,
  realtimeStatus,
  children,
}: {
  currentPath: string;
  onNavigate: (path: AppRoutePath) => void;
  cartCount: number;
  userHandle?: string | null;
  realtimeStatus: RealtimeConnectionStatus;
  children: ReactNode;
}) {
  const navItems: { path: AppRoutePath; label: string }[] = [
    { path: '/', label: 'Início' },
    { path: '/nfts', label: 'Explorar NFTs' },
    { path: '/orders', label: 'Pedidos' },
    { path: '/wallets', label: 'Carteiras' },
    { path: '/account', label: 'Conta' },
  ];

  return (
    <div className="min-h-screen bg-[var(--color-bg-canvas)] text-[var(--color-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-xl focus:bg-[var(--color-accent)] focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-[#120b06]"
      >
        Saltar para o conteúdo principal
      </a>

      <header className="sticky top-0 z-40 border-b border-[var(--color-border-subtle)] bg-[var(--color-bg-canvas)]/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3.5 sm:px-6">
          <button
            type="button"
            onClick={() => onNavigate('/')}
            className="flex items-center gap-2.5 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
          >
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--color-accent)] text-[#120b06]">
              <Flame className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <span className="block text-sm font-bold tracking-tight">Jungle Forge</span>
              <span className="block text-[11px] text-[var(--color-text-muted)]">
                NFT Marketplace
              </span>
            </div>
          </button>

          <nav aria-label="Navegação principal" className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => {
              const active =
                item.path === '/'
                  ? currentPath === '/'
                  : currentPath.startsWith(item.path);
              return (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => onNavigate(item.path)}
                  aria-current={active ? 'page' : undefined}
                  className={`rounded-xl px-3.5 py-2 text-sm font-medium transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)] ${
                    active
                      ? 'bg-[var(--color-bg-elevated)] text-[var(--color-accent)]'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-bg-surface)] hover:text-[var(--color-text-primary)]'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          <div className="flex items-center gap-2.5">
            <RealtimeIndicator status={realtimeStatus} />

            <button
              type="button"
              onClick={() => onNavigate('/cart')}
              aria-label={`Carrinho com ${cartCount} itens`}
              className="relative inline-flex items-center gap-2 rounded-xl border border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)] px-3 py-2 text-sm font-medium text-[var(--color-text-primary)] transition hover:border-[var(--color-accent)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            >
              <ShoppingBag className="h-4 w-4 text-[var(--color-accent)]" aria-hidden="true" />
              <span className="hidden sm:inline">Carrinho</span>
              <span
                data-testid="cart-badge-count"
                className="inline-flex min-w-5 items-center justify-center rounded-full bg-[var(--color-accent)] px-1.5 py-0.5 text-xs font-bold text-[#120b06]"
              >
                {cartCount}
              </span>
            </button>

            <button
              type="button"
              onClick={() => onNavigate(userHandle ? '/account' : '/login')}
              className="inline-flex items-center gap-2 rounded-xl bg-[var(--color-accent)] px-3.5 py-2 text-sm font-semibold text-[#120b06] transition hover:bg-[var(--color-accent-hover)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-accent)]"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span className="max-w-28 truncate">{userHandle ?? 'Entrar'}</span>
            </button>
          </div>
        </div>
      </header>

      <main id="main-content" className="mx-auto max-w-7xl px-4 py-6 pb-24 sm:px-6 md:pb-12">
        {children}
      </main>

      <nav
        aria-label="Navegação mobile"
        className="fixed right-0 bottom-0 left-0 z-40 flex items-center justify-around border-t border-[var(--color-border-subtle)] bg-[var(--color-bg-surface)]/95 px-2 py-2 backdrop-blur md:hidden"
      >
        <button
          type="button"
          onClick={() => onNavigate('/')}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs ${
            currentPath === '/' ? 'text-[var(--color-accent)] font-semibold' : 'text-[var(--color-text-muted)]'
          }`}
        >
          <Flame className="h-4 w-4" aria-hidden="true" />
          <span>Início</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/nfts')}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs ${
            currentPath.startsWith('/nfts') ? 'text-[var(--color-accent)] font-semibold' : 'text-[var(--color-text-muted)]'
          }`}
        >
          <ShoppingBag className="h-4 w-4" aria-hidden="true" />
          <span>Explorar</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate('/orders')}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs ${
            currentPath.startsWith('/orders') ? 'text-[var(--color-accent)] font-semibold' : 'text-[var(--color-text-muted)]'
          }`}
        >
          <Wallet className="h-4 w-4" aria-hidden="true" />
          <span>Pedidos</span>
        </button>
        <button
          type="button"
          onClick={() => onNavigate(userHandle ? '/account' : '/login')}
          className={`flex flex-col items-center gap-1 rounded-xl px-3 py-1.5 text-xs ${
            currentPath.startsWith('/account') || currentPath.startsWith('/login')
              ? 'text-[var(--color-accent)] font-semibold'
              : 'text-[var(--color-text-muted)]'
          }`}
        >
          <User className="h-4 w-4" aria-hidden="true" />
          <span>{userHandle ? 'Conta' : 'Entrar'}</span>
        </button>
      </nav>
    </div>
  );
}