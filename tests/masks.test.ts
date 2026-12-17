import { afterEach, expect, it, vi } from 'vitest'
import { flatten, layer, localImage, outputScale, type Mask, type Photo } from '../src/files'
import { art, names } from '../src/stickers'

afterEach(() => vi.unstubAllGlobals())

const mask: Mask = { id: 1, x: 3.2, y: 1.1, w: 15.5, h: 12.1, kind: 'solid', color: '#123456' }

it('所有装饰及极端拉伸比例仍有不透明底色和有效尺寸', () => {
  for (const kind of names) {
    for (const ratio of [0.001, 0.5, 1, 3.5, 10, 500]) {
      const design = art(kind, ratio)
      expect(design.background).toMatch(/^#[0-9a-f]{6}$/i)
      expect(design.src).not.toMatch(/NaN|Infinity|undefined/)
      expect(design.left).toBeLessThanOrEqual(0)
      expect(design.top).toBeLessThanOrEqual(0)
      expect(design.width + design.left).toBeGreaterThanOrEqual(1)
      expect(design.height + design.top).toBeGreaterThanOrEqual(1)
    }
  }
  expect(layer({ ...mask, kind: 'custom' }).background).toBe('#ffffff')
})

it('长贴纸的中间部分会生长、羊群和雪糕会增加数量', () => {
  const length = (kind: 'ice' | 'dog' | 'sheep', ratio: number) => decodeURIComponent(art(kind, ratio).src)
  expect(length('dog', 8)).not.toEqual(length('dog', 4))
  expect(length('sheep', 10).length).toBeGreaterThan(length('sheep', 2).length)
  expect(length('ice', 0.2).length).toBeGreaterThan(length('ice', 1).length)
})

it('自定义贴纸先用白色向外取整遮挡，再合并贴图', async () => {
  const ctx = { drawImage: vi.fn(), fillRect: vi.fn(), fillStyle: '' }
  const canvas = {
    width: 0,
    height: 0,
    getContext: () => ctx,
    toBlob: (done: BlobCallback) => done(new Blob()),
  }
  vi.stubGlobal('document', { createElement: () => canvas })
  const photo = { width: 100, height: 100, blob: new Blob(), image: {} } as Photo
  await flatten(photo, [{ ...mask, kind: 'custom', custom: { src: 'blob:transparent' } as HTMLImageElement }])
  expect(ctx.fillStyle).toBe('#ffffff')
  expect(ctx.fillRect).toHaveBeenCalledWith(3, 1, 16, 13)
  expect(ctx.drawImage.mock.invocationCallOrder[0]).toBeLessThan(ctx.fillRect.mock.invocationCallOrder[0])
  expect(ctx.drawImage.mock.invocationCallOrder[1]).toBeGreaterThan(ctx.fillRect.mock.invocationCallOrder[0])
  expect(canvas.width).toBe(0)
})

it('只对超出画布预算的图片缩小导出', () => {
  expect(outputScale({ width: 4032, height: 3024 } as Photo)).toBe(1)
  expect(outputScale({ width: 8000, height: 8000 } as Photo)).toBe(0.5)
  expect(outputScale({ width: 16384, height: 80 } as Photo)).toBe(0.5)
})

it('拒绝空文件和扩展名伪装的非图片内容', async () => {
  await expect(localImage(new Blob())).rejects.toThrow(/32 MB/)
  await expect(localImage(new Blob(['<svg/>'], { type: 'image/png' }))).rejects.toThrow(/JPG/)
})
