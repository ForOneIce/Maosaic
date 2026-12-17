import { afterEach, expect, it, vi } from 'vitest'
import { flatten, layer, localImage, outputScale, type Mask, type Photo } from '../src/files'
import { art, aspect, names, stickerGroups } from '../src/stickers'
import { stretchPack, type StretchName } from '../src/stretchStickers'

afterEach(() => vi.unstubAllGlobals())

const mask: Mask = { id: 1, x: 3.2, y: 1.1, w: 15.5, h: 12.1, kind: 'solid', color: '#123456' }

it('全部 31 款贴纸在主题分类中各出现一次', () => {
  const { 全部, ...themes } = stickerGroups
  expect(全部).toEqual(names)
  expect(new Set(names).size).toBe(31)
  expect(Object.values(themes).flat().sort()).toEqual([...names].sort())
})

const newStickers = Object.keys(stretchPack) as StretchName[]

it('新增贴纸横竖拉伸后，预览和导出仍将图案核心对准遮挡框', () => {
  expect(newStickers).toHaveLength(15)
  for (const kind of newStickers) {
    const original = art(kind)
    for (const ratio of [aspect(kind), 1, 1 / 9, 9]) {
      const design = art(kind, ratio)
      expect(layer({ ...mask, kind, w: 90 * ratio, h: 90 }).pieces).toEqual([design])
      if (ratio !== aspect(kind)) expect(design.src).not.toEqual(original.src)
      const svg = decodeURIComponent(design.src)
      expect(svg).toMatch(/<svg .*<(path|rect|circle) /s)
      const [x, y, width, height] = svg
        .match(/viewBox="([^"]+)"/)![1]
        .split(' ')
        .map(Number)
      expect(design.left - (x / width) * design.width).toBeCloseTo(0)
      expect(design.top - (y / height) * design.height).toBeCloseTo(0)
      expect(width / design.width).toBeCloseTo(Math.round(36 * Math.max(1, ratio)))
      expect(height / design.height).toBeCloseTo(Math.round(36 * Math.max(1, 1 / ratio)))
    }
  }
})

it('长颈鹿斑点、蜡烛条纹、猫印、花雨等随选框延伸增加，而非只放大图案', () => {
  const count = (name: StretchName, ratio: number) =>
    decodeURIComponent(art(name, ratio).src).match(/<(path|rect|circle) /g)?.length ?? 0
  for (const kind of newStickers) {
    // The balloon dog grows by extending its body, without adding segments.
    if (kind === 'balloon') continue
    const ratio = aspect(kind)
    expect(count(kind, ratio < 1 ? ratio / 3 : ratio * 3), kind).toBeGreaterThan(count(kind, ratio))
  }
})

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

it('绒绒肉垫与旧爪印分别可选，横向和纵向拉长时沿选区排列', () => {
  expect(names).toEqual(expect.arrayContaining(['paw', 'fluffyPaw']))
  const paw = { ...mask, kind: 'fluffyPaw' as const, w: 100 * aspect('fluffyPaw'), h: 100 }
  expect(layer(paw).pieces).toHaveLength(1)
  for (const [cols, rows] of [
    [4, 1],
    [1, 3],
  ]) {
    const { pieces, background } = layer({ ...paw, w: paw.w * cols, h: paw.h * rows })
    expect(background).toMatch(/^#[0-9a-f]{6}$/i)
    expect(pieces).toHaveLength(cols * rows)
    for (const [i, p] of pieces.entries()) {
      expect(p.left + 0.22 * p.width).toBeCloseTo((i % cols) / cols)
      expect(p.top + 0.28 * p.height).toBeCloseTo(Math.floor(i / cols) / rows)
      expect(p.width * 0.56).toBeCloseTo(1 / cols)
      expect(p.height * 0.56).toBeCloseTo(1 / rows)
    }
  }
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
