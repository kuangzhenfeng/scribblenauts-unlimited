import { infer } from '@/core/ai/garden';
import { produce, type Burst, type Contact } from '@/core/garden/production';
import type { Piece, World } from '@/core/garden/world';

export class GardenAi {
  private controller = new AbortController();
  private attempted = new Set<string>();

  constructor(
    private contact: Contact,
    private onChange: (burst?: Burst) => void,
    private onDefinition: (piece: Piece, trait?: string) => void,
    private onFailure: () => void,
  ) {}

  reset() {
    this.controller.abort();
    this.controller = new AbortController();
    this.attempted.clear();
  }

  discover(world: World, piece: Piece) {
    if (!world.ai) return;
    const other = world.pieces.find(item => item !== piece && item.id !== 1 && this.contact(piece, item)
      && !world.rules.some(rule => rule.from === piece.type && rule.to === item.type));
    if (other) void this.request(world, piece, other);
  }

  async request(world: World, piece: Piece, other?: Piece) {
    const { signal } = this.controller;
    const key = JSON.stringify([piece.type, other?.type]);
    if (!world.ai || this.attempted.has(key)) return;
    this.attempted.add(key);
    let result;
    try {
      result = await infer(world, piece.type, other?.type, signal);
    } catch {
      if (!signal.aborted) this.onFailure();
      return;
    }
    if (!result || signal.aborted || !world.ai) return;
    // 推演期间可能已回收物体或移开接触点，下一次相遇时允许重新推演。
    if (!world.pieces.includes(piece) || other && (!world.pieces.includes(other) || !this.contact(piece, other))) {
      this.attempted.delete(key);
      return;
    }
    const { definition, interaction, title, bonus } = result;
    let burst: Burst | undefined;
    if (!other) {
      const index = world.memory.findIndex(d => d.name === piece.type);
      if (index < 0) return;
      world.memory[index] = definition;
      for (const item of world.pieces) if (item.type === piece.type) item.kind = definition.kind;
      this.onDefinition(piece, definition.trait);
    } else if (interaction) {
      world.rules.push({ from: piece.type, to: other.type, path: interaction, name: title });
      burst = produce(world, this.contact, piece.id);
    }
    if (title) world.generated = { key: 'pulse', label: title, bonus };
    this.onChange(burst);
  }
}
