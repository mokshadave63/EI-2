import { Observer } from './Observer.js';

export interface Subject<T> {
  attach(observer: Observer<T>): void;
  detach(observer: Observer<T>): void;
  notify(event: T): void;
}
