import piexif from 'piexifjs'

export type MetaItem = {
  id: string
  group: 'location' | 'time' | 'device' | 'camera' | 'author' | 'other'
  label: string
  value: string
}

type Ifd = '0th' | 'Exif' | 'GPS'
type Tags = Record<number, string | number | number[] | number[][]>
const fields = Symbol('EXIF fields')
export type Metadata = {
  items: MetaItem[]
  // Keep only the normalized, displayed values. Never retain the source file or TIFF.
  [fields]?: Map<string, { ifd: Ifd; tags: Tags }>
}

const EXIF = 'Exif\0\0'
const PNG = '\x89PNG\r\n\x1a\n'
const matches = (b: Uint8Array, p: number, s: string) => {
  for (let i = 0; i < s.length; i++) if (b[p + i] !== s.charCodeAt(i)) return false
  return true
}
const view = (b: Uint8Array) => new DataView(b.buffer, b.byteOffset, b.byteLength)
const binary = (s: string) => Uint8Array.from(s, (c) => c.charCodeAt(0))

// TIFF offsets are relative to this single, bounded EXIF payload. Only dereference
// requested tags with the expected type/count; skip IFD1, Interop and MakerNote.
function openTiff(bytes: Uint8Array) {
  const data = view(bytes)
  const le = matches(bytes, 0, 'II')
  const u16 = (p: number) => data.getUint16(p, le)
  const u32 = (p: number) => data.getUint32(p, le)
  if ((!le && !matches(bytes, 0, 'MM')) || u16(2) !== 42) throw new Error('无效的 TIFF')

  function directory(start: number) {
    const entries = new Map<number, number>()
    if (start) {
      const count = u16(start)
      if (start < 8 || count > 1024 || start + 2 + 12 * count > bytes.length) {
        throw new Error('无效的 EXIF 目录')
      }
      for (let i = 0, p = start + 2; i < count; i++, p += 12) {
        const tag = u16(p)
        if (entries.has(tag)) throw new Error('重复的 EXIF 字段')
        entries.set(tag, p)
      }
    }

    function address(tag: number, type: number, count: number, width: number) {
      const entry = entries.get(tag)
      if (!entry || u16(entry + 2) !== type || u32(entry + 4) !== count) return
      const size = count * width
      const p = size <= 4 ? entry + 8 : u32(entry + 8)
      if (p >= 8 && p + size <= bytes.length) return p
    }

    function text(tag: number) {
      const entry = entries.get(tag)
      if (!entry) return
      const count = u32(entry + 4)
      if (count < 1 || count > 1024) return
      const p = address(tag, 2, count, 1)
      if (!p) return
      const raw = bytes.subarray(p, p + count)
      const end = raw.indexOf(0)
      try {
        const value = new TextDecoder('utf-8', { fatal: true })
          .decode(end < 0 ? raw : raw.subarray(0, end))
          .trim()
        if (value && !/[\p{Cc}\p{Cf}]/u.test(value)) return value
      } catch {
        // Not ASCII or valid UTF-8. Never pass opaque binary strings through.
      }
    }

    function rationals(tag: number, count = 1, signed = false) {
      const p = address(tag, signed ? 10 : 5, count, 8)
      if (!p) return
      const read = signed ? (at: number) => data.getInt32(at, le) : u32
      const result: number[][] = []
      for (let i = p; i < p + 8 * count; i += 8) {
        const denominator = read(i + 4)
        if (!denominator) return
        result.push([read(i), denominator])
      }
      return result
    }

    return {
      text,
      rationals,
      has: (tag: number) => entries.has(tag),
      short(tag: number) {
        const p = address(tag, 3, 1, 2)
        if (p) return u16(p)
      },
      byte(tag: number) {
        const p = address(tag, 1, 1, 1)
        if (p) return bytes[p]
      },
      child(tag: number) {
        const p = address(tag, 4, 1, 4)
        return directory(p ? u32(p) : 0)
      },
    }
  }
  return directory(u32(4))
}

const fraction = ([n, d]: number[]) => n / d
const decimal = (n: number) => Number(n.toFixed(4)).toString()

