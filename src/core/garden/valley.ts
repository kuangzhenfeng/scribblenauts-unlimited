import valley from './valley.json';
import type { Piece, World } from './world';

// 存档按这个顺序记录各处的生产轮次。建模脚本也读取书页边界和地标坐标。
export const limits = [valley.halfWidth, valley.halfDepth] as const;
export const harbor = valley.harbor;
export const districts = [
  { ...valley.orchard, kind: 'grow' },
  { ...valley.pasture, kind: 'feed' },
  { ...valley.windmill, kind: 'motor' },
  { ...valley.springs, kind: 'rain' },
  { ...valley.forge, kind: 'burn' },
  { ...valley.grove, kind: 'copy' },
] as const;
export const milestones = [3, 12, 36];
export const districtLevel = (rounds: number) => milestones.filter(n => rounds >= n).length;

export function regionAt(p: { x: number; z: number }) {
  return districts.findIndex(site => Math.hypot(p.x - site.x, p.z - site.z) <= site.radius);
}

export function districtOf(p: Piece) {
  const i = regionAt(p);
  return districts[i]?.kind === p.kind ? i : -1;
}

export function districtYield(w: World, site: number, resident = regionAt(w.pieces[0])) {
  return (2 + districtLevel(w.districts[site])) * (resident === site ? 2 : 1);
}

export function restoreDistricts(rounds: number[] = []) {
  return districts.map((_, i) => rounds[i] ?? 0);
}
