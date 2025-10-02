import { ConsoleUI } from '../ui/ConsoleUI.js';

export async function askCredentials(ui: ConsoleUI): Promise<{ username: string; roomId: string }> {
  const username = (await ui.prompt('Enter username: ')).trim() || 'Guest';
  const roomId = (await ui.prompt('Enter room ID: ')).trim() || 'Lobby';
  return { username, roomId };
}

export function helpText(): string {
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
