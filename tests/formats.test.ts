import { unzlibSync } from 'fflate'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { exportPhoto, isLongImage, localImage, openPhoto, outputScale, type Photo } from '../src/files'
import { heifType } from '../src/heif'
import { encodeLongPng } from '../src/long-png'

function ftyp(main: string, ...brands: string[]) {
  const box = new TextEncoder().encode(`0000ftyp${main}\0\0\0\0${brands.join('')}`)
  new DataView(box.buffer).setUint32(0, box.length)
  return box
}

afterEach(() => {
  vi.restoreAllMocks()
  vi.unstubAllGlobals()
})

describe('HEIC / HEIF', () => {
  it('识别主品牌和兼容品牌，不依赖 MIME 或文件名', () => {
    expect(heifType(ftyp('heic', 'mif1'))).toBe('image/heic')
    expect(heifType(ftyp('mif1', 'heix'))).toBe('image/heic')
    expect(heifType(ftyp('mif1'))).toBe('image/heif')
  })

  it('不把 AVIF、视频、截断的容器、版本号或其他块当成 HEIC', () => {
    expect(heifType(ftyp('avif', 'mif1'))).toBeUndefined()
    expect(heifType(ftyp('mif1', 'avis'))).toBeUndefined()
    expect(heifType(ftyp('mp42', 'isom'))).toBeUndefined()
    expect(heifType(ftyp('mif1', 'heic').slice(0, 17))).toBeUndefined()
    const other = ftyp('isom', 'heic')
    new DataView(other.buffer).setUint32(0, 16)
    other.set(new TextEncoder().encode('heic'), 12)
    expect(heifType(other)).toBeUndefined()
    expect(() => heifType(ftyp('msf1', 'hevc', 'mif1'))).toThrow(/序列/)
  })

  it('原生支持时直接打开，导出只使用新画面，不复制原始容器', async () => {
    vi.stubGlobal(
      'Image',
      class {
        naturalWidth = 120
        naturalHeight = 90
        async decode() {}
      },
    )
    const photo = await openPhoto(new Blob([ftyp('mif1', 'heic'), 'private-data']))
    try {
      expect(photo.heif).toBe(true)
      expect(photo.blob.type).toBe('image/heic')
      expect(photo.meta.items).toEqual([])
      const drawImage = vi.fn()
      const toBlob = vi.fn((done: BlobCallback) => done(null))
      vi.stubGlobal('document', { createElement: () => ({ getContext: () => ({ drawImage }), toBlob }) })
      await expect(exportPhoto(photo, [], [])).rejects.toThrow(/导出失败/)
      expect(drawImage).toHaveBeenCalledWith(photo.image, 0, 0, 120, 90)
      expect(toBlob).toHaveBeenCalledWith(expect.any(Function), 'image/jpeg', 0.98)
    } finally {
      URL.revokeObjectURL(photo.src)
    }
  })

  it('非原生浏览器解码失败时释放临时资源，给出可操作提示', async () => {
    const revoke = vi.spyOn(URL, 'revokeObjectURL')
    vi.stubGlobal(
      'Image',
      class {
        async decode() {
          throw Error('unsupported')
        }
      },
    )
    vi.stubGlobal('document', { createElement: () => ({}) })
    vi.doMock('heic-to/csp', () => ({
      heicTo: async () => {
        throw Error('bad file')
      },
    }))
    try {
      await expect(localImage(new Blob([ftyp('heic')]))).rejects.toThrow(/导出为 JPG/)
      expect(revoke).toHaveBeenCalledTimes(1)
    } finally {
      vi.doUnmock('heic-to/csp')
    }
  })
})

describe('长截图', () => {
  it('长图默认保留原尺寸，选择保留 JPEG 字段时采用普通画布预算', () => {
    const photo = { width: 1080, height: 24000 } as Photo
    expect(isLongImage(photo)).toBe(true)
    expect(isLongImage({ width: 1080, height: 2400 })).toBe(false)
    expect(outputScale(photo)).toBe(1)
    expect(outputScale(photo, true)).toBeCloseTo(8192 / 24000)
  })

  it('分块边界、透明度和不足一块的最后一行均完整写入同一 PNG', async () => {
    const progress: number[] = []
    const png = await encodeLongPng(
      2,
      5,
      2,
      (top, rows) => {
        const bytes = new Uint8ClampedArray(rows * 8)
        for (let y = 0; y < rows; y++) bytes.set([top + y, 1, 2, 255, 100, 90, 80, 128], y * 8)
        return bytes
      },
      (v) => progress.push(v),
    )
    expect(progress).toEqual([40, 80, 100])
    const data = new Uint8Array(await png.arrayBuffer())
    const view = new DataView(data.buffer)
    expect([...data.slice(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10])
    expect([view.getUint32(16), view.getUint32(20)]).toEqual([2, 5])
    const compressed: number[] = []
    for (let i = 8; i < data.length; ) {
      const length = view.getUint32(i)
      const name = String.fromCharCode(...data.subarray(i + 4, i + 8))
      expect(['IHDR', 'IDAT', 'IEND']).toContain(name)
      if (name === 'IDAT') compressed.push(...data.subarray(i + 8, i + 8 + length))
      i += length + 12
    }
    const pixels = unzlibSync(Uint8Array.from(compressed))
    expect([...pixels]).toEqual([0, 1, 2, 3, 4].flatMap((y) => [0, y, 1, 2, 255, 100, 90, 80, 128]))
  })

  it('取消后不再取下一块，也不返回半成品', async () => {
    const controller = new AbortController()
    const read = vi.fn(() => new Uint8ClampedArray(4))
    await expect(
      encodeLongPng(1, 10, 1, read, () => controller.abort(), controller.signal),
    ).rejects.toMatchObject({ name: 'AbortError' })
    expect(read).toHaveBeenCalledTimes(1)
  })

  it('遮挡横跨相邻分块时，两个局部画布都绘制同一个原图选区', async () => {
    const ctx = {
      clearRect: vi.fn(),
      drawImage: vi.fn(),
      fillRect: vi.fn(),
      getImageData: (_x: number, _y: number, w: number, h: number) => ({
        data: new Uint8ClampedArray(w * h * 4),
      }),
    }
    const canvas = { width: 0, height: 0, getContext: () => ctx }
    vi.stubGlobal('document', { createElement: () => canvas })
    const photo: Photo = {
      width: 16,
      height: 2050,
      blob: new Blob(),
      meta: { items: [] },
      image: {} as HTMLImageElement,
      src: 'blob:test',
      heif: false,
      reduced: false,
    }
    const { blob, scale } = await exportPhoto(
      photo,
      [{ kind: 'solid', id: 1, color: '#123456', x: 2, y: 1020.5, w: 9, h: 8 }],
      [],
    )
    expect(blob.type).toBe('image/png')
    expect(scale).toBe(1)
    expect(ctx.fillRect.mock.calls).toEqual([
      [2, 1020, 9, 9],
      [2, -4, 9, 9],
    ])
    expect(ctx.drawImage.mock.calls.at(-1)).toEqual([photo.image, 0, 2048, 16, 2, 0, 0, 16, 2])
    expect(canvas.height).toBe(0)
  })
})
