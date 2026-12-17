import { cleanJpeg, exportWithMetadata, readMetadata } from './metadata'
import { convertHeif, heifType } from './heif'
import { art, aspect, type Sticker } from './stickers'

export type Photo = Awaited<ReturnType<typeof openPhoto>>
export type Mask = {
  id: number
  x: number
  y: number
  w: number
  h: number
  kind: Sticker | 'solid' | 'custom'
  color: string
  custom?: HTMLImageElement
}

export async function decode(src: string) {
  const image = new Image()
  image.src = src
  await image.decode()
  return image
}

export async function localImage(file: Blob, custom = false) {
  if (!file.size || file.size > (custom ? 8 : 32) * 1024 * 1024)
    throw Error(`请选择 ${custom ? 8 : 32} MB 以内的有效图片`)
  const sig = new Uint8Array(await file.slice(0, 4096).arrayBuffer())
  const text = String.fromCharCode(...sig.subarray(0, 12))
  const heif = heifType(sig)
  const type = text.startsWith('\xff\xd8\xff')
    ? 'image/jpeg'
    : text.startsWith('\x89PNG\r\n\x1a\n')
      ? 'image/png'
      : text.startsWith('RIFF') && text.slice(8) === 'WEBP'
        ? 'image/webp'
        : heif
  if (!type) throw Error('请使用 JPG、PNG、WebP 或 HEIC / HEIF 静态图片')
  const blob = file.slice(0, file.size, type)
  let src = URL.createObjectURL(blob)
  let reduced = false
  try {
    let image: HTMLImageElement
    try {
      image = await decode(src)
    } catch (error) {
      if (!heif) throw error
      URL.revokeObjectURL(src)
      src = ''
      const conversion = await convertHeif(blob, custom)
      reduced = conversion.reduced
      src = URL.createObjectURL(conversion.converted)
      image = await decode(src)
    }
    const width = image.naturalWidth,
      height = image.naturalHeight
    if (!width || !height) throw Error('图片尺寸无效')
    const maxSide = !custom && isLongImage({ width, height }) ? 32767 : 16384
    if (width * height > (custom ? 6000000 : 50000000) || Math.max(width, height) > maxSide)
      throw Error('图片尺寸过大，请先缩小尺寸')
    // Reject animation: a different frame at export could expose a moving subject.
    if (type === 'image/png' || type === 'image/webp') {
      const bytes = new Uint8Array(await (type === 'image/png' ? blob : blob.slice(0, 21)).arrayBuffer())
      if (type === 'image/webp' ? textAt(bytes, 12) === 'VP8X' && bytes[20] & 2 : animatedPng(bytes)) {
        throw Error('暂不支持动图，请先转为静态图片')
      }
    }
    return { blob, image, width, height, src, heif: !!heif, reduced }
  } catch (e) {
    if (src) URL.revokeObjectURL(src)
    throw e instanceof DOMException ? Error('图片无法解码，请换一张试试') : e
  }
}
function textAt(bytes: Uint8Array, i: number) {
  return String.fromCharCode(...bytes.subarray(i, i + 4))
}
function animatedPng(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer)
  for (let i = 8; i + 8 <= bytes.length; i += 12 + view.getUint32(i)) {
    const name = textAt(bytes, i + 4)
    if (name === 'IDAT') break
    if (name === 'acTL') return true
  }
  return false
}

export async function openPhoto(file: Blob) {
  const photo = await localImage(file)
  try {
    const meta = photo.heif ? { items: [] } : await readMetadata(photo.blob)
    return { ...photo, meta }
  } catch {
    URL.revokeObjectURL(photo.src)
    throw Error('读取照片信息失败，请尝试其他图片')
  }
}

export function layer(m: Pick<Mask, 'kind' | 'color' | 'custom' | 'w' | 'h'>) {
  if (m.kind === 'solid' || m.kind === 'custom') {
    return {
      background: m.kind === 'solid' ? m.color : '#ffffff',
      src: m.custom?.src,
      pieces: [{ left: 0, top: 0, width: 1, height: 1 }],
    }
  }
  const ratio = m.w / m.h
  const a = art(m.kind, ratio)
  if (m.kind !== 'fluffyPaw') return { ...a, pieces: [a] }

  // Share the same row/column layout in the editor and the exported image.
  const stretch = ratio / aspect(m.kind)
  const cols = Math.min(16, Math.max(1, Math.round(stretch)))
  const rows = Math.min(16, Math.max(1, Math.round(1 / stretch)))
  const pieces = Array.from({ length: cols * rows }, (_, i) => ({
    left: ((i % cols) + a.left) / cols,
    top: (Math.floor(i / cols) + a.top) / rows,
    width: a.width / cols,
    height: a.height / rows,
  }))
  return { ...a, pieces }
}

