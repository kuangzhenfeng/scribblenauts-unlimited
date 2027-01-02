import { migratePerks, startRun, type World } from '@/core/garden/world';
import { restoreDistricts } from '@/core/garden/valley';
import { newVillage } from '@/core/garden/requests';
import { generateSeed, hashString } from '@/util/rng';

const key = 'garden:1';
export class GardenStore {
  private readonly db = new Promise<IDBDatabase>((resolve, reject) => {
    const open = indexedDB.open('scribblenauts-unlimited', 1);
    open.onupgradeneeded = () => open.result.createObjectStore('save');
    open.onerror = () => reject(open.error);
    open.onsuccess = () => resolve(open.result);
  });

  async load(): Promise<World> {
    const db = await this.db;
    return new Promise((resolve, reject) => {
      const request = db.transaction('save').objectStore('save').get(key);
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const world: World = request.result ?? startRun(Date.now(), hashString(generateSeed()));
        world.goals ??= [];
        world.village ??= newVillage();
        for (const item of world.memory) {
          if ('sprite' in item && typeof item.sprite === 'string') {
            item.model = item.sprite;
            delete item.sprite;
          }
        }
        world.energy ??= 0;
        world.districts = restoreDistricts(world.districts);
        world.activeSites ??= [];
        world.streak ??= 0;
        world.festivals ??= 0;
        migratePerks(world);
        resolve(world);
      };
    });
  }

  async save(world: World): Promise<void> {
    const db = await this.db;
    return new Promise((resolve, reject) => {
      const transaction = db.transaction('save', 'readwrite');
      const store = transaction.objectStore('save');
      const old = store.get(key);
      old.onsuccess = () => {
        if ((old.result?.revision ?? 0) !== world.revision) {
          transaction.abort();
          return;
        }
        store.put({ ...world, revision: world.revision + 1 }, key);
      };
      transaction.oncomplete = () => { world.revision++; resolve(); };
      transaction.onabort = () => reject(transaction.error ?? new Error('conflict'));
    });
  }

  async close() { (await this.db).close(); }
}
