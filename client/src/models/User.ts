export abstract class BaseEntity { constructor(public readonly id: string) {} }
export class User extends BaseEntity { constructor(id: string, public username: string) { super(id); } }
