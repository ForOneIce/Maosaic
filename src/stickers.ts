import fluffyPaw from './fluffy-paw.webp'
import { stretchArt, stretchPack, type StretchName } from './stretchStickers'

const additions = Object.keys(stretchPack) as StretchName[]
export const stickers = {
  dog: '腊肠狗',
  fluffyPaw: '绒绒肉垫',
  ...(Object.fromEntries(additions.map((name) => [name, stretchPack[name].label])) as Record<
    StretchName,
    string
  >),
  cloud: '棉花云',
  cat: '懒腰猫',
  ice: '雪糕山',
  sunset: '火烧云',
  scarf: '针织围巾',
  sheep: '小羊群',
  bubble: '彩泡泡',
  ramen: '拉面碗',
  cube: '冰方块',
  snow: '小雪花',
  paw: '猫爪爪',
  grass: '小草丛',
  pencil: '彩铅涂鸦',
  branch: '小树枝',
}
export type Sticker = keyof typeof stickers
export const names = Object.keys(stickers) as Sticker[]
export const stickerGroups: Record<string, Sticker[]> = {
  全部: names,
  萌宠: ['giraffe', 'tracks', 'snake', 'dog', 'fluffyPaw', 'cat', 'sheep', 'paw'],
  美食: ['pizza', 'marshmallow', 'toast', 'ice', 'ramen', 'cube'],
  自然: ['meteor', 'petals', 'sakura', 'maple', 'cloud', 'sunset', 'snow', 'grass', 'branch'],
  趣玩: ['yarn', 'candle', 'balloon', 'mahjong', 'bricks', 'scarf', 'bubble', 'pencil'],
}

function isStretchName(name: Sticker): name is StretchName {
  return name in stretchPack
}

export function aspect(name: Sticker) {
  if (isStretchName(name)) return stretchPack[name].ratio
  if (name === 'fluffyPaw') return 880 / 932
  if (name === 'ice') return 0.8
  if (['paw', 'cube', 'snow', 'ramen'].includes(name)) return 1.2
  return name === 'cloud' ? 2 : 3.5
}

