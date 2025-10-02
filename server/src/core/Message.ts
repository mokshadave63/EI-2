export class Message {
  constructor(
    public readonly username: string,
    public readonly text: string,
    public readonly timestamp: number
  ) {}
}
