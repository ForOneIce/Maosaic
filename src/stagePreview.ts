import { decode, type Mask } from './files'

// Keep the last decoded frame on screen during resizing. React owns the
// container; only a completed, still-current request can replace its image.
export function prepareSticker(host: HTMLElement, src: string) {
  let current = true
  void decode(src).then(
    (image) => {
      if (!current) return
      image.alt = ''
      image.draggable = false
      host.replaceChildren(image)
    },
    () => {
      // Keep the previous frame (or the opaque base on the very first load).
    },
  )
  return () => {
    current = false
  }
}

type Point = { x: number; y: number }
export type Drag = {
  id: number
  start: Point
  original: Mask
  action: 'move' | 'draw' | 'width' | 'height' | 'resize'
  current: Mask
}

export const clamp = (n: number, min: number, max: number) => Math.max(min, Math.min(n, max))

export function sameBox(a: Mask, b: Mask) {
  // Subtracting fractional photo coordinates at the edge can introduce a
  // tiny rounding error, even if the same handle hasn't moved.
  const epsilon = 1e-8
  return (
    Math.abs(a.x - b.x) < epsilon &&
    Math.abs(a.y - b.y) < epsilon &&
    Math.abs(a.w - b.w) < epsilon &&
    Math.abs(a.h - b.h) < epsilon
  )
}

export function dragMask(drag: Drag, p: Point, W: number, H: number, min: number): Mask {
  const { original: m, start, action, current } = drag
  if (!Number.isFinite(p.x) || !Number.isFinite(p.y)) return current
  const dx = p.x - start.x
  const dy = p.y - start.y
  const next = { ...m }
  if (action === 'draw') {
    if (Math.hypot(dx, dy) < min * 0.55 && current === m) return current
    const x = clamp(p.x, 0, W)
    const y = clamp(p.y, 0, H)
    next.w = Math.max(Math.abs(x - start.x), min)
    next.h = Math.max(Math.abs(y - start.y), min)
    next.x = clamp(Math.min(x, start.x), 0, W - next.w)
    next.y = clamp(Math.min(y, start.y), 0, H - next.h)
  } else if (action === 'move') {
    next.x = clamp(m.x + dx, 0, W - m.w)
    next.y = clamp(m.y + dy, 0, H - m.h)
  } else {
    if (action !== 'height') next.w = clamp(m.w + dx, Math.min(min, W - m.x), W - m.x)
    if (action !== 'width') next.h = clamp(m.h + dy, Math.min(min, H - m.y), H - m.y)
  }
  // Ignore repeated pointer events beyond a clamped edge.
  return sameBox(next, current) ? current : next
}
