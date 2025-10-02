import readline from 'readline';

export class ConsoleUI {
  private rl = readline.createInterface({ input: process.stdin, output: process.stdout });

  prompt(question: string): Promise<string> {
    return new Promise((resolve) => this.rl.question(question, resolve));
  }

  onLine(handler: (line: string) => void): void {
    this.rl.on('line', handler);
  }

  println(text: string): void { console.log(text); }

  close(): void { this.rl.close(); }
}
