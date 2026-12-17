import { describe, expect, it } from 'vitest'
import piexif from 'piexifjs'
import { cleanJpeg, exportWithMetadata, readMetadata } from '../src/metadata'

// Real 8×8 Pillow fixtures. PNG and WebP contain little-endian TIFF, unlike piexif.dump.
const jpeg = atob(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wAARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAb/xAAUEAEAAAAAAAAAAAAAAAAAAAAA/8QAFQEBAQAAAAAAAAAAAAAAAAAABAb/xAAUEQEAAAAAAAAAAAAAAAAAAAAA/9oADAMBAAIRAxEAPwCdAMWD/9k=',
)
const progressive = atob(
  '/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAAgGBgcGBQgHBwcJCQgKDBQNDAsLDBkSEw8UHRofHh0aHBwgJC4nICIsIxwcKDcpLDAxNDQ0Hyc5PTgyPC4zNDL/2wBDAQkJCQwLDBgNDRgyIRwhMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjIyMjL/wgARCAAIAAgDASIAAhEBAxEB/8QAFQABAQAAAAAAAAAAAAAAAAAAAAX/xAAVAQEBAAAAAAAAAAAAAAAAAAADBf/aAAwDAQACEAMQAAABnBrH/8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABBQJ//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPwF//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPwF//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQAGPwJ//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPyF//9oADAMBAAIAAwAAABAD/8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAwEBPxB//8QAFBEBAAAAAAAAAAAAAAAAAAAAAP/aAAgBAgEBPxB//8QAFBABAAAAAAAAAAAAAAAAAAAAAP/aAAgBAQABPxB//9k=',
)
const png = atob(
  'iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAGHRFWHRBcnRpc3QAc2hvdWxkIGJlIHJlbW92ZWQOMBtJAAAALmVYSWZJSSoACAAAAAIADwECAAgAAAAmAAAAEgEDAAEAAAAGAAAAAAAAAEVYQU1QTEUATtGLPQAAABVJREFUeNpjXGVczoANMDHgAINTAgAOQgFkXPpTHwAAAABJRU5ErkJggg==',
)
const webp = atob(
  'UklGRn4AAABXRUJQVlA4WAoAAAAIAAAABwAABwAAVlA4ICoAAACQAQCdASoIAAgAAUAmJaACdLoAA5gA/u921yKRYyt/9Js/4mz/ibPjmABFWElGLgAAAElJKgAIAAAAAgAPAQIACAAAACYAAAASAQMAAQAAAAYAAAAAAAAARVhBTVBMRQA=',
)

const blob = (data: string) => new Blob([Uint8Array.from(data, (c) => c.charCodeAt(0))])
const bytes = async (file: Blob) => String.fromCharCode(...new Uint8Array(await file.arrayBuffer()))
const marker = (code: number, value: string) =>
  String.fromCharCode(255, code, (value.length + 2) >> 8, (value.length + 2) & 255) + value

const gps = {
  1: 'S',
  2: [
    [31, 1],
    [15, 1],
    [0, 1],
  ],
  3: 'E',
  4: [
    [120, 1],
    [0, 1],
    [30, 1],
  ],
  5: 1,
  6: [37, 2],
}
const original = blob(
  piexif.insert(
    piexif.dump({
      '0th': { 271: 'Brand', 272: 'Model', 274: 6, 315: 'Alice', 305: 'Editor\0hidden' },
      Exif: {
        36867: '2026:01:01 12:00:00',
        33434: [1, 250],
        33437: [28, 10],
        34855: 320,
        37380: [-1, 3],
        37500: 'private-maker-note',
        37510: 'private-comment',
        42036: 'Lens',
      },
      GPS: {
        ...gps,
        29: '2025:12:30',
        18: 'private-map',
        20: [
          [5, 1],
          [1, 1],
          [1, 1],
        ],
      },
      '1st': { 315: 'private-thumbnail' },
      thumbnail: jpeg,
    }),
    jpeg,
  ),
)

