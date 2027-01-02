import { distance, move, radius, spawn, split, type Piece, type World } from './world';
import { fullEnergy, produce, type Contact } from './production';

export type Placement = { x: number; z: number } & ({ type: string; words?: string[] } | { id: number });

// 接触优先。矮模型放在大模型的前方，并在俯视方向留出拾取空间。
export function beside(w: World, p: Piece, base: Piece, contact: Contact) {
  const spacing = Math.min(1.26, 1.84 * Math.sqrt(radius(p) * radius(base)));
  let best = -Infinity;
  let x = base.x;
  let z = base.z;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    move(p, base.x + spacing * Math.cos(angle), base.z + spacing * Math.sin(angle));
    let clearance = 1.5;
    for (const other of w.pieces) {
      if (other === p || other === base) continue;
      const dx = p.x - other.x, dz = p.z - other.z;
      const visibleGap = Math.hypot(dx * 0.96 - dz * 0.275, (dx * 0.275 + dz * 0.96) * 0.62);
      clearance = Math.min(clearance, distance(p, other), visibleGap * 1.2);
    }
    const foreground = Math.max(0, radius(base) - radius(p)) * Math.sin(angle);
    const score = clearance + Number(contact(base, p)) * 4 - 0.075 * Math.abs(p.x) - 0.1 * Math.abs(p.z)
      + 0.36 * Math.abs(Math.cos(angle)) + 2.3 * foreground;
    if (score > best) { best = score; x = p.x; z = p.z; }
  }
  move(p, x, z);
}

export function place(w: World, at: Placement, contact: Contact) {
  const source = 'id' in at ? w.pieces.find(p => p.id === at.id) : undefined;
  const piece = 'type' in at ? spawn(w, at.type, at.x, at.z, at.words) : source && split(w, source);
  if (!piece) return;
  move(piece, at.x, at.z);
  const overlap = w.pieces.find(other => other !== piece && other !== source && distance(piece, other) < 0.52);
  if (overlap) beside(w, piece, overlap, contact);
  return piece;
}

export function previewPlacement(w: World, at: Placement, contact: Contact) {
  const copy = structuredClone(w);
  const piece = place(copy, at, contact);
  if (!piece) return;
  const ghost = { ...piece };
  const immediate = produce(copy, contact, piece.id, 'type' in at && copy.energy >= fullEnergy(copy));
  const next = produce(copy, contact);
  const chain = next.chains.find(c => c.ids.includes(piece.id));
  const links = (chain ? next : immediate).links.filter(link => link.from === piece || link.to === piece);
  return { ghost, immediate, next, chain, links };
}
