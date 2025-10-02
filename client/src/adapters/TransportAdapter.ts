export type ServerEvent =
  | { type: 'system'; payload: { message: string } }
  | { type: 'message'; payload: { username: string; text: string; timestamp: number; roomId?: string } }
  | { type: 'users'; payload: { users: string[] } }
  | { type: 'pm'; payload: { fromUsername: string; toUsername: string; text: string; timestamp: number } }
  | { type: 'history'; payload: { messages: Array<{ username: string; text: string; timestamp: number }> } }
  | { type: 'error'; payload: { message: string } };

export type ClientEvent =
  | { type: 'join'; payload: { username: string; roomId: string } }
  | { type: 'message'; payload: { username: string; text: string; timestamp: number; roomId: string } }
  | { type: 'users'; payload: { roomId: string } }
  | { type: 'pm'; payload: { toUsername: string; fromUsername: string; text: string; roomId: string } }
  | { type: 'history'; payload: { roomId: string } }
  | { type: 'leave'; payload: { roomId: string; username: string } }
  | { type: 'switch'; payload: { fromRoomId: string; toRoomId: string; username: string } };

export interface TransportAdapter {
  connect(url: string): Promise<void>;
  disconnect(): Promise<void>;
  send(event: ClientEvent): void;
  onMessage(handler: (event: ServerEvent) => void): void;
  onOpen(handler: () => void): void;
  onClose(handler: () => void): void;
  onError(handler: (err: Error) => void): void;
}
