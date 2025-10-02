export class Logger {
  constructor(private context: string) {}

  private fmt(level: string, message: string) {
    const ts = new Date().toISOString();
    return `[${ts}] [${this.context}] [${level}] ${message}`;
  }

  info(message: string, ...meta: unknown[]) {
    console.log(this.fmt('INFO', message), ...meta);
  }
  error(message: string, err?: Error) {
    console.error(this.fmt('ERROR', message), err ? `\n${err.stack || err.message}` : '');
  }
  debug(message: string) {
    console.debug(this.fmt('DEBUG', message));
  }
}
