/**
 * Keeps released objects for reuse, so short-lived things (projectiles,
 * particles) do not leave garbage behind. Garbage collection pauses are what
 * makes a busy wave stutter on phones and older tablets.
 */
export class Pool<T> {
  private readonly free: T[] = [];

  constructor(
    private readonly create: () => T,
    /** Upper bound of kept objects; anything beyond is left to the garbage collector. */
    private readonly limit = 512,
  ) {}

  /** A released object if there is one, otherwise a new one. The caller sets every field. */
  acquire(): T {
    return this.free.pop() ?? this.create();
  }

  release(item: T): void {
    if (this.free.length < this.limit) this.free.push(item);
  }

  /** Objects waiting for reuse. */
  get size(): number {
    return this.free.length;
  }
}