const ink = '#653944'
const repeat = (n: number, f: (i: number) => string) => Array.from({ length: n }, (_, i) => f(i)).join('')
const circle = (x: number, y: number, r: number, c: string) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`
const path = (d: string, c = 'none', stroke = '') =>
  `<path d="${d}" fill="${c}" ${stroke && `stroke="${stroke}"`}/>`
const at = (x: number, y: number, g: string, s = 1) =>
  `<g transform="translate(${x},${y}) scale(${s})">${g}</g>`
const face = `<g stroke="${ink}" stroke-width="3">
  <path d="M-15 0v2m30-2v2" stroke-width="5"/><path d="M-4 5q4 6 8 0" fill="none"/>
  <path d="M-23 7h3m40 0h3" stroke="#ff98ab" stroke-width="6"/></g>`
const star = path('M0-11L3-4L11-3L5 3L7 10L0 6L-7 10L-5 3L-11-3L-3-4Z', '#ffdd56', '#eaa035')

function animal(w: number, dog: boolean) {
  const c = dog ? '#df884c' : '#ffbf6b'
  const end = w - 54
  const body = `M43 39Q${w / 2} 40 ${end} 38Q${w - 18} 33 ${w - 23} 66L${w - 19} 88Q${w - 27} 97 ${w - 39} 89L${w - 46} 77H63L53 91Q34 96 35 86L42 72Z`
  return `<g stroke="${dog ? '#653629' : '#713e38'}" stroke-width="3.5">
    ${at(
      end,
      0,
      dog
        ? path('M22 47Q41 46 43 29Q51 39 43 49Q36 58 28 56', c)
        : path('M21 47C54 23 32 2 23 12Q18 20 31 20Q34 34 14 36', c),
    )}
    ${path(`M68 70L70 86Q70 96 56 90L50 72M${end} 70v17q-3 10-15 2l-3-19`, dog ? '#bc6338' : '#ee9244')}
    ${path(body, c)}
    ${
      dog
        ? `<path d="M73 47h${w - 128}" stroke="#ffbd76" stroke-width="4"/>`
        : `<path d="M64 75Q68 60 90 61H${end - 8}L${end} 75" fill="#fff7dd" stroke="none"/>
      <path d="M86 41q6 29 13 0m11 0q6 22 12 0M${end - 14} 41q7 19 12-1" fill="#ef8744" stroke="none"/>`
    }
    ${
      dog
        ? `
    ${path('M48 48Q74 34 75 47L72 73Q60 82 47 69Z', '#ff5369')}
    ${circle(71, 73, 6, '#ffdf67')}
    ${path('M14 40Q20 8 47 13Q70 13 70 43Q70 69 42 69Q7 70 8 51Q7 44 14 40Z', c)}
    ${path('M53 23Q73 3 83 39Q89 63 74 66Q51 71 52 45Z', '#984930')}
    ${path('M60 30q6-9 11 0', 'none', '#c67349')}
    ${path('M11 46Q31 39 34 54L32 65Q11 64 11 46Z', '#ffe5b4', 'none')}
    ${path('M31 56Q37 74 42 60L41 55Z', '#ff8596')}
    ${path('M12 53Q17 62 25 54Q34 60 41 54')}
    <g stroke="none">${circle(14, 46, 6, '#482829')}${circle(32, 37, 4, '#482829')}${circle(43, 47, 5, '#ff9689')}${circle(12, 44, 1.7, 'white')}</g>`
        : `${path('M14 53Q8 20 29 36Q41 30 55 36Q79 18 73 53C92 98 0 99 14 53Z', c)}
    ${path('M18 48L18 38L26 42M61 41L69 36L68 48', '#ff8792', 'none')}
    ${path('M37 35l3 8l3-8m5 0l2 8l4-8', '#ef8744', '#ef8744')}
    ${path('M13 61L4 58m9 10-8 2m65-9 10-2m-9 9 9 2M23 57q5-6 10 0m17 0q5-6 10 0M36 63q3 6 6 0q4 6 7 0')}
    <path stroke="#ff948a" stroke-width="5" d="M21 65h4m34 0h4"/>
    ${path('M30 80Q20 93 33 93H49Q56 91 57 82M67 83Q58 94 77 93H89Q97 90 96 84', '#fff6df')}`
    }
  </g>`
}

function cloud(w: number, sunset: boolean) {
  const color = sunset ? '#f47b70' : '#6299e8'
  const fill = sunset ? '#ffb18d' : '#fffefd'
  const n = Math.max(1, Math.round((w - 75) / 40))
  const shape =
    `M31 87C-1 87 0 43 29 43Q31 21 49 32` +
    repeat(n, (i) => `q${(w - 86) / n / 2} ${i % 2 ? -24 : -42} ${(w - 86) / n} 0`) +
    `Q${w - 18} 31 ${w - 18} 50C${w + 2} 61 ${w - 6} 87 ${w - 31} 87Z`
  return `<g stroke="${color}" stroke-width="3.5">${path(shape, fill)}
    <path d="M20 71q5 10 18 8H${w - 30}" stroke="${sunset ? '#ff9281' : '#deeeff'}" stroke-width="7" fill="none"/>
    ${at(w / 2, 56, face, 1.2)}${at(w - 24, 32, star, 0.88)}
    ${at(21, 28, star, 0.6)}</g>`
}

const candy = ['#fc9fc2', '#b4ebe0', '#ffda87', '#c4b0fb', '#9ddafa']
function ice(h: number) {
  const n = Math.max(2, Math.round(h / 48))
  const step = (h - 88) / (n - 1)
  return `<g stroke="${ink}" stroke-width="3.2">
    ${at(
      50,
      h - 42,
      `${path('M-28 0L-4 36Q0 41 5 36L28 0Z', '#ffcb7a')}
    ${path('M-14 4L5 29M0 4l12 15M14 4L-5 29M0 4l-12 15', 'none', '#dd8948')}`,
    )}
    ${repeat(n, (i) =>
      at(
        50,
        h - 51 - i * step,
        `
      ${path('M-36 5Q-42-34 0-36Q36-35 36 4C53 18 29 28 24 16Q13 24 3 17Q-6 30-17 17Q-44 26-36 5Z', candy[(n - i - 1) % 5])}
      ${at(0, -5, face, 0.86)}
      ${path('M-24-19l4-4m15-5 5 2m14 2 4 4', 'none', '#fffdf5')}`,
      ),
    )}
    ${path('M51 13Q53 2 63 4', 'none', '#629c62')}${circle(48, 15, 10, '#ff607d')}${circle(45, 12, 2, 'white').replace('/>', ' stroke="none"/>')}
  </g>`
}

function pattern(name: Sticker, w: number) {
  const n = Math.max(1, Math.round((w - 18) / 68))
  const size = (w - 18) / n
  const row = (f: (i: number) => string) =>
    repeat(n, (i) => at(9 + size * (i + 0.5), 50, f(i), Math.min(1.16, size / 58)))
  switch (name) {
    case 'scarf':
      return `<rect x="19" y="21" width="${w - 38}" height="56" rx="11" fill="#ff658d"/>
      <path stroke="#ffdaaf" stroke-width="6" d="${repeat(Math.floor((w - 50) / 12), (i) => `M${31 + i * 12} 26l5 6-5 6 5 6-5 6 5 6-5 6 5 7`)}"/>
      ${repeat(5, (i) => path(`M18 ${30 + i * 10}l-12-3M${w - 18} ${30 + i * 10}l12 3`, 'none', '#cb477b'))}`
    case 'sheep':
      return row(
        (i) => `<g transform="rotate(${i % 2 ? 7 : -7})">
      ${path('M-13 20v14M13 20v14')}
      ${path('M-24 12Q-43 3-30-9Q-34-27-17-25Q-5-41 8-30Q25-37 27-17Q43-5 31 8Q38 28 17 25Q4 37-7 28Q-28 35-24 12Z', '#fffdf2')}
      ${path('M-18-5Q-37-18-28 0L-15 5M18-5Q37-18 28 0L15 5', '#c79472')}
      ${circle(0, 2, 18, '#f3cea5')}${at(0, 0, face, 0.57)}</g>`,
      )
    case 'ramen':
      return `
      ${path(`M${w / 2} 37l47-32m-31 32 40-22`)}
      ${path(`M5 38Q${w / 2} 7 ${w - 5} 38Z`, '#f6ae60')}
      ${circle(w * 0.4, 29, 17, 'white')}${circle(w * 0.4, 29, 8, '#ffbb4e')}
      ${path(`M5 38H${w - 5}Q${w - 9} 76 ${w * 0.67} 85H${w * 0.33}Q9 76 5 38Z`, '#ff997f')}
      ${path(`M13 46H${w - 13}`, 'none', 'white')}${at(w / 2, 59, face)}`
    case 'pencil':
      return `<path d="${repeat(Math.floor((w - 30) / 10), (i) => `M${12 + i * 10} 77l18 -54`)}" stroke="#bb90ee" stroke-width="14"/>
      <path d="M19 72l19-51M${w - 43} 78l17-47" stroke="#ddbcff" stroke-width="4"/>`
    case 'grass':
      return (
        path(
          `M7 78Q0 28 22 49${repeat(n, (i) => `Q${((i + 0.32) * (w - 43)) / n + 22} 1 ${22 + ((i + 0.64) * (w - 43)) / n} 49T${22 + ((i + 1) * (w - 43)) / n} 49`)}Q${w} 26 ${w - 7} 78Z`,
          '#9ada89',
          '#458864',
        ) + row(() => at(0, 6, star))
      )
    case 'branch':
      return (
        `<path d="M12 68L${w - 12} 45" stroke-width="19" stroke="#b67953"/>` +
        row(() => path('M0 4Q-42-5-25-27Q0-28 0 4Q9-38 30-28Q39-5 0 4', '#a4d594', '#508366'))
      )
    case 'paw':
      return row(
        () =>
          `${path('M-24 13Q0-24 24 13Q39 37 0 30Q-39 37-24 13', '#ff93b7')}${repeat(4, (i) => circle(-27 + i * 18, i === 0 || i === 3 ? -9 : -25, 9, '#ffabc4'))}`,
      )
    case 'cube':
      return row(
        () =>
          `<rect x="-32" y="-32" width="64" height="64" rx="12" fill="#a5e4ff" stroke="#538cd6"/>${path('M-22-8v-12h12M21 10v10h-10', 'none', 'white')}${face}`,
      )
    case 'snow':
      return row(
        () =>
          `<g stroke="#68aef0" stroke-width="6">${repeat(6, (i) => `<path transform="rotate(${60 * i})" d="M0 0V-33M-9-26L0-17L9-26" fill="none"/>`)}</g>${circle(0, 0, 13, '#c9f2ff').replace('/>', ' stroke="#68aef0"/>')}`,
      )
    default:
      return row(
        (i) => `${circle(0, 0, 33, candy[i % 5])}${path('M-21-11q4-9 13-11', 'none', 'white')}${face}`,
      )
  }
}

// The editor's rectangle is always painted first. Artwork can extend beyond it.
export function art(name: Sticker, ratio = aspect(name)) {
  if (isStretchName(name)) return stretchArt(name, ratio)
  if (name === 'fluffyPaw') {
    // The 56% core (x: 22–78%, y: 28–84%) sits entirely inside the fur.
    return {
      src: fluffyPaw,
      background: '#fffaf6',
      left: -0.22 / 0.56,
      top: -0.28 / 0.56,
      width: 1 / 0.56,
      height: 1 / 0.56,
    }
  }
  const animalKind = name === 'dog' || name === 'cat'
  const isCloud = name === 'cloud' || name === 'sunset'
  const pad = animalKind ? 36 : isCloud ? 24 : 13
  const mid = animalKind ? 56 : isCloud ? 58 : 50
  const band = animalKind ? 32 : isCloud ? 40 : 32
  let w = Math.max(animalKind ? 180 : isCloud ? 135 : 92, Math.min(680, ratio * band + 2 * pad))
  let h = 100
  let drawing: string
  if (name === 'ice') {
    w = 100
    h = Math.min(480, Math.max(132, 60 / ratio + 65))
    drawing = ice(h)
  } else if (animalKind) drawing = animal(w, name === 'dog')
  else if (isCloud) drawing = cloud(w, name === 'sunset')
  else drawing = `<g stroke="${ink}" stroke-width="3">${pattern(name, w)}</g>`
  const x = name === 'ice' ? 20 : pad,
    y = name === 'ice' ? 26 : mid - band / 2
  const width = w - 2 * x,
    height = name === 'ice' ? h - 65 : band
  const background = animalKind
    ? name === 'dog'
      ? '#df884c'
      : '#ffbf6b'
    : name === 'sunset'
      ? '#ffb18d'
      : name === 'pencil'
        ? '#bb90ee'
        : '#fffdf9'
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w * 5}" height="${h * 5}" preserveAspectRatio="none" fill="none" stroke-linecap="round" stroke-linejoin="round">${drawing}</svg>`
  return {
    src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    background,
    left: -x / width,
    top: -y / height,
    width: w / width,
    height: h / height,
  }
}
