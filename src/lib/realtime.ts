import { io, type Socket } from 'socket.io-client';
import type { NftUpdatedPayload, OrderUpdatedPayload, RealtimeEnvelope } from '../features/marketplace/marketplace';
import { queryClient } from './api';

export type RealtimeConnectionStatus = 'connected' | 'reconnecting' | 'disconnected';

type NftEventListener = (envelope: RealtimeEnvelope<NftUpdatedPayload>) => void;
type OrderEventListener = (envelope: RealtimeEnvelope<OrderUpdatedPayload>) => void;

export interface SimulateNftChangeOptions {
  nftId: string;
  priceDeltaEth?: string;
  stockDelta?: number;
}

const CONFIGURED_REALTIME_URL = import.meta.env.VITE_REALTIME_URL?.trim() || '';
const REALTIME_SOCKET_URL =
  CONFIGURED_REALTIME_URL || (import.meta.env.DEV ? 'wss://realtime.junglegaming.local' : '');

class RealtimeManager {
  private socket: Socket | null = null;
  private fallbackWs: WebSocket | null = null;
  private status: RealtimeConnectionStatus = 'disconnected';
  private statusListeners = new Set<(status: RealtimeConnectionStatus) => void>();
  private nftListeners = new Set<NftEventListener>();
  private orderListeners = new Set<OrderEventListener>();
  private seenEventIds = new Set<string>();
  private latestVersionByResource = new Map<string, number>();
  private activeSessionScope: string | null = null;
  private reconnectTimer: number | null = null;
  private shouldStayConnected = false;

  public connect(sessionScope: string | null = null): void {
    if (this.activeSessionScope !== sessionScope) {
      this.resetSessionState(sessionScope);
    }

    if (!REALTIME_SOCKET_URL) {
      this.cleanupTransports();
      this.setStatus('disconnected');
      return;
    }

    this.shouldStayConnected = true;

    if (this.socket?.connected || this.fallbackWs?.readyState === WebSocket.OPEN) {
      this.setStatus('connected');
      return;
    }

    this.cleanupTransports();
    this.setStatus('reconnecting');

    try {
      const socket = io(REALTIME_SOCKET_URL, {
        transports: ['websocket', 'polling'],
        reconnection: true,
        reconnectionAttempts: 3,
        reconnectionDelay: 600,
        auth: sessionScope ? { sessionScope } : undefined,
      });

      socket.on('connect', () => {
        this.setStatus('connected');
        this.reconcileActiveResources();
      });

      socket.on('reconnect_attempt', () => {
        this.setStatus('reconnecting');
      });

      socket.on('disconnect', () => {
        if (!this.shouldStayConnected) {
          this.setStatus('disconnected');
          return;
        }
        this.setStatus('reconnecting');
        this.openMswWebSocketFallback();
      });

      socket.on('connect_error', () => {
        this.openMswWebSocketFallback();
      });

      socket.on('nft.updated', (envelope: RealtimeEnvelope<NftUpdatedPayload>) => {
        this.handleNftEnvelope(envelope);
      });

      socket.on('order.updated', (envelope: RealtimeEnvelope<OrderUpdatedPayload>) => {
        this.handleOrderEnvelope(envelope);
      });

      this.socket = socket;
    } catch {
      this.openMswWebSocketFallback();
    }

    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    this.reconnectTimer = window.setTimeout(() => {
      if (this.status !== 'connected' && this.shouldStayConnected) {
        this.openMswWebSocketFallback();
      }
    }, 350);
  }

