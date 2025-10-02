import { Subject } from '../patterns/Subject.js';
import { Observer } from '../patterns/Observer.js';
import { Message } from './Message.js';

export type RoomEvent =
  | { type: 'message'; payload: Message }
  | { type: 'join'; payload: { username: string } }
  | { type: 'leave'; payload: { username: string } };

export class Room implements Subject<RoomEvent> {
  private observers: Set<Observer<RoomEvent>> = new Set();
  private messages: Message[] = [];
  private connections: Map<string, string> = new Map(); // connId -> username

  constructor(public readonly id: string) {}

  // Encapsulation exposing safe methods
  addConnection(connId: string, username: string): void {
    this.connections.set(connId, username);
  }

  removeConnection(connId: string): void {
    this.connections.delete(connId);
  }

  getActiveUsernames(): string[] {
    return Array.from(new Set(Array.from(this.connections.values())));
  }

  getConnectionIds(): string[] {
    return Array.from(this.connections.keys());
  }

  addMessage(username: string, text: string, timestamp: number = Date.now()) {
    const msg = new Message(username, text, timestamp);
    this.messages.push(msg);
    this.notify({ type: 'message', payload: msg });
    return { username, text, timestamp, roomId: this.id };
  }

  getMessages(): Array<{ username: string; text: string; timestamp: number }> {
    return this.messages.map((m) => ({ username: m.username, text: m.text, timestamp: m.timestamp }));
  }

  attach(observer: Observer<RoomEvent>): void {
    this.observers.add(observer);
  }
  detach(observer: Observer<RoomEvent>): void {
    this.observers.delete(observer);
  }
  notify(event: RoomEvent): void {
    for (const obs of this.observers) obs.update(event);
  }
}
