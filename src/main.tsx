import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, CircleHelp, ImagePlus, LoaderCircle, ShieldCheck } from 'lucide-react'
import { Dialog } from './Dialog'
import { art } from './stickers'
import { openPhoto, type Photo } from './files'
import { imageAccept } from './heif'
import { Editor } from './Editor'
import homePaw from './home-paw.webp'
import sampleThumb from './sample-thumb.webp?inline'
import './style.css'

const help = [
  [
    '选一张照片',
    '支持静态 JPG、PNG、WebP 和 HEIC / HEIF，单张不超过 32 MB。HEIC 只处理静态画面，不保留实况视频和拍摄信息。',
  ],
  [
    '贴上猫塞克',
    '选好贴纸或纯色，在照片上点一下或拖出要保护的范围。移动选框、拉动手柄改变大小。放大后点小手可移动画布。自定义贴纸的透明部分会垫上白色。',
  ],
  [
    '处理长截图',
    '竖向长图会铺满画布宽度。拖动底部定位条浏览，或点小手切换到移动模式。导出时可上下滚动预览，检查每一处遮挡。',
  ],
  [
    '检查并保存',
    '虚线框里是完全遮住的区域，请把隐私内容完整框在里面。专业模式可设置要移除的拍摄信息。导出后检查预览，再下载或保存到相册。',
  ],
]
const privacy = [
  [
    '照片只在本机处理',
    '选中的照片、贴纸和拍摄信息不会上传。本站不接入第三方统计，不会把照片存入本地草稿。关闭页面前请先保存。',
  ],
  [
    '遮住的是原始像素',
    '打码区域用不透明底色覆盖后合并导出，没有可以撕下来的贴纸图层。画面里的倒影、背景和边缘也可能暴露信息，请仔细检查。',
  ],
  [
    '默认清理拍摄信息',
    '默认不保留原图的 EXIF、缩略图、XMP 和 IPTC。专业模式允许 JPEG 按项保留部分 EXIF。处理不会修改相册里的原图。',
  ],
]

const license = [
  [
    'CC BY-NC-SA 4.0',
    '除另有说明外，猫塞克的原创代码、文档和美术素材采用知识共享「署名—非商业性使用—相同方式共享」4.0 国际许可协议。',
  ],
  [
    '如何分享或改编？',
    '请注明「猫塞克 · ForOneIce」，附上原作和协议链接，并说明是否修改。商用需另行授权。分享改编作品时，请使用相同或协议允许的兼容许可。',
  ],
  [
    '你的照片呢？',
    '你的照片不会仅因使用猫塞克处理而自动适用本协议。第三方依赖、字体和示例照片仍适用各自的许可。',
  ],
]

const infoSections = { 使用指南: help, 隐私说明: privacy, 许可协议: license }

function Decorations() {
  return (
    <div className="decor" aria-hidden="true">
      {(['dog', 'cloud', 'ice', 'cat'] as const).map((k) => (
        <img
          key={k}
          className={`vinyl ${k}`}
          src={art(k, k === 'dog' || k === 'cat' ? 4.6 : undefined).src}
          alt=""
        />
      ))}
      <svg viewBox="0 0 1120 580" fill="none">
        <defs>
          <path
            id="twinkle"
            d="M0-18Q3-3 15 0Q3 3 0 18Q-3 3-15 0Q-3-3 0-18"
            strokeWidth="2.5"
            fill="#ffdf65"
            stroke="#eda54c"
          />
          <path
            id="love"
            d="M0 18C-40-2-9-27 0-11C13-27 35-1 0 18Z"
            fill="#ff98bc"
            stroke="#f475a3"
            strokeWidth="2.4"
          />
        </defs>
        <g strokeLinecap="round">
          <use href="#twinkle" transform="translate(171 48) rotate(12) scale(.84)" />
          <use href="#twinkle" transform="translate(142 68) scale(.42)" />
          <use href="#love" transform="translate(72 254) rotate(-22) scale(.75)" />
          <use href="#twinkle" transform="translate(252 359) rotate(9) scale(.78)" />
          <use href="#twinkle" transform="translate(233 334) scale(.41)" />
          <use href="#twinkle" transform="translate(1004 300) rotate(-9)" />
          <use href="#twinkle" transform="translate(1032 272) scale(.47)" />
          <use href="#love" transform="translate(920 367) rotate(16) scale(.62)" />
          <use href="#love" transform="translate(1050 74) rotate(16) scale(.53)" />
          <path
            d="M196 245c57 16 44 86 13 61s51-38 59 36M876 245c-20 56 65 66 47 25s-49 44-8 60"
            stroke="#efa5bf"
            strokeWidth="3"
            strokeDasharray="5 9"
          />
          <path d="M55 97l-13-11m28 0-5-15M1050 391l10-13m-3 29 19-5" stroke="#ff9fc2" strokeWidth="5" />
        </g>
      </svg>
    </div>
  )
}