function extract(tiff: Uint8Array, jpeg: boolean): Metadata {
  const root = openTiff(tiff)
  const exif = root.child(34665)
  const gps = root.child(34853)
  const items: MetaItem[] = []
  const allowed = new Map<string, { ifd: Ifd; tags: Tags }>()
  function add(group: MetaItem['group'], label: string, value: string, ifd: Ifd, tags: Tags) {
    const id = ifd === 'GPS' ? 'GPS' : `${ifd}:${Object.keys(tags)[0]}`
    items.push({ id, group, label, value })
    if (jpeg) allowed.set(id, { ifd, tags })
  }

  // One switch owns the whole location, including hemisphere and altitude.
  // Destination, GPS clock, bearings, processing method etc. are never exported.
  const location: string[] = []
  const coords: Tags = {}
  const lat = gps.rationals(2, 3),
    lon = gps.rationals(4, 3)
  const ns = gps.text(1),
    ew = gps.text(3)
  function degrees(parts: number[][]) {
    const [d, m, s] = parts.map(fraction)
    return m < 60 && s < 60 ? d + m / 60 + s / 3600 : NaN
  }
  if (
    lat &&
    lon &&
    (ns === 'N' || ns === 'S') &&
    (ew === 'E' || ew === 'W') &&
    degrees(lat) <= 90 &&
    degrees(lon) <= 180
  ) {
    location.push(`${degrees(lat).toFixed(6)}° ${ns}, ${degrees(lon).toFixed(6)}° ${ew}`)
    Object.assign(coords, { 1: ns, 2: lat, 3: ew, 4: lon })
  }
  const alt = gps.rationals(6)?.[0],
    ref = gps.byte(5) ?? 0
  if (alt && ref <= 1) {
    location.push(`海拔 ${decimal(fraction(alt) * (ref ? -1 : 1))} m`)
    coords[5] = ref
    coords[6] = alt
  }
  if (location.length) add('location', 'GPS 位置', location.join(' · '), 'GPS', coords)

  function text(group: MetaItem['group'], ifd: '0th' | 'Exif', tag: number, label: string) {
    const value = (ifd === '0th' ? root : exif).text(tag)
    if (!value) return
    // piexif.dump accepts a byte string, not a JavaScript Unicode string.
    const encoded = String.fromCharCode(...new TextEncoder().encode(value))
    add(group, label, value, ifd, { [tag]: encoded })
  }
  text('time', 'Exif', 36867, '拍摄时间')
  text('time', 'Exif', 36868, '数字化时间')
  text('time', '0th', 306, '修改时间')
  text('device', '0th', 271, '设备品牌')
  text('device', '0th', 272, '设备型号')
  text('device', 'Exif', 42033, '机身序列号')
  text('device', 'Exif', 42035, '镜头品牌')
  text('device', 'Exif', 42036, '镜头型号')
  text('device', 'Exif', 42037, '镜头序列号')

  function camera(tag: number, label: string, format: (n: number) => string, rational = false) {
    const raw = rational ? exif.rationals(tag, 1, tag === 37380)?.[0] : exif.short(tag)
    if (raw === undefined) return
    add('camera', label, format(typeof raw === 'number' ? raw : fraction(raw)), 'Exif', { [tag]: raw })
  }
  camera(33434, '曝光时间', (n) => (n > 0 && n < 1 ? `1/${decimal(1 / n)} s` : `${decimal(n)} s`), true)
  camera(33437, '光圈', (n) => `f/${decimal(n)}`, true)
  camera(34855, 'ISO 感光度', String)
  camera(37380, '曝光补偿', (n) => `${decimal(n)} EV`, true)
  camera(37386, '焦距', (n) => `${decimal(n)} mm`, true)
  camera(41989, '等效焦距', (n) => `${n} mm`)
  camera(37385, '闪光灯', (n) => (n & 1 ? '已闪光' : '未闪光'))
  camera(41987, '白平衡', (n) => ['自动', '手动'][n] ?? String(n))
  text('author', '0th', 315, '作者')
  text('author', '0th', 33432, '版权')
  text('author', 'Exif', 42032, '相机所有者')
  text('other', '0th', 305, '处理软件')
  text('other', '0th', 270, '图片描述')
  text('other', 'Exif', 42016, '图片唯一标识')
  return { items, [fields]: allowed }
}

// Walk every scan, not just the markers before the first SOS. Metadata can
// occur between progressive scans, and the bytes after EOI are not image data.
function* jpegParts(b: Uint8Array) {
  const data = view(b)
  if (data.getUint16(0) !== 0xffd8) throw new Error('不是 JPEG 图片')
  let p = 2
  while (p < b.length) {
    if (b[p] !== 255) break
    while (b[p] === 255) p++
    const start = p - 1
    const marker = b[p++]
    if (marker === 0xd9) return
    const size = data.getUint16(p)
    if (size < 2 || p + size > b.length) break
    const payload = p + 2
    p += size
    if (marker === 0xda) {
      while (true) {
        p = b.indexOf(255, p)
        if (p < 0) throw new Error('JPEG 扫描数据不完整')
        const next = b[p + 1]
        if (next !== 0 && !(next >= 0xd0 && next <= 0xd7)) break
        p += 2
      }
    }
    yield { marker, start, payload, end: p }
  }
  throw new Error('JPEG 文件不完整')
}

function* chunks(b: Uint8Array, png: boolean) {
  const data = view(b)
  const limit = png ? b.length : Math.min(b.length, data.getUint32(4, true) + 8)
  for (let p = png ? 8 : 12; p + 8 <= limit; ) {
    const size = data.getUint32(p + (png ? 0 : 4), !png)
    const offset = p + (png ? 4 : 0)
    const type = String.fromCharCode(...b.subarray(offset, offset + 4))
    const end = p + 8 + size + (png ? 4 : size % 2)
    if (end > limit) break
    yield { type, start: p, end, payload: b.subarray(p + 8, p + 8 + size) }
    if (png && type === 'IEND') return
    p = end
  }
  if (png) throw new Error('PNG 文件不完整')
}

