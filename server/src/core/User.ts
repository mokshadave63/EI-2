export abstract class BaseEntity {
  constructor(public readonly id: string) {}
}

export class User extends BaseEntity {
  constructor(id: string, private _username: string) {
    super(id);
  }
  get username(): string {
    return this._username;
  }
  set username(name: string) {
    this._username = name;
  }
}
