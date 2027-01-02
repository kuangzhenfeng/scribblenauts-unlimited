import type { Placement } from '@/core/garden/placement';
import { limits } from '@/core/garden/valley';
import type { Book } from './Book';

type Point = { x: number; z: number };
type Actions = {
  active(): boolean;
  following(): boolean;
  select(id?: number): void;
  anchor(point: Point): void;
  navigate(point: Point): void;
  exitMap(): void;
  zoom(scale: number): void;
  preview(at?: Placement): void;
  place(at: Placement): void;
  lift(): void;
};

type Drag = { pointer: number; x: number; y: number; moved: boolean; id?: number; type?: string };

// 快捷栏和书页共享一次拖动。指针捕获后用实际落点判断是否仍在场景内。
export function bindGardenInput(
  root: HTMLElement, book: Book, quick: HTMLElement, input: HTMLInputElement, panel: HTMLElement,
  signal: AbortSignal, actions: Actions,
) {
  const { canvas } = book;
  const keys = new Set<string>();
  let drag: Drag | undefined;
  let suppressClick = false;
  const enabled = () => actions.active() && panel.hidden;
  const begin = (event: PointerEvent, target: Element): Drag => {
    target.setPointerCapture(event.pointerId);
    return { pointer: event.pointerId, x: event.clientX, y: event.clientY, moved: false };
  };
  const cancel = () => {
    if (drag?.type && drag.moved) suppressClick = true;
    if (drag?.moved && (drag.type || drag.id)) actions.preview();
    drag = undefined;
  };
  const clear = () => { cancel(); keys.clear(); };
  quick.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !enabled()) return;
    const item = (event.target as Element).closest('button');
    if (!item) return;
    suppressClick = false;
    drag = begin(event, item);
    drag.type = item.dataset.type;
  }, { signal });
  quick.addEventListener('click', event => {
    if (suppressClick && event.detail) event.stopPropagation();
    suppressClick = false;
  }, { capture: true, signal });
  canvas.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !enabled()) return;
    input.blur();
    if (book.overview) {
      const point = book.dropPoint(event.clientX, event.clientY);
      if (point) actions.navigate(point);
      return;
    }
    drag = begin(event, canvas);
    drag.id = book.hit(event.clientX, event.clientY);
    actions.select(drag.id);
  }, { signal });
  function placement(event: PointerEvent): Placement | undefined {
    if (!drag || !drag.type && (!drag.id || actions.following())) return;
    const hit = document.elementFromPoint(event.clientX, event.clientY);
    if (hit !== canvas && !hit?.closest('.g-site')) return;
    const point = book.dropPoint(event.clientX, event.clientY, drag.id);
    if (!point) return;
    const { x, z } = point;
    return drag.type ? { type: drag.type, x, z } : { id: drag.id!, x, z };
  }
  root.addEventListener('pointermove', event => {
    if (drag?.pointer !== event.pointerId || !enabled()) return;
    if (!drag.moved && Math.hypot(drag.x - event.clientX, drag.y - event.clientY) < 5) return;
    if (drag.type || drag.id) {
      actions.preview(placement(event));
    } else if (!actions.following()) {
      const point = book.point(event.clientX, event.clientY);
      const previous = book.point(drag.x, drag.y);
      const center = book.center.add(previous.sub(point));
      center.x = Math.max(-limits[0], Math.min(limits[0], center.x));
      center.z = Math.max(-limits[1], Math.min(limits[1], center.z));
    }
    drag.x = event.clientX;
    drag.y = event.clientY;
    drag.moved = true;
  }, { signal });
  root.addEventListener('pointerup', event => {
    if (drag?.pointer !== event.pointerId) return;
    if (!enabled()) return cancel();
    if (!drag.type && !drag.id && !drag.moved && !actions.following()) {
      const point = book.dropPoint(event.clientX, event.clientY);
      if (point) actions.anchor(point);
    }
    const at = drag.moved && placement(event);
    cancel();
    if (at) actions.place(at);
  }, { signal });
  root.addEventListener('pointercancel', event => {
    if (drag?.pointer === event.pointerId) cancel();
  }, { signal });
  canvas.addEventListener('wheel', event => {
    event.preventDefault();
    if (enabled()) actions.zoom(event.deltaY < 0 ? 1.1 : 0.9);
  }, { signal, passive: false });
  input.addEventListener('focus', clear, { signal });
  window.addEventListener('resize', () => book.resize(), { signal });
  window.addEventListener('blur', clear, { signal });
  window.addEventListener('keydown', event => {
    if (!actions.active()) return;
    if (event.key === 'Escape') {
      if (!panel.hidden) panel.hidden = true;
      else if (book.overview) actions.exitMap();
      else if (drag) cancel();
      else actions.select();
      input.blur();
      return;
    }
    if (event.target === input || !panel.hidden || book.overview) return;
    keys.add(event.code);
    if (event.code === 'Space' && !event.repeat && actions.following()) {
      event.preventDefault();
      actions.lift();
    }
  }, { signal });
  window.addEventListener('keyup', event => keys.delete(event.code), { signal });
  return {
    keys, clear,
    get dx() { return Number(keys.has('KeyD')) - Number(keys.has('KeyA')); },
    get dz() { return Number(keys.has('KeyS')) - Number(keys.has('KeyW')); },
  };
}
