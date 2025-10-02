import fs from 'fs';
import path from 'path';

export interface RoomPersistence {
  messages: Array<{ username: string; text: string; timestamp: number }>;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');

export class Storage {
  static ensureDir(): void {
    if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });
  }

  static roomFile(roomId: string): string {
    this.ensureDir();
    return path.join(DATA_DIR, `${roomId}.json`);
  }

  static saveRoom(roomId: string, data: RoomPersistence): Promise<void> {
    return new Promise((resolve, reject) => {
      const file = this.roomFile(roomId);
      fs.writeFile(file, JSON.stringify(data, null, 2), (err) => (err ? reject(err) : resolve()));
    });
  }

  static loadRoom(roomId: string): RoomPersistence | null {
    try {
      const file = this.roomFile(roomId);
      if (!fs.existsSync(file)) return null;
      const raw = fs.readFileSync(file, 'utf-8');
      return JSON.parse(raw) as RoomPersistence;
    } catch {
      return null;
    }
  }
}
