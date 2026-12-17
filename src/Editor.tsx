import { useEffect, useRef, useState } from 'react'
import {
  ArrowLeft,
  Check,
  Download,
  ImagePlus,
  LoaderCircle,
  Palette,
  Redo2,
  ShieldCheck,
  SlidersHorizontal,
  Sticker,
  Trash2,
  Undo2,
} from 'lucide-react'
import { Dialog } from './Dialog'
import { exportPhoto, isLongImage, localImage, outputScale, type Mask, type Photo } from './files'
import { imageAccept } from './heif'
import type { MetaItem } from './metadata'
import { art, names, stickerGroups, stickers, type Sticker as Kind } from './stickers'
import { Stage } from './Stage'

const presets = [
  { title: '基础', description: '移除位置、作者与其他标识', groups: ['location', 'author', 'other'] },
  {
    title: '分享',
    description: '只保留光圈、感光度等拍摄参数',
    groups: ['location', 'author', 'other', 'device', 'time'],
  },
  {
    title: '严格',
    description: '移除所有可选信息（默认）',
    groups: ['location', 'author', 'other', 'device', 'time', 'camera'],
  },
]
function Pro({ photo, remove, apply }: { photo: Photo; remove: string[]; apply: (ids: string[]) => void }) {
  const { items } = photo.meta
  const [ids, setIds] = useState(remove)
  const [mode, setMode] = useState(() =>
    presets.reduce(
      (current, p, i) =>
        items.every((m) => p.groups.includes(m.group) === remove.includes(m.id)) ? i : current,
      -1,
    ),
  )
  const jpg = photo.blob.type === 'image/jpeg'
  const toggle = (m: MetaItem) => {
    setIds(ids.includes(m.id) ? ids.filter((id) => id !== m.id) : [...ids, m.id])
    setMode(-1)
  }
  return (
    <>
      {jpg ? (
        <>
          <h3>隐私保护等级</h3>
          <div className="presets">
            {presets.map((p, i) => (
              <button
                key={p.title}
                aria-pressed={i === mode}
                onClick={() => {
                  setMode(i)
                  setIds(items.filter((m) => p.groups.includes(m.group)).map((m) => m.id))
                }}
              >
                {p.title}
              </button>
            ))}
          </div>
          <p>{presets[mode]?.description || '自定义 · 未勾选的信息将随照片保留'}</p>
          {isLongImage(photo) && ids.length < items.length && outputScale(photo, true) < 1 && (
            <p>保留拍摄信息时，重绘的长图会缩小为 JPG。选「严格」可原尺寸分块导出。</p>
          )}
        </>
      ) : (
        <p>
          {photo.heif
            ? 'HEIC / HEIF 只导出静态画面，不保留附带视频、深度图或拍摄信息。'
            : 'PNG 和 WebP 会转为静态 PNG 并清理全部拍摄信息。'}
          仅 JPEG 支持逐项保留。
        </p>
      )}
      <h3 className="meta-title">
        勾选要移除的元信息 · {ids.length}/{items.length}
      </h3>
      {!items.length && !photo.heif && <p>未检测到可列出的 EXIF 数据。</p>}
      {items.map((m) => (
        <label key={m.id} className="meta-row">
          <input type="checkbox" checked={ids.includes(m.id)} disabled={!jpg} onChange={() => toggle(m)} />
          <span>
            {m.label}
            <small>{m.value}</small>
          </span>
        </label>
      ))}
      <p className="meta-note">
        原图缩略图、XMP、IPTC 及未列出的附加信息始终移除。请注意，画面本身也可能暴露位置。
      </p>
      <button className="primary wide" onClick={() => apply(ids)}>
        应用设置
      </button>
    </>
  )
}

