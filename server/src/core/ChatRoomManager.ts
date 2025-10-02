import { Room } from './Room.js';
import { User } from './User.js';
import { Logger } from '../utils/logger.js';
import { Storage } from '../utils/storage.js';

export class ChatRoomManager {
  private static instance?: ChatRoomManager;

  static getInstance(logger?: Logger): ChatRoomManager {
    if (!ChatRoomManager.instance) {
      ChatRoomManager.instance = new ChatRoomManager(logger ?? new Logger('ChatRoomManager'));
    }
    return ChatRoomManager.instance;
  }

  private rooms: Map<string, Room> = new Map();
  private connectionsToRoom: Map<string, string> = new Map(); // connId -> roomId
  private connectionsToUsername: Map<string, string> = new Map(); // connId -> username

  private constructor(private logger: Logger) {}

  registerConnection(connId: string, username: string): User {
    this.connectionsToUsername.set(connId, username);
    return new User(connId, username); // using connId as unique user id per session
  }

  joinRoom(roomId: string, user: User, connId: string): Room {
    const room = this.getOrCreateRoom(roomId);
    room.addConnection(connId, user.username);
    room.attach({
      update: (event) => {
        if (event.type === 'message') {
          this.logger.debug(`[${roomId}] ${event.payload.username}: ${event.payload.text}`);
        }
      },
    });
    this.connectionsToRoom.set(connId, roomId);
    return room;
  }

  leaveRoom(roomId: string, connId: string): void {
    const room = this.rooms.get(roomId);
    if (!room) return;
    const username = this.connectionsToUsername.get(connId) || 'Unknown';
    room.removeConnection(connId);
    room.notify({ type: 'leave', payload: { username } });
    this.connectionsToRoom.delete(connId);
  }

  disconnect(connId: string): { roomId: string; username: string } | null {
    const roomId = this.connectionsToRoom.get(connId);
    const username = this.connectionsToUsername.get(connId) || 'Unknown';
    if (roomId) {
      this.leaveRoom(roomId, connId);
    }
    this.connectionsToUsername.delete(connId);
    return roomId ? { roomId, username } : null;
  }

  getRoom(roomId: string): Room | undefined {
    return this.rooms.get(roomId);
  }

  getOrCreateRoom(roomId: string): Room {
    let room = this.rooms.get(roomId);
    if (!room) {
      room = new Room(roomId);
      const persisted = Storage.loadRoom(roomId);
      if (persisted?.messages) {
        for (const m of persisted.messages) {
          (room as any).messages?.push?.({ username: m.username, text: m.text, timestamp: m.timestamp });
        }
      }
      this.rooms.set(roomId, room);
      this.logger.info(`Created room ${roomId}`);
    }
    return room;
  }

  getConnectionIdsInRoom(roomId: string): string[] {
    const room = this.rooms.get(roomId);
    return room ? room.getConnectionIds() : [];
  }

  findConnectionIdByUsername(roomId: string, username: string): string | undefined {
    const room = this.rooms.get(roomId);
    if (!room) return undefined;
    for (const id of room.getConnectionIds()) {
      if ((this.connectionsToUsername.get(id) || '').toLowerCase() === username.toLowerCase()) return id;
    }
    return undefined;
  }

  async persistRoom(roomId: string): Promise<void> {
    const room = this.rooms.get(roomId);
    if (!room) return;
    const messages = room.getMessages();
    await Storage.saveRoom(roomId, { messages });
  }
}
