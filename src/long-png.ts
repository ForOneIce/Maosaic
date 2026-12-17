import { Zlib } from 'fflate'

const crcTable = Uint32Array.from({ length: 256 }, (_, i) => {
  let c = i
  for (let bit = 0; bit < 8; bit++) c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0)
  return c
})

function chunk(name: string, data: Uint8Array) {
  const bytes = new Uint8Array(data.length + 12)
  const view = new DataView(bytes.buffer)
  view.setUint32(0, data.length)
  bytes.set(new TextEncoder().encode(name), 4)
  bytes.set(data, 8)
  let crc = 0xffffffff
  for (let i = 4; i < bytes.length - 4; i++) crc = crcTable[(crc ^ bytes[i]) & 255] ^ (crc >>> 8)
  view.setUint32(bytes.length - 4, crc ^ 0xffffffff)
  return bytes
}

// A single deflate stream spans all strips. Only rendered RGBA pixels enter
// the PNG; there is no source metadata, preview or second full-sized canvas.
export async function encodeLongPng(
  width: number,
  height: number,
  stripHeight: number,
  read: (top: number, rows: number) => Uint8ClampedArray,
  progress?: (percent: number) => void,
  signal?: AbortSignal,
) {
  const header = new Uint8Array(13)
  const view = new DataView(header.buffer)
  view.setUint32(0, width)
  view.setUint32(4, height)
  header.set([8, 6], 8)
  const parts: BlobPart[] = [new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', header)]
  const stream = new Zlib({ level: 3 }, (data) => {
    if (data.length) parts.push(chunk('IDAT', data))
  })
  const stride = width * 4
  for (let top = 0; top < height; top += stripHeight) {
    if (signal?.aborted) throw new DOMException('已取消导出', 'AbortError')
    const rows = Math.min(stripHeight, height - top)
    const pixels = read(top, rows)
    if (pixels.length !== stride * rows) throw Error('无法读取完整的长截图')
    // Each scanline starts with a zero (PNG filter type None).
    const lines = new Uint8Array((stride + 1) * rows)
    for (let y = 0; y < rows; y++) {
      lines.set(pixels.subarray(y * stride, (y + 1) * stride), y * (stride + 1) + 1)
    }
    const last = top + rows === height
    stream.push(lines, last)
    progress?.(Math.floor(((top + rows) / height) * 100))
    if (!last) await new Promise<void>((resolve) => setTimeout(resolve, 0))
  }
  parts.push(chunk('IEND', new Uint8Array()))
  return new Blob(parts, { type: 'image/png' })
}