describe('JPEG EXIF 白名单', () => {
  it('解析位置、时间、设备、拍摄参数和作者，不显示隐藏数据', async () => {
    const { items } = await readMetadata(original)
    expect(new Set(items.map((i) => i.id)).size).toBe(items.length)
    expect(items.filter((i) => i.group === 'location').map((i) => i.value)).toEqual([
      '31.250000° S, 120.008333° E · 海拔 -18.5 m',
    ])
    expect(items.map((i) => i.value)).toEqual(
      expect.arrayContaining([
        '2026:01:01 12:00:00',
        'Brand',
        'Model',
        'Alice',
        'Lens',
        '1/250 s',
        'f/2.8',
        '320',
        '-0.3333 EV',
      ]),
    )
    expect(JSON.stringify(items)).not.toMatch(/hidden|private/)
  })

  it('全选删除后不写回任何 EXIF，只输出新图像的像素流', async () => {
    const meta = await readMetadata(original)
    const result = await exportWithMetadata(
      blob(progressive),
      meta,
      meta.items.map((i) => i.id),
    )
    expect(result.type).toBe('image/jpeg')
    expect(await bytes(result)).toBe('\xff\xd8' + progressive.slice(20))
  })

  it('省略删除列表时默认移除全部，显式保留时支持 UTF-8 文本', async () => {
    const author = String.fromCharCode(...new TextEncoder().encode('李明'))
    const input = blob(piexif.insert(piexif.dump({ '0th': { 315: author } }), jpeg))
    const meta = await readMetadata(input)
    expect(meta.items[0].value).toBe('李明')
    expect(await bytes(await cleanJpeg(input, meta))).not.toContain('Exif')
    expect(await bytes(await exportWithMetadata(blob(jpeg), meta))).not.toContain('Exif')
    expect((await readMetadata(await cleanJpeg(input, meta, []))).items).toEqual(meta.items)
  })

  it('按项保留且不会带回同类的其他项，也不会带回 GPS 关联字段', async () => {
    const meta = await readMetadata(original)
    const remove = meta.items.filter((i) => !['Brand', '1/250 s'].includes(i.value)).map((i) => i.id)
    const data = piexif.load(await bytes(await exportWithMetadata(blob(jpeg), meta, remove)))
    expect(data['0th']).toEqual({ 271: 'Brand', 34665: expect.any(Number) })
    expect(data.Exif).toEqual({ 33434: [1, 250] })
    expect(data.GPS).toEqual({})
    expect(data.thumbnail).toBeNull()
  })

  it('即使保留全部可见字段，也不导出方向、缩略图、厂商数据或隐藏文字', async () => {
    const meta = await readMetadata(original)
    const output = await exportWithMetadata(blob(jpeg), meta, [])
    const raw = await bytes(output)
    const data = piexif.load(raw)
    expect(raw).not.toMatch(/private|hidden|2025:12:30/)
    expect(data.GPS).toEqual(gps)
    expect(data['0th'][274]).toBeUndefined()
    expect(data.Exif[37500]).toBeUndefined()
    expect(data.thumbnail).toBeNull()
    expect((await readMetadata(output)).items).toEqual(meta.items)
  })

  it('忽略无配对的坐标、无效有理数以及损坏的 EXIF 偏移', async () => {
    const partial = piexif.dump({ GPS: { 1: 'N', 2: gps[2] }, Exif: { 33434: [1, 0] } })
    for (const payload of [partial, 'Exif\0\0MM\0*\xff\xff\xff\xff']) {
      const file = blob(jpeg.slice(0, 2) + marker(0xe1, payload) + jpeg.slice(2))
      expect((await readMetadata(file)).items).toEqual([])
    }
  })
})

describe('JPEG 无损清理', () => {
  it('删除 JFIF、APP、注释、渐进扫描间的附加块和尾随内容，保持压缩数据不变', async () => {
    const pos = progressive.indexOf('\xff\xc4', progressive.indexOf('\xff\xda'))
    const dirty =
      progressive.slice(0, 2) +
      marker(0xed, 'private-IPTC') +
      marker(0xe1, 'XMP') +
      progressive.slice(2, pos) +
      marker(0xfe, 'secret') +
      progressive.slice(pos) +
      jpeg
    const result = await cleanJpeg(blob(dirty), { items: [] }, [])
    expect(await bytes(result)).toBe('\xff\xd8' + progressive.slice(20))
  })

  it('无损路径同样只写入选定的 EXIF 字段', async () => {
    const file = blob(piexif.insert(piexif.dump({ '0th': { 315: 'Alice', 272: 'Model' } }), jpeg))
    const meta = await readMetadata(file)
    const result = await cleanJpeg(
      file,
      meta,
      meta.items.filter((i) => i.group === 'author').map((i) => i.id),
    )
    expect(piexif.load(await bytes(result))['0th']).toEqual({ 272: 'Model' })
    expect((await bytes(result)).endsWith(jpeg.slice(20))).toBe(true)
  })

  it('旋转、色彩配置、不完整数据必须回退，不能输出错误方向或损坏图片', async () => {
    const icc = blob(jpeg.slice(0, 2) + marker(0xe2, 'ICC_PROFILE\0...') + jpeg.slice(2))
    const nonSrgb = blob(piexif.insert(piexif.dump({ Exif: { 40961: 65535 } }), jpeg))
    for (const file of [original, icc, nonSrgb, blob(jpeg.slice(0, -2)), blob(png)]) {
      await expect(cleanJpeg(file, { items: [] }, [])).rejects.toThrow()
    }
  })
})

describe('其他容器', () => {
  it('识别 PNG / WebP 的小端 EXIF，转换成 JPEG 时不带回原始信息', async () => {
    for (const file of [blob(png), blob(webp)]) {
      const meta = await readMetadata(file)
      expect(meta.items.map((i) => i.value)).toEqual(['EXAMPLE'])
      expect(await bytes(await exportWithMetadata(blob(jpeg), meta, []))).not.toContain('Exif')
    }
  })

  it('只保留 PNG 必要图像块，过滤文本、eXIf 和尾随数据', async () => {
    const output = await exportWithMetadata(blob(png + 'secret'), await readMetadata(original), [])
    expect(output.type).toBe('image/png')
    expect(await bytes(output)).toBe(png.slice(0, 33) + png.slice(png.indexOf('IDAT') - 4))
    expect((await readMetadata(output)).items).toEqual([])
  })
})
