declare module 'piexifjs' {
  type Value = string | number | number[] | number[][]
  type Directory = Record<number, Value>
  interface Exif {
    '0th': Directory
    Exif: Directory
    GPS: Directory
    Interop: Directory
    '1st': Directory
    thumbnail: string | null
  }
  const piexif: {
    dump(data: Partial<Exif>): string
    load(binary: string): Exif
    insert(exif: string, jpeg: string): string
  }
  export default piexif
}
