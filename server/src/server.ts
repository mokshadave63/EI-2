import { TransportAdapter, ServerEvent, ClientEvent, ClientConnection } from './adapters/TransportAdapter.js';
import { ChatRoomManager } from './core/ChatRoomManager.js';
import { Logger } from './utils/logger.js';


export class ServerBootstrap {
  constructor(private adapter: TransportAdapter, private logger: Logger) {}

  async start(): Promise<void> {
    const manager = ChatRoomManager.getInstance(this.logger);

    this.adapter.onConnection(async (conn: ClientConnection) => {
      this.logger.info(`New connection: ${conn.id}`);

      this.adapter.onMessage(conn, async (event: ClientEvent) => {
        try {
          switch (event.type) {
            case 'join': {
              const { username, roomId } = event.payload;
              const user = manager.registerConnection(conn.id, username);
              const room = manager.joinRoom(roomId, user, conn.id);
              const users = room.getActiveUsernames();
              this.adapter.sendTo(conn.id, { type: 'system', payload: { message: `Joined room ${roomId}` } });
              this.adapter.sendTo(conn.id, { type: 'users', payload: { users } });
              this.adapter.broadcastToRoom(roomId, { type: 'system', payload: { message: `${username} joined.` } });
              const history = room.getMessages();
              if (history.length) {
                this.adapter.sendTo(conn.id, { type: 'history', payload: { messages: history } });
              }
              break;
            }
            case 'message': {
              const { roomId, username, text, timestamp } = event.payload;
              const room = manager.getRoom(roomId);
              if (!room) {
                this.adapter.sendTo(conn.id, { type: 'error', payload: { message: `Room ${roomId} not found.` } });
                return;
              }
              const msg = room.addMessage(username, text, timestamp);
              manager.persistRoom(roomId).catch((e) => this.logger.error('Persist error', e as Error));
              this.adapter.broadcastToRoom(roomId, { type: 'message', payload: msg });
              break;
            }
            case 'users': {
              const { roomId } = event.payload;
              const room = manager.getRoom(roomId);
              const users = room ? room.getActiveUsernames() : [];
              this.adapter.sendTo(conn.id, { type: 'users', payload: { users } });
              break;
            }
            case 'pm': {
              const { toUsername, fromUsername, text, roomId } = event.payload;
              const toConnId = manager.findConnectionIdByUsername(roomId, toUsername);
              if (!toConnId) {
                this.adapter.sendTo(conn.id, { type: 'error', payload: { message: `User ${toUsername} not found in room.` } });
                return;
              }
              const payload = { fromUsername, toUsername, text, timestamp: Date.now() };
              this.adapter.sendTo(toConnId, { type: 'pm', payload });
              this.adapter.sendTo(conn.id, { type: 'pm', payload }); 
              break;
            }
            case 'history': {
              const { roomId } = event.payload;
              const room = manager.getRoom(roomId);
              const messages = room ? room.getMessages() : [];
              this.adapter.sendTo(conn.id, { type: 'history', payload: { messages } });
              break;
            }
            case 'leave': {
              const { roomId, username } = event.payload;
              manager.leaveRoom(roomId, conn.id);
              this.adapter.broadcastToRoom(roomId, { type: 'system', payload: { message: `${username} left.` } });
              break;
            }
            case 'switch': {
              const { fromRoomId, toRoomId, username } = event.payload;
              manager.leaveRoom(fromRoomId, conn.id);
              const user = manager.registerConnection(conn.id, username);
              const room = manager.joinRoom(toRoomId, user, conn.id);
              this.adapter.broadcastToRoom(fromRoomId, { type: 'system', payload: { message: `${username} left.` } });
              this.adapter.broadcastToRoom(toRoomId, { type: 'system', payload: { message: `${username} joined.` } });
              this.adapter.sendTo(conn.id, { type: 'users', payload: { users: room.getActiveUsernames() } });
              const history = room.getMessages();
              if (history.length) this.adapter.sendTo(conn.id, { type: 'history', payload: { messages: history } });
              break;
            }
            default:
              this.adapter.sendTo(conn.id, { type: 'error', payload: { message: 'Unknown event type' } });
          }
        } catch (err) {
          this.logger.error('Handler error', err as Error);
          this.adapter.sendTo(conn.id, { type: 'error', payload: { message: 'Internal server error' } });
        }
      });

      this.adapter.onClose(conn, () => {
        const { roomId, username } = ChatRoomManager.getInstance(this.logger).disconnect(conn.id) || {} as any;
        if (roomId && username) {
          this.adapter.broadcastToRoom(roomId, { type: 'system', payload: { message: `${username} disconnected.` } });
        }
        this.logger.info(`Connection closed: ${conn.id}`);
      });

      this.adapter.onError(conn, (error) => {
        this.logger.error(`Connection error ${conn.id}`, error);
      });
    });

    await this.adapter.start();
  }
}