function App() {
  const [photo, setPhoto] = useState<Photo>()
  const [busy, setBusy] = useState(false)
  const [info, setInfo] = useState<keyof typeof infoSections>()
  const [over, setOver] = useState(false)
  const [message, setMessage] = useState('')
  const input = useRef<HTMLInputElement>(null)
  const opening = useRef(false)
  useEffect(() => {
    if (message) {
      const timer = setTimeout(() => setMessage(''), 3800)
      return () => clearTimeout(timer)
    }
  }, [message])
  async function load(file?: File) {
    if (opening.current || photo || info) return
    opening.current = true
    setBusy(true)
    setMessage('')
    try {
      const blob = file || (await (await fetch('./sample.jpg')).blob())
      const result = await openPhoto(blob)
      history.pushState({ editing: true }, '')
      setPhoto(result)
    } catch (e) {
      setMessage(e instanceof Error ? e.message : '打开图片失败，请重试')
    } finally {
      setBusy(false)
      opening.current = false
    }
  }
  useEffect(() => {
    const paste = (e: ClipboardEvent) => {
      const f = e.clipboardData?.files[0]
      if (f) void load(f)
    }
    const prevent = (e: DragEvent) => e.preventDefault()
    window.addEventListener('dragover', prevent)
    window.addEventListener('drop', prevent)
    window.addEventListener('paste', paste)
    return () => {
      window.removeEventListener('paste', paste)
      window.removeEventListener('dragover', prevent)
      window.removeEventListener('drop', prevent)
    }
  }, [photo, info])

  if (photo)
    return (
      <Editor
        photo={photo}
        exit={() => {
          URL.revokeObjectURL(photo.src)
          setPhoto(undefined)
        }}
      />
    )
  return (
    <div className="home">
      <header className="nav">
        <div className="brand">
          <img src="./paw.svg" alt="" />
          猫塞克
        </div>
        <nav>
          <button onClick={() => setInfo('隐私说明')}>
            <ShieldCheck />
            隐私说明
          </button>
          <button onClick={() => setInfo('使用指南')}>
            <CircleHelp />
            使用指南
          </button>
        </nav>
      </header>
      <main className="landing">
        <h1>
          给照片打个<span>猫塞克</span>
          <svg
            viewBox="0 0 46 45"
            fill="none"
            stroke="currentColor"
            strokeLinecap="round"
            strokeWidth="5"
            aria-hidden="true"
          >
            <path d="M6 16L11 3m7 22 16-14m-9 26 14-3" />
          </svg>
        </h1>
        <p className="tagline">小猫守秘密，分享更安心。</p>
        <div className="upload-wrap">
          <Decorations />
          <div
            className={'upload' + (over ? ' over' : '')}
            onDragOver={(e) => {
              e.preventDefault()
              setOver(true)
            }}
            onDragLeave={(e) => {
              if (!e.currentTarget.contains(e.relatedTarget as Node)) setOver(false)
            }}
            onDrop={(e) => {
              e.preventDefault()
              setOver(false)
              const f = e.dataTransfer.files[0]
              if (f) void load(f)
            }}
            onClick={() => {
              if (!busy) input.current?.click()
            }}
          >
            <div className="upload-inner">
              <img
                className="mascot"
                src={homePaw}
                fetchPriority="high"
                alt="毛绒绒的小猫爪轻轻按住一封心形封口的信"
                draggable={false}
              />
              <button className="primary choose" disabled={busy}>
                {busy ? <LoaderCircle className="spin" /> : <ImagePlus />}
                {busy ? '正在打开' : over ? '松开图片' : '选择图片'}
              </button>
              <p className="formats">
                <span>或拖拽图片到这里 · </span>支持 JPG、PNG、WebP、HEIC / HEIF
              </p>
              <button
                className="sample"
                disabled={busy}
                onClick={(e) => {
                  e.stopPropagation()
                  void load()
                }}
              >
                <img src={sampleThumb} alt="" />
                试试示例图 <ArrowRight />
              </button>
            </div>
          </div>
        </div>
        <p className="trust">
          <ShieldCheck />
          仅在本机处理，图片不会上传
        </p>
        <input
          hidden
          ref={input}
          type="file"
          accept={imageAccept}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) void load(file)
            e.target.value = ''
          }}
        />
      </main>
      <footer className="license-footer">
        <span>© 猫塞克 · ForOneIce</span>
        <button aria-haspopup="dialog" onClick={() => setInfo('许可协议')}>
          CC BY-NC-SA 4.0
        </button>
      </footer>
      {info && (
        <Dialog title={info} close={() => setInfo(undefined)}>
          {infoSections[info].map(([label, text]) => (
            <div className="explain" key={label}>
              <h3>{label}</h3>
              <p>{text}</p>
            </div>
          ))}
          {info === '许可协议' && (
            <a
              className="secondary wide"
              href="https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh-hans"
              target="_blank"
              rel="license noopener noreferrer"
            >
              查看官方中文说明 <ArrowRight />
            </a>
          )}
        </Dialog>
      )}
      {message && (
        <div role="alert" className="toast">
          {message}
        </div>
      )}
    </div>
  )
}

createRoot(document.getElementById('root')!).render(<App />)
