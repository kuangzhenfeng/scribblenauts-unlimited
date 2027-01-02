import { GardenStore } from '@/core/data/save/GardenStore';
import { advance } from '@/core/garden/production';
import { rebirth, type World } from '@/core/garden/world';

// 一个经营场景持有一份世界。离线结算和转生都必须等上一次写入更新版本号。
export class GardenSession {
  world!: World;
  private readonly store = new GardenStore();
  private writing?: Promise<boolean>;
  private dirty = false;
  private lastSaved = 0;
  private conflict = false;
  private closed = false;
  private cancelOffline?: () => void;

  constructor(private onSaveError: (conflict: boolean) => void) {}

  get blocked() { return this.conflict || this.closed; }

  async load() {
    this.world = await this.store.load();
  }

  async resume(progress: (percent: number) => void) {
    await this.writing;
    if (this.blocked) return false;
    const world = this.world;
    const now = Date.now();
    const elapsed = now - world.stamp;
    if (elapsed < 15000) {
      advance(world, now);
      return true;
    }
    progress(0);
    const worker = new Worker(new URL('../../core/garden/offline.worker.ts', import.meta.url), { type: 'module' });
    try {
      const result = await new Promise<World | undefined>((resolve, reject) => {
        this.cancelOffline = () => resolve(undefined);
        worker.onmessage = ({ data }: MessageEvent<number | World>) => {
          if (typeof data === 'number') progress(Math.round((data - world.stamp) * 100 / elapsed));
          else resolve(data);
        };
        worker.onerror = () => reject(new Error('Offline computation failed'));
        worker.postMessage({ world, time: now });
      });
      if (!result) return false;
      this.world = result;
      return true;
    } finally {
      worker.terminate();
      this.cancelOffline = undefined;
    }
  }

  autosave(now: number) {
    if (now - this.lastSaved > 10000 && !this.writing) void this.save();
  }

  save() {
    if (this.blocked) return Promise.resolve(false);
    this.dirty = true;
    return this.writing ??= this.flush();
  }

  // 写入期间的多次变更只追加一次最新快照。冲突后停止覆盖其他窗口的存档。
  private async flush() {
    try {
      while (this.dirty && !this.blocked) {
        this.dirty = false;
        if (!await this.persist(this.world)) return false;
      }
      return !this.blocked;
    } finally {
      this.writing = undefined;
    }
  }

  private async persist(world: World) {
    try {
      await this.store.save(world);
      return true;
    } catch (error) {
      this.conflict = error instanceof Error && error.message === 'conflict';
      if (!this.closed) this.onSaveError(this.conflict);
      return false;
    } finally {
      this.lastSaved = Date.now();
    }
  }

  async restart() {
    await this.writing;
    if (this.blocked) return false;
    const next = rebirth(this.world);
    if (!await this.persist(next)) return false;
    this.world = next;
    return true;
  }

  async dispose() {
    this.cancelOffline?.();
    this.closed = true;
    await this.writing;
    await this.store.close();
  }
}
