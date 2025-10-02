export class Logger {
  constructor(private context: string) {}
  private fmt(level: string, message: string) { const ts = new Date().toISOString(); return `[${ts}] [${this.context}] [${level}] ${message}`; }
  info(message: string) { console.log(this.fmt('INFO', message)); }
  error(message: string, err?: Error) { console.error(this.fmt('ERROR', message), err ? `\n${err.stack || err.message}` : ''); }
}
