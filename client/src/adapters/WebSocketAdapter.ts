import WebSocket from 'ws';
import { TransportAdapter, ClientEvent, ServerEvent } from './TransportAdapter.js';
import { Logger } from '../utils/logger.js';

export class WebSocketAdapter implements TransportAdapter {
  private ws?: WebSocket;
  private messageHandler?: (event: ServerEvent) => void;
  private openHandler?: () => void;
  private closeHandler?: () => void;
  private errorHandler?: (err: Error) => void;

  constructor(private logger: Logger) {}

  async connect(url: string): Promise<void> {
    return new Promise((resolve, reject) => {
      this.ws = new WebSocket(url);
      this.ws.on('open', () => { this.openHandler?.(); resolve(); });
      this.ws.on('message', (data) => {
        try { this.messageHandler?.(JSON.parse(data.toString()) as ServerEvent); }
        catch (e) { this.logger.error('Invalid server message', e as Error); }
      });
      this.ws.on('close', () => this.closeHandler?.());
      this.ws.on('error', (err) => { this.errorHandler?.(err as Error); reject(err); });
    });
  }

  async disconnect(): Promise<void> {
    await new Promise<void>((resolve) => { this.ws?.close(); resolve(); });
  }

  send(event: ClientEvent): void {
    this.ws?.send(JSON.stringify(event));
  }

  onMessage(handler: (event: ServerEvent) => void): void { this.messageHandler = handler; }
  onOpen(handler: () => void): void { this.openHandler = handler; }
  onClose(handler: () => void): void { this.closeHandler = handler; }
  onError(handler: (err: Error) => void): void { this.errorHandler = handler; }
}
