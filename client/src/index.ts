import { ClientApp } from './client.js';
import { ConsoleUI } from './ui/ConsoleUI.js';
import { askCredentials, helpText } from './utils/prompts.js';

(async () => {
  const ui = new ConsoleUI();
  ui.println('Type /help for commands.');

  const { username, roomId } = await askCredentials(ui);
  const client = new ClientApp({ url: 'ws://localhost:8080' });
  await client.start();
  client.setIdentity(username, roomId);
  client.join();

  ui.println(helpText());
})();
