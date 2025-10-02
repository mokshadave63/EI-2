import { ServerBootstrap } from './server.js';
import { WebSocketAdapter } from './adapters/WebSocketAdapter.js';
import { Logger } from './utils/logger.js';

(async () => {
  const logger = new Logger('Server');
  const adapter = new WebSocketAdapter({ port: 8080 }, logger);
  const server = new ServerBootstrap(adapter, logger);

  try {
    await server.start();
    logger.info('Chat server started on ws://localhost:8080');
  } catch (err) {
    logger.error('Failed to start server', err as Error);
    process.exit(1);
  }
})();
