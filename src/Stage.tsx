import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type PointerEvent } from 'react'
import { Hand, MoveDiagonal2, MoveHorizontal, MoveVertical, Minus, Plus, Scan } from 'lucide-react'
import { isLongImage, layer, type Mask, type Photo } from './files'
import { clamp, dragMask, prepareSticker, sameBox, type Drag } from './stagePreview'
import { aspect } from './stickers'

type Tool = Pick<Mask, 'kind' | 'color' | 'custom'>
type Point = { x: number; y: number }
type Props = {
  photo: Photo
  tool: Tool
  masks: Mask[]
  selected?: number
  select: (id?: number) => void
  commit: (masks: Mask[]) => void
}
const pct = (value: number) => `${value * 100}%`
let nextId = 1

type Piece = ReturnType<typeof layer>['pieces'][number]

const StickerPiece = memo(function StickerPiece({ src, part }: { src: string; part: Piece }) {
  const host = useRef<HTMLSpanElement>(null)
  useLayoutEffect(() => prepareSticker(host.current!, src), [src])
  return (
    <span
      ref={host}
      className="sticker-piece"
      style={{
        left: pct(part.left),
        top: pct(part.top),
        width: pct(part.width),
        height: pct(part.height),
      }}
    />
  )
})

const MaskView = memo(function MaskView({ mask, photo }: { mask: Mask; photo: Photo }) {
  const { kind, color, custom, w, h } = mask
  const { background, src, pieces } = useMemo(
    () => layer({ kind, color, custom, w, h }),
    [kind, color, custom, w, h],
  )
  return (
    <div
      className="mask"
      data-id={mask.id}
      style={{
        left: pct(mask.x / photo.width),
        top: pct(mask.y / photo.height),
        width: pct(mask.w / photo.width),
        height: pct(mask.h / photo.height),
        background,
      }}
    >
      {src && pieces.map((part, i) => <StickerPiece key={i} src={src} part={part} />)}
    </div>
  )
})