export async function readMetadata(file: Blob): Promise<Metadata> {
  const b = new Uint8Array(await file.arrayBuffer())
  try {
    if (matches(b, 0, '\xff\xd8')) {
      for (const { marker, payload, end } of jpegParts(b)) {
        if (marker === 0xe1 && matches(b, payload, EXIF)) {
          return extract(b.subarray(payload + EXIF.length, end), true)
        }
      }
    } else {
      const png = matches(b, 0, PNG)
      if (png || (matches(b, 0, 'RIFF') && matches(b, 8, 'WEBP'))) {
        for (const { type, payload } of chunks(b, png)) {
          if (type === (png ? 'eXIf' : 'EXIF')) {
            return extract(matches(payload, 0, EXIF) ? payload.subarray(EXIF.length) : payload, false)
          }
        }
      }
    }
  } catch {
    // Malformed metadata must not block a clean re-encode or be copied verbatim.
  }
  return { items: [] }
}

function selectedExif(meta: Metadata, removeIds: string[]) {
  const removed = new Set(removeIds)
  const selected: Record<Ifd, Tags> = { '0th': {}, Exif: {}, GPS: {} }
  let any = false
  for (const { id } of meta.items) {
    const field = meta[fields]?.get(id)
    if (!field || removed.has(id)) continue
    Object.assign(selected[field.ifd], field.tags)
    any = true
  }
  if (!any) return
  const result = piexif.dump(selected)
  const len = result.length + 2
  if (len > 65535) throw new Error('EXIF 字段过长')
  return binary(String.fromCharCode(255, 225, len >> 8, len & 255) + result)
}

function rewriteJpeg(b: Uint8Array<ArrayBuffer>, meta: Metadata, removeIds: string[], original: boolean) {
  const parts: BlobPart[] = [binary('\xff\xd8')]
  const exif = selectedExif(meta, removeIds)
  if (exif) parts.push(exif)
  let frame = false,
    scan = false
  for (const { marker, start, payload, end } of jpegParts(b)) {
    if (marker >= 0xe0 && marker <= 0xef) {
      if (original) {
        const app = b.subarray(payload, end)
        if (marker === 0xe1 && matches(app, 0, EXIF)) {
          const root = openTiff(app.subarray(EXIF.length))
          if (root.has(274) && root.short(274) !== 1) throw new Error('图片需要校正方向')
          const camera = root.child(34665)
          if (camera.has(40961) && camera.short(40961) !== 1) throw new Error('图片需要色彩转换')
        }
        if (marker === 0xee || (marker === 0xe2 && matches(app, 0, 'ICC_PROFILE'))) {
          throw new Error('图片需要色彩转换')
        }
      }
      continue
    }
    if (marker === 0xfe) continue
    if (marker === 0xc0 || marker === 0xc2) {
      const count = b[payload + 5]
      if (
        frame ||
        b[payload] !== 8 ||
        end - payload !== 6 + count * 3 ||
        !(
          count === 1 ||
          (count === 3 && b[payload + 6] === 1 && b[payload + 9] === 2 && b[payload + 12] === 3)
        )
      ) {
        throw new Error('不支持此 JPEG 色彩模式')
      }
      frame = true
    } else if (marker === 0xda) {
      if (
        !frame ||
        b[payload] < 1 ||
        b[payload] > 3 ||
        view(b).getUint16(payload - 2) !== 6 + 2 * b[payload]
      ) {
        throw new Error('无效的 JPEG 扫描头')
      }
      scan = true
    } else if (![0xdb, 0xc4, 0xdd].includes(marker)) {
      throw new Error('不支持此 JPEG 编码')
    }
    parts.push(b.subarray(start, end))
  }
  if (!frame || !scan) throw new Error('缺少 JPEG 图像数据')
  parts.push(binary('\xff\xd9'))
  return new Blob(parts, { type: 'image/jpeg' })
}

/** Only use on an unedited JPEG. On failure, fall back to an oriented canvas. */
export async function cleanJpeg(
  original: Blob,
  meta: Metadata,
  removeIds: string[] = meta.items.map((i) => i.id),
): Promise<Blob> {
  return rewriteJpeg(new Uint8Array(await original.arrayBuffer()), meta, removeIds, true)
}

/** Input must be the newly rendered canvas image, never the original file. */
export async function exportWithMetadata(
  encoded: Blob,
  meta: Metadata,
  removeIds: string[] = meta.items.map((i) => i.id),
): Promise<Blob> {
  const b = new Uint8Array(await encoded.arrayBuffer())
  if (!matches(b, 0, PNG)) return rewriteJpeg(b, meta, removeIds, false)
  const parts: BlobPart[] = [b.subarray(0, 8)]
  let pixels = false
  for (const { type, start, end } of chunks(b, true)) {
    if (type === 'IDAT') pixels = true
    if (['IHDR', 'PLTE', 'tRNS', 'IDAT', 'IEND'].includes(type)) parts.push(b.subarray(start, end))
  }
  if (!pixels || !matches(b, 12, 'IHDR')) throw new Error('缺少 PNG 图像数据')
  return new Blob(parts, { type: 'image/png' })
}
