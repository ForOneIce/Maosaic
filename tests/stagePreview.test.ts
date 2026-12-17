import { afterEach, expect, it, vi } from 'vitest'
import type { Mask } from '../src/files'
import { dragMask, prepareSticker, sameBox, type Drag } from '../src/stagePreview'

afterEach(() => vi.unstubAllGlobals())

const original: Mask = { id: 1, kind: 'dog', color: '#fff', x: 20, y: 10, w: 40, h: 20 }

function gesture(action: Drag['action']): Drag {
  return { id: 1, start: { x: 50, y: 25 }, original, current: original, action }
}

it('拖出四角时停在边界，继续越界不刷新，移回后正常跟手', () => {
  for (const x of [-100, 180]) {
    for (const y of [-100, 180]) {
      const d = gesture('move')
      d.current = dragMask(d, { x, y }, 100, 80, 5)
      expect(d.current).toEqual({ ...original, x: x < 0 ? 0 : 60, y: y < 0 ? 0 : 60 })
      expect(dragMask(d, { x: x * 2, y: y * 2 }, 100, 80, 5)).toBe(d.current)
      expect(dragMask(d, d.start, 100, 80, 5)).toEqual(original)
    }
  }
})

it('横向、纵向及对角拉伸均限制在照片内，极端回拉仍有最小遮挡面积', () => {
  for (const action of ['width', 'height', 'resize'] as const) {
    const d = gesture(action)
    d.current = dragMask(d, { x: 900, y: 900 }, 100, 80, 5)
    expect(d.current).toEqual({
      ...original,
      w: action === 'height' ? 40 : 80,
      h: action === 'width' ? 20 : 70,
    })
    expect(dragMask(d, { x: 999, y: 999 }, 100, 80, 5)).toBe(d.current)
    expect(dragMask(d, { x: -99, y: -99 }, 100, 80, 5)).toEqual({
      ...original,
      w: action === 'height' ? 40 : 5,
      h: action === 'width' ? 20 : 5,
    })
  }
})

it('从边缘向外绘制、越过起点和无效坐标都不会产生越界或空白选区', () => {
  const d = gesture('draw')
  d.start = { x: 99, y: 79 }
  d.current = dragMask(d, { x: 200, y: 140 }, 100, 80, 5)
  expect(d.current).toEqual({ ...original, x: 95, y: 75, w: 5, h: 5 })
  expect(dragMask(d, { x: NaN, y: Infinity }, 100, 80, 5)).toBe(d.current)
  expect(dragMask(d, { x: -1, y: -1 }, 100, 80, 5)).toEqual({ ...original, x: 0, y: 0, w: 99, h: 79 })
  expect(sameBox(original, { ...original, w: 40.000000000001 })).toBe(true)
})

it('新图解码前保留上一帧，迟到、失败和取消的请求不会清空或覆盖贴纸', async () => {
  const jobs = new Map<string, (ok: boolean) => void>()
  vi.stubGlobal(
    'Image',
    class {
      src = ''
      decode() {
        return new Promise<void>((resolve, reject) => {
          jobs.set(this.src, (ok) => (ok ? resolve() : reject(new Error('decode failed'))))
        })
      }
    },
  )
  const replaceChildren = vi.fn()
  const host = { replaceChildren } as unknown as HTMLElement
  const cancel = prepareSticker(host, 'slow')
  cancel()
  prepareSticker(host, 'next')
  expect(replaceChildren).not.toHaveBeenCalled()
  jobs.get('next')!(true)
  await vi.waitFor(() =>
    expect(replaceChildren).toHaveBeenCalledWith(expect.objectContaining({ src: 'next' })),
  )
  jobs.get('slow')!(true)
  prepareSticker(host, 'failed')
  jobs.get('failed')!(false)
  const unmount = prepareSticker(host, 'disposed')
  unmount()
  jobs.get('disposed')!(true)
  await new Promise((resolve) => setTimeout(resolve, 0))
  expect(replaceChildren).toHaveBeenCalledTimes(1)
})