export function Stage({ photo, masks, selected, select, commit, tool }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const drag = useRef<Drag | null>(null)
  const frame = useRef<number | undefined>(undefined)
  const panStart = useRef<{ id: number; x: number; y: number } | undefined>(undefined)
  const [pan, setPan] = useState(false)
  const [draft, setDraft] = useState<Mask>()
  const [zoom, setZoom] = useState(1)
  const [size, setSize] = useState({ w: 1, h: 1 })
  const { width: W, height: H } = photo
  const long = isLongImage(photo)
  const position = useRef<HTMLInputElement>(null)
  function updatePosition() {
    const el = wrap.current
    if (!el || !position.current) return
    const range = el.scrollHeight - el.clientHeight
    position.current.value = String(range > 0 ? Math.round((el.scrollTop / range) * 1000) : 0)
  }
  useEffect(() => setPan(false), [tool])
  useEffect(() => {
    return () => {
      if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    }
  }, [])
  useEffect(() => {
    const el = wrap.current!
    const observer = new ResizeObserver(() => {
      const fitWidth = Math.max(1, el.clientWidth - 44) / W
      const scale = long ? fitWidth : Math.min(fitWidth, Math.max(1, el.clientHeight - 44) / H)
      setSize({ w: W * scale, h: H * scale })
    })
    observer.observe(el)
    return () => observer.disconnect()
  }, [W, H, long])
  useEffect(updatePosition, [size, zoom])
  const point = (e: PointerEvent) => {
    const rect = surface.current!.getBoundingClientRect()
    return { x: ((e.clientX - rect.left) * W) / rect.width, y: ((e.clientY - rect.top) * H) / rect.height }
  }
  function makeMask(start: Point): Mask {
    const ratio =
      tool.kind === 'solid'
        ? 2
        : tool.kind === 'custom'
          ? tool.custom!.naturalWidth / tool.custom!.naturalHeight
          : aspect(tool.kind)
    const h = Math.min((W * 0.39) / ratio, H * 0.24, Math.min(W, H) * 0.19)
    const w = h * ratio
    return {
      ...tool,
      id: nextId++,
      x: clamp(start.x - w / 2, 0, W - w),
      y: clamp(start.y - h / 2, 0, H - h),
      w,
      h,
    }
  }
  function down(e: PointerEvent<HTMLDivElement>) {
    if (!e.isPrimary || drag.current || panStart.current || e.button !== 0) return
    e.currentTarget.setPointerCapture(e.pointerId)
    if (pan) {
      panStart.current = {
        id: e.pointerId,
        x: e.clientX + wrap.current!.scrollLeft,
        y: e.clientY + wrap.current!.scrollTop,
      }
      return
    }
    const start = point(e)
    if (!Number.isFinite(start.x) || !Number.isFinite(start.y)) return
    const hit = (e.target as HTMLElement).closest<HTMLElement>('[data-id]')
    const existing = masks.find((m) => m.id === Number(hit?.dataset.id))
    const action = (hit?.dataset.action || 'move') as Drag['action']
    if (!existing) {
      start.x = clamp(start.x, 0, W)
      start.y = clamp(start.y, 0, H)
    }
    const m = existing || makeMask(start)
    drag.current = { id: e.pointerId, start, original: m, action: existing ? action : 'draw', current: m }
    select(m.id)
    setDraft(m)
  }
  function move(e: PointerEvent) {
    const origin = panStart.current
    if (origin?.id === e.pointerId) {
      wrap.current!.scrollTo(origin.x - e.clientX, origin.y - e.clientY)
      return
    }
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    const min = Math.min(W, H, (10 * W) / (size.w * zoom))
    const next = dragMask(d, point(e), W, H, min)
    if (next === d.current) return
    d.current = next
    if (frame.current !== undefined) return
    frame.current = requestAnimationFrame(() => {
      frame.current = undefined
      setDraft(d.current)
    })
  }
  function finish(e: PointerEvent, cancel = false) {
    if (panStart.current?.id === e.pointerId) panStart.current = undefined
    const d = drag.current
    if (!d || d.id !== e.pointerId) return
    if (frame.current !== undefined) cancelAnimationFrame(frame.current)
    frame.current = undefined
    drag.current = null
    setDraft(undefined)
    if (cancel) {
      select()
      return
    }
    if (d.action === 'draw') commit([...masks, d.current])
    else if (!sameBox(d.current, d.original))
      commit(masks.map((m) => (m.id === d.original.id ? d.current : m)))
  }
  function changeZoom(next: number) {
    const el = wrap.current!
    const center = pointFromViewport(el, surface.current!)
    if (next === 1 && !long) setPan(false)
    setZoom(next)
    requestAnimationFrame(() => {
      el.scrollLeft = center.x * size.w * next + 22 - el.clientWidth / 2
      el.scrollTop = center.y * size.h * next + 22 - el.clientHeight / 2
    })
  }
  function pointFromViewport(view: HTMLElement, image: HTMLElement) {
    const a = view.getBoundingClientRect(),
      b = image.getBoundingClientRect()
    return {
      x: (a.left + view.clientWidth / 2 - b.left) / b.width,
      y: (a.top + view.clientHeight / 2 - b.top) / b.height,
    }
  }
  const items = draft
    ? masks.some((m) => m.id === draft.id)
      ? masks.map((m) => (m.id === draft.id ? draft : m))
      : [...masks, draft]
    : masks
  const active = items.find((m) => m.id === selected)
  return (
    <div className={long ? 'workspace long-image' : 'workspace'}>
      <div
        ref={wrap}
        className="viewport"
        onScroll={long ? updatePosition : undefined}
        onClick={(e) => {
          if (!(e.target as Element).closest('.surface')) select()
        }}
      >
        <div className="paper" style={{ width: size.w * zoom + 44, height: size.h * zoom + 44 }}>
          <div
            ref={surface}
            className={pan ? 'surface pan' : 'surface'}
            role="button"
            tabIndex={0}
            aria-label={pan ? '移动画布' : '在照片上添加遮挡'}
            onKeyDown={(e) => {
              if (!pan && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault()
                const center = pointFromViewport(wrap.current!, surface.current!)
                const m = makeMask({ x: center.x * W, y: center.y * H })
                commit([...masks, m])
                select(m.id)
              }
            }}
            onPointerDown={down}
            onPointerMove={move}
            onPointerUp={(e) => finish(e)}
            onPointerCancel={(e) => finish(e, true)}
            onLostPointerCapture={(e) => finish(e, true)}
          >
            <img src={photo.src} alt="正在编辑的照片" draggable={false} className="photo" />
            <div className="clip">
              {items.map((m) => (
                <MaskView key={m.id} mask={m} photo={photo} />
              ))}
            </div>
            {active && (
              <div
                className="selection"
                style={{
                  left: pct(active.x / W),
                  top: pct(active.y / H),
                  width: pct(active.w / W),
                  height: pct(active.h / H),
                }}
              >
                {(active.h / H) * size.h * zoom > 66 && (
                  <span data-id={active.id} data-action="width">
                    <MoveHorizontal />
                  </span>
                )}
                {(active.w / W) * size.w * zoom > 66 && (
                  <span data-id={active.id} data-action="height">
                    <MoveVertical />
                  </span>
                )}
                <span data-id={active.id} data-action="resize">
                  <MoveDiagonal2 />
                </span>
              </div>
            )}
          </div>
        </div>
      </div>
      {long && (
        <label className="long-position">
          长图定位
          <input
            ref={position}
            type="range"
            min="0"
            max="1000"
            defaultValue="0"
            onChange={(e) => {
              const el = wrap.current!
              el.scrollTop = ((el.scrollHeight - el.clientHeight) * e.target.valueAsNumber) / 1000
            }}
          />
        </label>
      )}
      <div className="zoom">
        <button aria-label="缩小" disabled={zoom === 1} onClick={() => changeZoom(zoom - 1)}>
          <Minus />
        </button>
        <button aria-label={long ? '适应宽度' : '适应画布'} onClick={() => changeZoom(1)}>
          <Scan />
          {zoom}×
        </button>
        <button aria-label="放大" disabled={zoom === 5} onClick={() => changeZoom(zoom + 1)}>
          <Plus />
        </button>
        {(long || zoom > 1) && (
          <button
            aria-label={pan ? '切换到打码' : '移动画布'}
            aria-pressed={pan}
            onClick={() => {
              setPan(!pan)
              select()
            }}
          >
            <Hand />
            {pan ? '回到打码' : '移动'}
          </button>
        )}
      </div>
    </div>
  )
}
