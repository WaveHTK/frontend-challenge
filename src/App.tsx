import { useCallback, useEffect, useState } from 'react';
import {
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
  useNavigate,
  useRouterState,
} from '@tanstack/react-router';
import {
  MarketplaceShell,
  ToastStack,
  type AppRoutePath,
  type ToastMessage,
} from './features/marketplace/components';
import { useCartQuery, useProfileQuery, useRealtimeStatus } from './features/marketplace/hooks';
import {
  AccountPage,
  CartPage,
  CatalogPage,
  CheckoutPage,
  HomePage,
  LoginPage,
  NftDetailPage,
  OrderDetailPage,
  OrdersPage,
  WalletsPage,
} from './routes/pages';

function RootLayout() {
  const routerState = useRouterState();
  const navigate = useNavigate();
  const realtimeStatus = useRealtimeStatus();
  const { data: cartData } = useCartQuery();
  const { data: profile } = useProfileQuery();

  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const notify = useCallback(
    (toast: Omit<ToastMessage, 'id'>) => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
      window.setTimeout(() => {
        dismissToast(id);
      }, 4200);
    },
    [dismissToast],
  );

  useEffect(() => {
    const onRealtimeAlert = (event: Event) => {
      const customEvent = event as CustomEvent<{ title?: string; description?: string }>;
      if (customEvent.detail?.title) {
        notify({
          tone: 'info',
          title: customEvent.detail.title,
          description: customEvent.detail.description,
        });
      }
    };
    window.addEventListener('marketplace:realtime-toast', onRealtimeAlert);
    return () => window.removeEventListener('marketplace:realtime-toast', onRealtimeAlert);
  }, [notify]);

  const handleNavigate = useCallback(
    (to: AppRoutePath | `/nfts/${string}` | `/orders/${string}`) => {
      navigate({ to });
    },
    [navigate],
  );

  const cartCount = (cartData?.items ?? []).reduce((sum, item) => sum + item.quantity, 0);

  return (
    <>
      <MarketplaceShell
        currentPath={routerState.location.pathname}
        onNavigate={handleNavigate}
        cartCount={cartCount}
        userHandle={profile?.handle ?? null}
        realtimeStatus={realtimeStatus}
      >
        <RouterOutletBridge notify={notify} onNavigate={handleNavigate} />
      </MarketplaceShell>
      <ToastStack toasts={toasts} onDismiss={dismissToast} />
    </>
  );
}

function RouterOutletBridge({
  notify,
  onNavigate,
}: {
  notify: (toast: Omit<ToastMessage, 'id'>) => void;
  onNavigate: (to: AppRoutePath | `/nfts/${string}` | `/orders/${string}`) => void;
}) {
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  if (pathname === '/') {
    return <HomePage onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname === '/nfts') {
    return <CatalogPage onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname.startsWith('/nfts/')) {
    const nftId = pathname.replace('/nfts/', '').trim();
    return <NftDetailPage nftId={nftId} onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname === '/cart') {
    return <CartPage onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname === '/checkout') {
    return <CheckoutPage onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname === '/orders') {
    return <OrdersPage onNavigate={onNavigate} />;
  }
  if (pathname.startsWith('/orders/')) {
    const orderId = pathname.replace('/orders/', '').trim();
    return <OrderDetailPage orderId={orderId} onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname === '/account') {
    return <AccountPage onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname === '/wallets') {
    return <WalletsPage onNavigate={onNavigate} onNotify={notify} />;
  }
  if (pathname === '/login') {
    return <LoginPage onNavigate={onNavigate} onNotify={notify} />;
  }

  return <HomePage onNavigate={onNavigate} onNotify={notify} />;
}

const rootRoute = createRootRoute({
  component: RootLayout,
});

const indexRoute = createRoute({ getParentRoute: () => rootRoute, path: '/' });
const nftsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/nfts' });
const nftDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/nfts/$id' });
const cartRoute = createRoute({ getParentRoute: () => rootRoute, path: '/cart' });
const checkoutRoute = createRoute({ getParentRoute: () => rootRoute, path: '/checkout' });
const ordersRoute = createRoute({ getParentRoute: () => rootRoute, path: '/orders' });
const orderDetailRoute = createRoute({ getParentRoute: () => rootRoute, path: '/orders/$id' });
const accountRoute = createRoute({ getParentRoute: () => rootRoute, path: '/account' });
const walletsRoute = createRoute({ getParentRoute: () => rootRoute, path: '/wallets' });
const loginRoute = createRoute({ getParentRoute: () => rootRoute, path: '/login' });

const routeTree = rootRoute.addChildren([
  indexRoute,
  nftsRoute,
  nftDetailRoute,
  cartRoute,
  checkoutRoute,
  ordersRoute,
  orderDetailRoute,
  accountRoute,
  walletsRoute,
  loginRoute,
]);

const router = createRouter({ routeTree });

export function App() {
  return <RouterProvider router={router} />;
}

export default App;