const swatches = ['#25202a', '#ffffff', '#ff92b5', '#ffbd91', '#ffe477', '#9cdcb3', '#90ceff', '#c1a5ff']
const tools = [
  ['贴纸', Sticker],
  ['纯色', Palette],
  ['自定义', ImagePlus],
] as const
type Tool = Pick<Mask, 'kind' | 'color' | 'custom'>
type Modal = '专业模式' | '放弃编辑？' | '导出预览' | '正在导出' | '提示'
type Result = { url: string; name: string; description: string }

export function Editor({ photo, exit }: { photo: Photo; exit: () => void }) {
  const [tool, setTool] = useState<Tool>({ kind: 'dog', color: swatches[0] })
  const [tab, setTab] = useState(0)
  const [category, setCategory] = useState('全部')
  const [thumbnails] = useState(() => new Map(names.map((name) => [name, art(name).src])))
  const [selected, select] = useState<number>()
  const [historyList, setHistory] = useState<Mask[][]>([[]])
  const [index, setIndex] = useState(0)
  const masks = historyList[index]
  const [modal, setModal] = useState<Modal>()
  const [error, setError] = useState('')
  const [remove, setRemove] = useState(() => photo.meta.items.map((m) => m.id))
  const [saved, setSaved] = useState<{ masks: Mask[]; remove: string[] }>()
  const [result, setResult] = useState<Result>()
  const [progress, setProgress] = useState<number>()
  const exporting = useRef<AbortController | null>(null)
  const long = isLongImage(photo)
  const input = useRef<HTMLInputElement>(null)
  const [customs, setCustoms] = useState<HTMLImageElement[]>([])
  const urls = useRef(new Set<string>())
  const leaving = useRef(false)
  const customBusy = useRef(false)
  const kept = photo.meta.items.length - remove.length
  const dirty = saved
    ? masks !== saved.masks || remove !== saved.remove
    : historyList.length > 1 || customs.length > 0 || kept > 0
  const busy = modal === '正在导出'
  function leave() {
    leaving.current = true
    if (history.state?.editing) history.back()
    exit()
  }
  function close() {
    if (!busy) setModal(undefined)
  }
  function fail(e: unknown) {
    setError(e instanceof Error ? e.message : '操作失败，请重试')
    setModal('提示')
  }
  function commit(next: Mask[]) {
    const list = [...historyList.slice(0, index + 1), next].slice(-80)
    setHistory(list)
    setIndex(list.length - 1)
  }
  function step(n: number) {
    select(undefined)
    setIndex((i) => Math.max(0, Math.min(historyList.length - 1, i + n)))
  }
  function erase() {
    commit(masks.filter((m) => m.id !== selected))
    select(undefined)
  }
  useEffect(() => {
    const activeUrls = urls.current
    return () => {
      exporting.current?.abort()
      for (const url of activeUrls) URL.revokeObjectURL(url)
    }
  }, [])
  useEffect(() => {
    function unload(e: BeforeUnloadEvent) {
      if (!leaving.current) {
        e.preventDefault()
        e.returnValue = true
      }
    }
    function back() {
      if (leaving.current) return
      if (!modal && !dirty) {
        exit()
        return
      }
      history.pushState({ editing: true }, '')
      if (modal) close()
      else setModal('放弃编辑？')
    }
    function key(e: KeyboardEvent) {
      if (modal) return
      if (e.key === 'Escape') select(undefined)
      if ((e.key === 'Backspace' || e.key === 'Delete') && selected) {
        e.preventDefault()
        erase()
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
        e.preventDefault()
        step(e.shiftKey ? 1 : -1)
      }
    }
    if (dirty) window.addEventListener('beforeunload', unload)
    window.addEventListener('popstate', back)
    window.addEventListener('keydown', key)
    return () => {
      window.removeEventListener('beforeunload', unload)
      window.removeEventListener('popstate', back)
      window.removeEventListener('keydown', key)
    }
  })
  function choose(kind: Kind | 'solid' | 'custom', color = tool.color, custom?: HTMLImageElement) {
    select(undefined)
    setTool({ kind, color, custom })
  }
  async function addCustom(file: File) {
    if (customBusy.current) return
    if (customs.length >= 10) {
      fail(Error('每张照片最多导入 10 款贴纸'))
      return
    }
    customBusy.current = true
    try {
      const { image, src } = await localImage(file, true)
      if (!input.current) {
        URL.revokeObjectURL(src)
        return
      }
      urls.current.add(src)
      setCustoms([...customs, image])
      setTab(2)
      choose('custom', tool.color, image)
    } catch (e) {
      fail(e)
    } finally {
      customBusy.current = false
    }
  }
  async function prepare() {
    if (exporting.current) return
    const controller = new AbortController()
    exporting.current = controller
    setProgress(undefined)
    setModal('正在导出')
    try {
      const { blob, scale } = await exportPhoto(photo, masks, remove, {
        progress: setProgress,
        signal: controller.signal,
      })
      if (!input.current) return
      if (result) {
        URL.revokeObjectURL(result.url)
        urls.current.delete(result.url)
      }
      const url = URL.createObjectURL(blob)
      urls.current.add(url)
      const ext = blob.type === 'image/jpeg' ? 'jpg' : 'png'
      setResult({
        url,
        name: `maosaike-${Date.now()}.${ext}`,
        description: `${ext.toUpperCase()} · ${Math.max(1, Math.floor(photo.width * scale))} × ${Math.max(1, Math.floor(photo.height * scale))} px${scale < 1 || photo.reduced ? '（为适配设备已缩小）' : ''}`,
      })
      setModal('导出预览')
    } catch (e) {
      if (controller.signal.aborted) setModal(undefined)
      else fail(e)
    } finally {
      exporting.current = null
    }
  }
  return (
    <main className="editor">
      <header className="editor-bar">
        <button onClick={() => (dirty ? setModal('放弃编辑？') : leave())}>
          <ArrowLeft />
          返回
        </button>
        <div>
          <button className="icon" disabled={!index} aria-label="撤销" onClick={() => step(-1)}>
            <Undo2 />
          </button>
          <button
            className="icon"
            disabled={index === historyList.length - 1}
            aria-label="重做"
            onClick={() => step(1)}
          >
            <Redo2 />
          </button>
          <button className="icon" disabled={!selected} aria-label="删除选中遮挡" onClick={erase}>
            <Trash2 />
          </button>
        </div>
        <button className="primary export" onClick={prepare}>
          <Download />
          导出
        </button>
      </header>
      <Stage photo={photo} masks={masks} selected={selected} select={select} commit={commit} tool={tool} />
      <aside>
        <div className="tabs">
          {tools.map(([title, Icon], i) => (
            <button
              key={title}
              aria-pressed={i === tab}
              onClick={() => {
                if (i === 2 && !customs.length) {
                  input.current?.click()
                  return
                }
                setTab(i)
                if (i === 0)
                  choose(
                    tool.kind === 'custom' || tool.kind === 'solid' ? stickerGroups[category][0] : tool.kind,
                  )
                if (i === 1) choose('solid')
                if (i === 2) choose('custom', tool.color, customs[0])
              }}
            >
              <Icon />
              {title}
            </button>
          ))}
          <button onClick={() => setModal('专业模式')}>
            <SlidersHorizontal />
            专业模式
          </button>
        </div>
        {tab === 0 && (
          <div className="sticker-groups" role="group" aria-label="贴纸分类">
            {Object.entries(stickerGroups).map(([group, items]) => (
              <button
                key={group}
                aria-pressed={category === group}
                onClick={() => {
                  if (group === category) return
                  setCategory(group)
                  choose(items[0])
                }}
              >
                {group}
              </button>
            ))}
          </div>
        )}
        <div className="tool-list" key={`${tab}-${category}`}>
          {tab === 0 &&
            stickerGroups[category].map((name) => (
              <button key={name} aria-pressed={tool.kind === name} onClick={() => choose(name)}>
                <img src={thumbnails.get(name)} alt="" />
                {stickers[name]}
              </button>
            ))}
          {tab === 1 && (
            <div className="colors">
              {swatches.map((c, i) => (
                <button
                  key={c}
                  aria-label={['黑色', '白色', '粉色', '橙色', '黄色', '绿色', '蓝色', '紫色'][i]}
                  style={{ background: c }}
                  aria-pressed={tool.color === c}
                  onClick={() => choose('solid', c)}
                />
              ))}
              <label>
                <Palette />
                自选色
                <input
                  type="color"
                  aria-label="自选色"
                  value={tool.color}
                  onChange={(e) => choose('solid', e.target.value)}
                />
              </label>
            </div>
          )}
          {tab === 2 && (
            <>
              <button onClick={() => input.current?.click()}>
                <ImagePlus />
                导入贴纸
              </button>
              {customs.map((img, i) => (
                <button
                  key={img.src}
                  aria-pressed={tool.custom === img}
                  onClick={() => choose('custom', tool.color, img)}
                >
                  <img src={img.src} alt="" />
                  贴纸 {i + 1}
                </button>
              ))}
            </>
          )}
        </div>
        <input
          type="file"
          ref={input}
          hidden
          accept={imageAccept}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void addCustom(file)
            e.target.value = ''
          }}
        />
        <p className="tip">
          {selected
            ? '拖动移动，拉手柄缩放 · 虚线框内完全遮挡'
            : tab === 2
              ? '点击或拖动添加贴纸，透明部分会填白'
              : '在照片上点一下，或拖出要遮挡的区域'}
        </p>
        <button className="privacy-status" onClick={() => setModal('专业模式')}>
          <ShieldCheck />
          {kept ? `将保留 ${kept} 项拍摄信息` : '导出时清理拍摄信息'}
        </button>
      </aside>
      {modal && (
        <Dialog title={modal} close={close} locked={busy}>
          {modal === '专业模式' && (
            <Pro
              photo={photo}
              remove={remove}
              apply={(ids) => {
                setRemove(ids)
                close()
              }}
            />
          )}
          {modal === '放弃编辑？' && (
            <>
              <p>当前修改还没保存，离开后无法找回。</p>
              <button className="primary wide" onClick={close}>
                继续编辑
              </button>
              <button className="secondary wide" onClick={leave}>
                放弃并返回
              </button>
            </>
          )}
          {busy && (
            <>
              <p role="status">
                <LoaderCircle className="spin" />
                {progress === undefined ? '正在合并遮挡并清理照片信息…' : `正在分块导出长图 · ${progress}%`}
              </p>
              {progress !== undefined && (
                <button className="secondary wide" onClick={() => exporting.current?.abort()}>
                  取消导出，继续编辑
                </button>
              )}
            </>
          )}
          {modal === '导出预览' && result && (
            <>
              <div className={long ? 'long-preview' : undefined}>
                <img className="preview" src={result.url} alt="导出结果" />
              </div>
              <p>{result.description}</p>
              {long && <p>上下滑动预览，检查长图的每一处遮挡。</p>}
              {photo.heif && <p>已将 HEIC / HEIF 转为静态图片。</p>}
              <p>
                {kept ? `注意：保留了 ${kept} 项拍摄信息。` : '已清理拍摄信息。'}
                请确认隐私已遮好，手机也可长按预览保存。
              </p>
              <a
                className="primary wide"
                href={result.url}
                download={result.name}
                onClick={() => setSaved({ masks, remove })}
              >
                <Download />
                下载图片
              </a>
              <button className="secondary wide" onClick={close}>
                <Check />
                返回编辑
              </button>
            </>
          )}
          {modal === '提示' && <p role="alert">{error}</p>}
        </Dialog>
      )}
    </main>
  )
}
