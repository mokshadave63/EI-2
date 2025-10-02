import { TransportAdapter, ClientEvent, ServerEvent } from './adapters/TransportAdapter.js';
import { WebSocketAdapter } from './adapters/WebSocketAdapter.js';
import { ConsoleUI } from './ui/ConsoleUI.js';
import { Logger } from './utils/logger.js';

interface ClientOptions { url: string }

export class ClientApp {
  private adapter: TransportAdapter;
  private ui = new ConsoleUI();
  private logger = new Logger('Client');

  private username = 'Guest';
  private roomId = 'Lobby';

  constructor(private options: ClientOptions, adapter?: TransportAdapter) {
    // Polymorphism: any adapter implementing TransportAdapter can be injected
    this.adapter = adapter ?? new WebSocketAdapter(this.logger);
  }

  async start(): Promise<void> {
    await this.adapter.connect(this.options.url);
    this.adapter.onMessage((event) => this.handleServerEvent(event));
    this.adapter.onOpen(() => this.ui.println('Connected to server.'));
    this.adapter.onClose(() => this.ui.println('Disconnected from server.'));
    this.adapter.onError((e) => this.ui.println(`Error: ${e.message}`));

    // CLI loop
    this.ui.onLine((line) => this.handleInput(line));
  }

  setIdentity(username: string, roomId: string) {
    this.username = username; this.roomId = roomId;
  }

  join(): void {
    const evt: ClientEvent = { type: 'join', payload: { username: this.username, roomId: this.roomId } };
    this.adapter.send(evt);
  }

  private handleInput(line: string) {
    const text = line.trim();
    if (!text) return;
    if (text.startsWith('/')) return this.handleCommand(text);
    const evt: ClientEvent = { type: 'message', payload: { username: this.username, text, timestamp: Date.now(), roomId: this.roomId } };
    this.adapter.send(evt);
  }

  private handleCommand(cmd: string) {
    const [name, ...rest] = cmd.split(' ');
    switch (name) {
      case '/users':
        this.adapter.send({ type: 'users', payload: { roomId: this.roomId } });
        break;
      case '/pm': {
        const toUsername = rest.shift();
        const message = rest.join(' ');
        if (!toUsername || !message) return this.ui.println('Usage: /pm <user> <message>');
        this.adapter.send({ type: 'pm', payload: { toUsername, fromUsername: this.username, text: message, roomId: this.roomId } });
        break;
      }
      case '/history':
        this.adapter.send({ type: 'history', payload: { roomId: this.roomId } });
        break;
      case '/leave':
        this.adapter.send({ type: 'leave', payload: { roomId: this.roomId, username: this.username } });
        break;
      case '/switch': {
        const newRoomId = rest[0];
        if (!newRoomId) return this.ui.println('Usage: /switch <roomId>');
        this.adapter.send({ type: 'switch', payload: { fromRoomId: this.roomId, toRoomId: newRoomId, username: this.username } });
        this.roomId = newRoomId;
        break;
      }
      case '/help':
        this.ui.println(this.help());
        break;
      default:
        this.ui.println('Unknown command. Type /help');
    }
  }

  private handleServerEvent(event: ServerEvent) {
    switch (event.type) {
      case 'system':
        this.ui.println(`(system) ${event.payload.message}`);
        break;
      case 'message': {
        const { username, text } = event.payload;
        this.ui.println(`[${username}]: ${text}`);
        break;
      }
      case 'users':
        this.ui.println(`Active Users: ${event.payload.users.join(', ')}`);
        break;
      case 'pm': {
        const { fromUsername, toUsername, text } = event.payload;
        this.ui.println(`(pm ${fromUsername} -> ${toUsername}) ${text}`);
        break;
      }
      case 'history': {
        if (!event.payload.messages.length) { this.ui.println('(no history)'); break; }
        this.ui.println('--- History ---');
        for (const m of event.payload.messages) this.ui.println(`[${m.username}]: ${m.text}`);
        this.ui.println('---------------');
        break;
      }
      case 'error':
        this.ui.println(`(error) ${event.payload.message}`);
        break;
    }
  }

  private help(): string {
    return [
      'Commands:',
      '/users                 -> list active users',
      '/pm <user> <message>   -> private message',
      '/history               -> show message history',
      '/leave                 -> leave current room',
      '/switch <roomId>       -> switch room',
      '/help                  -> show this help',
    ].join('\n');
  }
}