export const isLongImage = ({ width, height }: { width: number; height: number }) => height >= width * 3

const canvasScale = ({ width, height }: Photo) =>
  Math.min(1, 8192 / Math.max(width, height), Math.sqrt(16_000_000 / (width * height)))

export const outputScale = (photo: Photo, keepExif = false) =>
  isLongImage(photo) && !keepExif ? 1 : canvasScale(photo)

type ExportOptions = {
  keepExif?: boolean
  progress?: (percent: number) => void
  signal?: AbortSignal
}

export async function flatten(photo: Photo, masks: Mask[], options: ExportOptions = {}) {
  const canvas = document.createElement('canvas')
  const tiled = isLongImage(photo) && !options.keepExif
  const scale = outputScale(photo, options.keepExif)
  canvas.width = Math.max(1, Math.floor(photo.width * scale))
  const height = Math.max(1, Math.floor(photo.height * scale))
  canvas.height = tiled ? Math.min(height, 1024, Math.floor(524288 / canvas.width)) : height
  // Use the actual integer output dimensions, including on non-square downscales.
  const scaleX = canvas.width / photo.width
  const scaleY = height / photo.height
  const ctx = canvas.getContext('2d', { willReadFrequently: tiled })
  if (!ctx) throw Error('内存不足，请尝试较小的图片')
  try {
    const layers: (Pick<Mask, 'x' | 'y' | 'w' | 'h'> & {
      a: ReturnType<typeof layer>
      image?: HTMLImageElement
    })[] = []
    for (const m of masks) {
      const a = layer(m)
      const image = a.src ? m.custom || (await decode(a.src)) : undefined
      layers.push({ a, image, x: m.x * scaleX, y: m.y * scaleY, w: m.w * scaleX, h: m.h * scaleY })
    }
    const paint = (top: number, rows: number) => {
      if (tiled) {
        ctx.clearRect(0, 0, canvas.width, rows)
        ctx.drawImage(photo.image, 0, top, canvas.width, rows, 0, 0, canvas.width, rows)
      } else {
        ctx.drawImage(photo.image, 0, 0, canvas.width, rows)
      }
      for (const { a, image, x, y, w, h } of layers) {
        const localY = y - top
        if (localY < rows && localY + h > 0) {
          ctx.fillStyle = a.background
          ctx.fillRect(
            Math.floor(x),
            Math.floor(localY),
            Math.ceil(x + w) - Math.floor(x),
            Math.ceil(localY + h) - Math.floor(localY),
          )
        }
        // Artwork can extend into a strip even when the protected box does not.
        if (!image) continue
        for (const part of a.pieces) {
          const artTop = localY + part.top * h
          if (artTop >= rows || artTop + part.height * h <= 0) continue
          ctx.drawImage(image, x + part.left * w, artTop, part.width * w, part.height * h)
        }
      }
      if (ctx.isContextLost?.()) throw Error('画布内存不足，请重试')
    }
    if (tiled) {
      const { encodeLongPng } = await import('./long-png')
      return await encodeLongPng(
        canvas.width,
        height,
        canvas.height,
        (top, rows) => {
          paint(top, rows)
          return ctx.getImageData(0, 0, canvas.width, rows).data
        },
        options.progress,
        options.signal,
      )
    }
    paint(0, height)
    const type = photo.heif || photo.blob.type === 'image/jpeg' ? 'image/jpeg' : 'image/png'
    return await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (blob) => (blob ? resolve(blob) : reject(Error('导出失败，请尝试较小的图片'))),
        type,
        0.98,
      ),
    )
  } finally {
    canvas.width = canvas.height = 0
  }
}

export async function exportPhoto(
  photo: Photo,
  masks: Mask[],
  remove: string[],
  options: Omit<ExportOptions, 'keepExif'> = {},
) {
  if (!masks.length && photo.blob.type === 'image/jpeg') {
    try {
      return { blob: await cleanJpeg(photo.blob, photo.meta, remove), scale: 1 }
    } catch {
      // The browser must render the correct orientation or color space first.
    }
  }
  const keepExif = photo.meta.items.some(({ id }) => !remove.includes(id))
  const encoded = await flatten(photo, masks, { ...options, keepExif })
  // The strip encoder already emits only IHDR/IDAT/IEND. Avoid copying a large PNG twice.
  const blob =
    isLongImage(photo) && !keepExif ? encoded : await exportWithMetadata(encoded, photo.meta, remove)
  return { blob, scale: outputScale(photo, keepExif) }
}
