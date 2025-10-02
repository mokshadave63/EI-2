import { WebSocketServer, WebSocket } from 'ws';
import { TransportAdapter, ClientConnection, ClientEvent, ServerEvent } from './TransportAdapter.js';
import { Logger } from '../utils/logger.js';
import { ChatRoomManager } from '../core/ChatRoomManager.js';

interface WsAdapterOptions { port: number }

export class WebSocketAdapter implements TransportAdapter {
  private wss?: WebSocketServer;
  private connections: Map<string, WebSocket> = new Map();

  constructor(private options: WsAdapterOptions, private logger: Logger) {}

  async start(): Promise<void> {
    this.wss = new WebSocketServer({ port: this.options.port });

    this.wss.on('connection', (ws: WebSocket) => {
      const connId = this.generateId();
      this.connections.set(connId, ws);
      const conn: ClientConnection = { id: connId };
      this.connectionHandler?.(conn);

      ws.on('message', (data) => {
        try {
          const parsed = JSON.parse(data.toString()) as ClientEvent;
          this.messageHandlers.get(conn.id)?.(parsed);
        } catch (err) {
          this.logger.error('Invalid message received', err as Error);
        }
      });

      ws.on('close', () => {
        this.closeHandlers.get(conn.id)?.();
        this.connections.delete(conn.id);
      });

      ws.on('error', (err) => {
        this.errorHandlers.get(conn.id)?.(err as Error);
      });
    });
  }

  async stop(): Promise<void> {
    await new Promise<void>((resolve) => this.wss?.close(() => resolve()));
  }

  private connectionHandler?: (conn: ClientConnection) => void;
  private messageHandlers: Map<string, (event: ClientEvent) => void> = new Map();
  private closeHandlers: Map<string, () => void> = new Map();
  private errorHandlers: Map<string, (error: Error) => void> = new Map();

  onConnection(handler: (conn: ClientConnection) => void): void {
    this.connectionHandler = handler;
  }

  onMessage(conn: ClientConnection, handler: (event: ClientEvent) => void): void {
    this.messageHandlers.set(conn.id, handler);
  }

  onClose(conn: ClientConnection, handler: () => void): void {
    this.closeHandlers.set(conn.id, handler);
  }

  onError(conn: ClientConnection, handler: (error: Error) => void): void {
    this.errorHandlers.set(conn.id, handler);
  }

  sendTo(clientId: string, event: ServerEvent): void {
    const ws = this.connections.get(clientId);
    if (!ws || ws.readyState !== WebSocket.OPEN) return;
    ws.send(JSON.stringify(event));
  }

  broadcastToRoom(roomId: string, event: ServerEvent): void {
    const manager = ChatRoomManager.getInstance();
    const clientIds = manager.getConnectionIdsInRoom(roomId);
    for (const id of clientIds) this.sendTo(id, event);
  }

  private generateId(): string {
    return Math.random().toString(36).slice(2) + Date.now().toString(36);
  }
}
