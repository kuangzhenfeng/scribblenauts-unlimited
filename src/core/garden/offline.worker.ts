import { advance } from './production';
import type { World } from './world';

self.onmessage = ({ data }: MessageEvent<{ world: World; time: number }>) => {
  const { world, time } = data;
  while (world.stamp < time) {
    advance(world, Math.min(time, world.stamp + 3600000));
    self.postMessage(world.stamp === time ? world : world.stamp);
  }
};
