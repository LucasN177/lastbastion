import type { EnemyTypeId, WaveDefinition } from './types';

interface ScheduledSpawn {
  time: number;
  enemy: EnemyTypeId;
}

/** Turns a wave definition into enemy spawns over time. */
export class WaveSpawner {
  private readonly schedule: ScheduledSpawn[];
  private elapsed = 0;
  private next = 0;

  constructor(wave: WaveDefinition) {
    this.schedule = wave.groups
      .flatMap((g) =>
        Array.from({ length: g.count }, (_, i) => ({ time: (g.delay ?? 0) + i * g.interval, enemy: g.enemy })),
      )
      .sort((a, b) => a.time - b.time);
  }

  get total(): number {
    return this.schedule.length;
  }

  get done(): boolean {
    return this.next >= this.schedule.length;
  }

  /** Advances time by `dt` seconds and returns the enemies to spawn now. */
  update(dt: number): EnemyTypeId[] {
    this.elapsed += dt;
    const spawned: EnemyTypeId[] = [];
    while (this.next < this.schedule.length && this.schedule[this.next]!.time <= this.elapsed) {
      spawned.push(this.schedule[this.next]!.enemy);
      this.next++;
    }
    return spawned;
  }
}