  private openMswWebSocketFallback(): void {
    if (!this.shouldStayConnected || !REALTIME_SOCKET_URL) return;
    if (
      this.fallbackWs &&
      (this.fallbackWs.readyState === WebSocket.OPEN ||
        this.fallbackWs.readyState === WebSocket.CONNECTING)
    ) {
      return;
    }

    try {
      const wsClient = new WebSocket(REALTIME_SOCKET_URL);

      wsClient.addEventListener('open', () => {
        this.setStatus('connected');
        this.reconcileActiveResources();
      });

      wsClient.addEventListener('close', () => {
        if (!this.shouldStayConnected) {
          this.setStatus('disconnected');
          return;
        }
        this.setStatus('reconnecting');
        if (this.reconnectTimer !== null) {
          window.clearTimeout(this.reconnectTimer);
        }
        this.reconnectTimer = window.setTimeout(() => {
          if (this.shouldStayConnected && REALTIME_SOCKET_URL) {
            this.openMswWebSocketFallback();
          }
        }, 1200);
      });

      wsClient.addEventListener('error', () => {
        if (this.shouldStayConnected) {
          this.setStatus('reconnecting');
        }
      });

      wsClient.addEventListener('message', (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as {
            event?: string;
            data?: unknown;
          };

          if (parsed.event === 'nft.updated' && parsed.data) {
            this.handleNftEnvelope(parsed.data as RealtimeEnvelope<NftUpdatedPayload>);
          } else if (parsed.event === 'order.updated' && parsed.data) {
            this.handleOrderEnvelope(parsed.data as RealtimeEnvelope<OrderUpdatedPayload>);
          }
        } catch {
          // ignora mensagens inválidas
        }
      });

      this.fallbackWs = wsClient;
    } catch {
      this.setStatus('disconnected');
    }
  }

  public disconnect(clearSessionData = false): void {
    this.shouldStayConnected = false;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    this.cleanupTransports();
    this.setStatus('disconnected');

    if (clearSessionData) {
      this.resetSessionState(null);
    }
  }

  private cleanupTransports(): void {
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    if (this.fallbackWs) {
      this.fallbackWs.close();
      this.fallbackWs = null;
    }
  }

  private resetSessionState(nextScope: string | null): void {
    this.activeSessionScope = nextScope;
    this.seenEventIds.clear();
    this.latestVersionByResource.clear();
  }

  private shouldApplyEnvelope<T>(
    envelope: RealtimeEnvelope<T> | undefined | null,
  ): envelope is RealtimeEnvelope<T> {
    if (!envelope || !envelope.eventId || !envelope.resourceId) return false;

    if (this.seenEventIds.has(envelope.eventId)) {
      return false;
    }

    const prevVersion = this.latestVersionByResource.get(envelope.resourceId) ?? 0;
    if (typeof envelope.version === 'number' && envelope.version <= prevVersion) {
      return false;
    }

    this.seenEventIds.add(envelope.eventId);
    if (this.seenEventIds.size > 500) {
      const firstKey = this.seenEventIds.values().next().value;
      if (firstKey) this.seenEventIds.delete(firstKey);
    }

    if (typeof envelope.version === 'number') {
      this.latestVersionByResource.set(envelope.resourceId, envelope.version);
    }

    return true;
  }

  private handleNftEnvelope(envelope: RealtimeEnvelope<NftUpdatedPayload>): void {
    if (!this.shouldApplyEnvelope(envelope)) return;

    queryClient.invalidateQueries({ queryKey: ['nfts'] });
    queryClient.invalidateQueries({ queryKey: ['nft', envelope.payload.nftId] });
    queryClient.invalidateQueries({ queryKey: ['cart'] });

    for (const listener of this.nftListeners) {
      listener(envelope);
    }
  }

  private handleOrderEnvelope(envelope: RealtimeEnvelope<OrderUpdatedPayload>): void {
    if (!this.shouldApplyEnvelope(envelope)) return;

    queryClient.invalidateQueries({ queryKey: ['orders'] });
    queryClient.invalidateQueries({ queryKey: ['order', envelope.payload.orderId] });

    for (const listener of this.orderListeners) {
      listener(envelope);
    }
  }

  public reconcileActiveResources(): void {
    queryClient.invalidateQueries({ queryKey: ['nfts'] });
    queryClient.invalidateQueries({ queryKey: ['nft'] });
    queryClient.invalidateQueries({ queryKey: ['cart'] });
    if (this.activeSessionScope) {
      queryClient.invalidateQueries({ queryKey: ['orders'] });
      queryClient.invalidateQueries({ queryKey: ['order'] });
    }
  }

  public emitSimulatedNftChange(options: SimulateNftChangeOptions): void {
    if (!REALTIME_SOCKET_URL) {
      this.reconcileActiveResources();
      return;
    }

    const payload = JSON.stringify({
      type: 'SIMULATE_NFT_CHANGE',
      nftId: options.nftId,
      priceDeltaEth: options.priceDeltaEth ?? '0.0500',
      stockDelta: typeof options.stockDelta === 'number' ? options.stockDelta : -1,
    });

    if (this.fallbackWs?.readyState === WebSocket.OPEN) {
      this.fallbackWs.send(payload);
      return;
    }

    if (this.socket?.connected) {
      this.socket.emit('SIMULATE_NFT_CHANGE', JSON.parse(payload));
      return;
    }

    this.connect(this.activeSessionScope);
    window.setTimeout(() => {
      if (this.fallbackWs?.readyState === WebSocket.OPEN) {
        this.fallbackWs.send(payload);
      } else if (this.socket?.connected) {
        this.socket.emit('SIMULATE_NFT_CHANGE', JSON.parse(payload));
      }
    }, 180);
  }

  public simulateNftChange(options: SimulateNftChangeOptions): void {
    this.emitSimulatedNftChange(options);
  }

  public getStatus(): RealtimeConnectionStatus {
    return this.status;
  }

  public subscribeStatus(listener: (status: RealtimeConnectionStatus) => void): () => void {
    this.statusListeners.add(listener);
    listener(this.status);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  public subscribeNftUpdated(listener: NftEventListener): () => void {
    this.nftListeners.add(listener);
    return () => {
      this.nftListeners.delete(listener);
    };
  }

  public subscribeOrderUpdated(listener: OrderEventListener): () => void {
    this.orderListeners.add(listener);
    return () => {
      this.orderListeners.delete(listener);
    };
  }

  private setStatus(next: RealtimeConnectionStatus): void {
    if (this.status === next) return;
    this.status = next;
    for (const listener of this.statusListeners) {
      listener(next);
    }
  }
}

export const realtimeManager = new RealtimeManager();