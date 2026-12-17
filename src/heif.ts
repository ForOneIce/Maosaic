export const imageAccept = 'image/jpeg,image/png,image/webp,image/heic,image/heif,.heic,.heif'

// HEIF shares the ISO BMFF container with AVIF and videos. Read whole brand
// entries only, ignoring the minor version and anything outside the ftyp box.
export function heifType(bytes: Uint8Array) {
  const tag = (i: number) => String.fromCharCode(...bytes.subarray(i, i + 4))
  if (bytes.length < 16 || tag(4) !== 'ftyp') return
  const size = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(0)
  if (size < 16 || size % 4 || size > bytes.length) return
  const brands = new Set([tag(8)])
  for (let i = 16; i < size; i += 4) brands.add(tag(i))
  if (brands.has('avif') || brands.has('avis')) return
  if (['hevc', 'hevx', 'hevm', 'hevs', 'msf1'].some((b) => brands.has(b)))
    throw Error('暂不支持 HEIF 序列，请先导出一张静态照片')
  if (['heic', 'heix', 'heim', 'heis'].some((b) => brands.has(b))) return 'image/heic'
  if (brands.has('mif1')) return 'image/heif'
}

// Only load the bundled decoder when native <img> decoding fails. Never use
// the original container as an export: it may also hold thumbnails or depth data.
export async function convertHeif(blob: Blob, custom: boolean) {
  const canvas = document.createElement('canvas')
  try {
    const reduced = await drawHeif(canvas, blob, custom)
    const converted = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob(
        (output) => (output ? resolve(output) : reject(Error('HEIC 转换失败，请先缩小照片'))),
        'image/png',
      ),
    )
    return { converted, reduced }
  } finally {
    canvas.width = canvas.height = 0
  }
}

async function drawHeif(canvas: HTMLCanvasElement, blob: Blob, custom: boolean) {
  let bitmap: ImageBitmap
  try {
    const { heicTo } = await import('heic-to/csp')
    bitmap = await heicTo({ blob, type: 'bitmap' })
  } catch {
    throw Error('无法解码这张 HEIC / HEIF，请试试从相册导出为 JPG')
  }
  try {
    const { width, height } = bitmap
    if (width * height > (custom ? 6_000_000 : 50_000_000) || Math.max(width, height) > 16384)
      throw Error('HEIC 图片尺寸过大，请先缩小尺寸')
    const scale = Math.min(1, 8192 / Math.max(width, height), Math.sqrt(16_000_000 / (width * height)))
    canvas.width = Math.max(1, Math.floor(width * scale))
    canvas.height = Math.max(1, Math.floor(height * scale))
    const ctx = canvas.getContext('2d')
    if (!ctx) throw Error('手机内存不足，请先缩小这张 HEIC 照片')
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
    return scale < 1
  } finally {
    bitmap.close()
  }
}
