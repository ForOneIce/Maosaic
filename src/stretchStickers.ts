// Artwork uses a 36-unit-wide opaque core. Decorations may extend beyond
// that core, but its position always matches the editor's protected box.
const ink = '#653947'
const repeat = (n: number, draw: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => draw(i)).join('')
const group = (x: number, y: number, shapes: string, angle = 0, scale = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${angle}) scale(${scale})">${shapes}</g>`
const path = (d: string, fill = 'none', stroke = ink, weight = 2.5) =>
  `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
const line = (d: string, color = ink, weight = 2.5) => path(d, 'none', color, weight)
const dot = (x: number, y: number, r: number, fill: string, stroke = 'none', weight = 2) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
const box = (
  x: number,
  y: number,
  w: number,
  h: number,
  r: number,
  fill: string,
  stroke = ink,
  weight = 2.5,
) =>
  `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${weight}"/>`
const gradient = (top: string, bottom: string) =>
  `<defs><linearGradient id="wash" x2="0" y2="1"><stop stop-color="${top}"/><stop offset="1" stop-color="${bottom}"/></linearGradient></defs>`
const twinkle = path('M0-8Q1-1 7 0Q1 1 0 8Q-1 1-7 0Q-1-1 0-8Z', '#fff8bc', '#f4b042', 1.5)
const heart = path('M0 8C-22-6-5-14 0-6C5-14 22-6 0 8Z', '#ff799a', '#bd475f', 1.8)
const smile =
  line('M-10-2v2m20-2v2', ink, 4) + line('M-3 2q3 5 6 0', ink, 2) + line('M-16 3h3m26 0h3', '#ff93a7', 4)

function giraffe(length: number) {
  const gold = '#ffda70'
  const brown = '#c07340'
  const spots = Math.max(1, Math.round(length / 21))
  const ear = path('M0 0Q-9-15-23-10Q-22 5-5 7Z', gold) + line('M-15-5l8 5', '#f39966', 4)
  return (
    // The mane and patches get longer, while the head and hooves stay the same size.
    repeat(spots, (i) =>
      group(38, ((i + 0.5) * length) / spots, path('M-6-13Q18-7 6 1Q15 14-5 14Z', brown)),
    ) +
    box(-4, -8, 44, length + 18, 6, gold) +
    repeat(spots, (i) =>
      group(
        i % 2 ? 29 : 7,
        ((i + 0.5) * length) / spots,
        path('M-7-5Q-2-11 6-5Q12 4 3 8Q-9 11-7-5Z', brown, 'none'),
        i * 33,
      ),
    ) +
    group(
      18,
      length,
      `
      ${line('M32-4q25 2 23-15', ink, 4)}
      ${path('M55-13q-9-8 4-17q9 16-4 17Z', brown)}
      ${box(-19, 4, 14, 34, 7, gold)}${box(22, 4, 14, 34, 7, gold)}
      ${line('M-16 34h8m34 0h7', brown, 7)}
      ${path('M-22-7Q-28 22-7 22H26C57 21 48-17 25-17H22', gold)}
      ${dot(26, -4, 9, brown)}${dot(7, 12, 6, brown)}
      ${path('M-22-10Q0-3 22-10L2 8Z', '#ff819d')}`,
    ) +
    group(
      18,
      -6,
      `
      ${line('M-13-21l-4-17m30 17 4-17', ink, 6)}
      ${dot(-17, -39, 6, brown, ink)}${dot(17, -39, 6, brown, ink)}
      ${group(-21, -17, ear)}<g transform="translate(21 -17) scale(-1 1)">${ear}</g>
      ${path('M-29-1Q-34-32 0-30Q34-32 29 1Q35 20 0 22Q-35 20-29-1Z', gold)}
      ${path('M-8-28Q-5-12 5-21L10-28Z', brown, 'none')}
      ${line('M-14-7v3m28-3v3', ink, 5)}${line('M-23 0h4m38 0h4', '#ff91a0', 5)}
      ${box(-24, 2, 48, 22, 12, '#ffe9bd')}
      ${dot(-8, 9, 2, brown)}${dot(8, 9, 2, brown)}${line('M-4 15q4 4 8 0', ink, 2)}`,
    ) +
    group(-19, 24, twinkle)
  )
}

function candle(length: number) {
  const bands = Math.max(1, Math.round(length / 23))
  const step = length / bands
  return (
    gradient('#ffda77', '#ff754e') +
    box(-5, -4, 46, length + 12, 7, '#ffabc8') +
    `<clipPath id="wax">${box(-4, -3, 44, length + 10, 6, '#fff', 'none')}</clipPath>
    <g clip-path="url(#wax)">${repeat(bands + 1, (i) => line(`M-5 ${step * i + 7}l46-19`, '#fff1ed', step * 0.47))}</g>` +
    line('M18 0v-19', ink, 4) +
    path('M18-13C-4-14 3-36 20-53C18-36 35-35 31-22Q28-13 18-13Z', 'url(#wash)', '#c15e3b') +
    path('M17-16Q7-18 17-32Q30-16 17-16Z', '#fff8c4', 'none') +
    path(
      'M-7 0C-10-11 44-11 43 0Q45 9 38 9V21Q32 32 27 21V9Q20 5 15 15Q9 24 5 13L4 9Q-8 11-7 0Z',
      '#fff6da',
    ) +
    group(18, length - 11, smile) +
    group(-6, -29, twinkle, -10, 0.8) +
    group(42, -39, twinkle, 0, 0.6)
  )
}

// A continuous opaque filling runs through the middle. Pulled threads,
// drips and the two end pieces extend beyond the box.
function pull(length: number, pizza: boolean) {
  const rim = pizza ? '#bc6129' : '#b16e98'
  const base = pizza ? '#ffcf49' : '#ffc1d9'
  const shine = pizza ? '#fff39a' : '#fff9fb'
  const n = Math.max(1, Math.round(length / 45))
  const span = length / n
  const strip =
    gradient(shine, base) +
    box(-5, -2, length + 10, 40, 4, 'url(#wash)', rim) +
    line(`M1 7Q${length * 0.5} 13 ${length} 5`, '#fffef4', 4) +
    line(`M0 22Q${length * 0.45} 30 ${length} 22`, base, 5) +
    repeat(n, (i) =>
      group(
        i * span,
        36,
        path(`M0-1q${span * 0.2} 0 ${span * 0.25} 9q4 17 10 0Q${span * 0.7} 0 ${span} -1`, base, rim, 2),
      ),
    ) +
    line(`M0 35h${length}`, base, 4) +
    repeat(2, (i) => {
      const d = `M-9 ${-20 + i * 9}Q${length * 0.53} ${i * 6} ${length + 15} ${-16 + i * 8}`
      return line(d, rim, 5) + line(d, shine, 2)
    })
  if (!pizza) {
    const pillow = (color: string) =>
      box(-26, -16, 52, 69, 19, color) +
      box(-24, -14, 48, 59, 17, '#fffaf8', 'none') +
      line('M-18 2q0-8 7-9', color, 5) +
      group(0, 22, smile)
    return (
      strip +
      group(0, 0, pillow('#ffb9cf'), -6) +
      group(length, 0, pillow('#c8b7fd'), 6) +
      group(0, -22, heart, -18, 0.8) +
      group(length + 9, -21, twinkle)
    )
  }
  const salami = dot(0, 0, 8, '#ff6d56', '#ae4732') + dot(-2, -3, 2, '#ffb786') + dot(3, 2, 1.5, '#ffcba1')
  return (
    strip +
    path('M-22-28L48 9Q57 15 48 22L-21 60Z', '#ffce47') +
    path('M-15 53L47 19Q58 12 47 29L-15 65Z', '#eb9551') +
    path('M-18-29Q-40 9-22 59Q-17 71-7 60Q-22 14-4-23Q-4-34-18-29Z', '#efa34e') +
    line('M-17-19q-8 17-7 34', '#ffe293', 4) +
    group(1, -4, salami) +
    group(-1, 36, salami) +
    group(27, 14, salami, 0, 0.8) +
    line('M7 25l5 3M11 4l5 1', '#67a559', 4) +
    group(
      length,
      0,
      path('M-23 7L18-22Q30-10 28 34L-14 46Z', '#ffda59') +
        path('M13-23Q31-34 34 27Q33 41 19 36Q23 3 13-23Z', '#e9954b') +
        group(4, 0, salami) +
        group(1, 22, smile, 0, 0.85),
    )
  )
}

function yarn(length: number) {
  const n = Math.max(2, Math.round(length / 18))
  const dx = length / n
  const pink = '#fb86aa'
  const thread = `M0 20H${length}q61 20 52-20c-6-25-36 7-5 20q20 7 20 21`
  return (
    line(thread, ink, 9) +
    line(thread, pink, 5) +
    box(-4, -2, length + 6, 40, 15, pink, 'none') +
    repeat(n, (i) =>
      group(
        i * dx,
        0,
        path(
          `M-6 39Q${dx - 9} 12 ${dx - 6} -3Q${dx + 13} -11 ${dx + 10} 5L${dx - 1} 33Q${dx - 7} 52-6 39Z`,
          pink,
          '#b83f69',
          2.5,
        ) + line(`M3 31Q${dx * 0.65} 15 ${dx * 0.85} 6`, '#ffcad9', 4),
      ),
    ) +
    group(
      2,
      18,
      dot(0, 0, 53, '#ff9fb9', ink, 3) +
        `<clipPath id="ball">${dot(0, 0, 51, 'white')}</clipPath>
      <g clip-path="url(#ball)">` +
        repeat(3, (i) =>
          group(
            0,
            0,
            repeat(5, (j) => {
              const d = `M${-60 + j * 11} -53q48 31 -3 114`
              return line(d, '#c74972', 14) + line(d, pink, 10) + line(d, '#ffbed1', 3)
            }),
            i * 120,
          ),
        ) +
        '</g>' +
        group(-18, -21, twinkle) +
        group(0, 9, smile, 0, 1.35),
    ) +
    group(length + 65, 42, heart, 18, 0.85)
  )
}

function balloon(length: number) {
  const balloonPart = (x: number, y: number, w: number, h: number, angle: number, color: string) =>
    group(
      x,
      y,
      box(-w / 2, -h / 2, w, h, Math.min(w, h) / 2, color) +
        line(`M${-w / 2 + 7} ${-h / 2 + 13}q1-6 7-6`, '#fff7ff', 3),
      angle,
    )
  const pink = '#ff8dba'
  const lilac = '#c8a0ff'
  return (
    balloonPart(7, 47, 25, 50, 24, lilac) +
    balloonPart(length - 8, 47, 25, 50, 24, lilac) +
    balloonPart(length + 8, -10, 19, 48, 34, pink) +
    dot(length + 25, -36, 6, pink, ink) +
    balloonPart(length / 2, 18, length + 28, 45, 0, pink) +
    line(`M10 4H${length - 12}`, '#ffd9ee', 4) +
    balloonPart(-7, 49, 25, 49, -8, pink) +
    balloonPart(length + 1, 49, 25, 49, -8, pink) +
    balloonPart(-9, 0, 25, 51, -19, lilac) +
    balloonPart(-19, -30, 21, 43, 21, lilac) +
    balloonPart(-31, -29, 21, 45, -16, pink) +
    balloonPart(-31, -9, 53, 30, 0, pink) +
    path('M-57-10l-9-7v15Z', pink) +
    dot(-29, -9, 3, ink) +
    line('M-43-4q3 5 7 0', ink, 2)
  )
}

function snake(length: number) {
  const n = Math.max(2, Math.round(length / 31))
  return (
    path('M0-5Q-28 0-33-19Q-46 20 0 41Z', '#7cce81') +
    box(-3, -1, length + 6, 38, 5, '#82d990', 'none') +
    repeat(n, (i) =>
      group(
        ((i + 0.5) * length) / n,
        18 + (i % 2 ? 4 : -4),
        box(-length / n / 2 - 6, -27, length / n + 12, 54, 17, i % 2 ? '#aff397' : '#86db89') +
          path('M-9-25L0-11L9-25Z', '#4eac72', 'none') +
          dot(-6, 9, 4, '#fff29f') +
          dot(5, 15, 3, '#fff29f'),
      ),
    ) +
    group(
      length + 8,
      17,
      line('M24 7q16 5 20 0l6-5m-6 5 7 4', '#ed5981', 4) +
        box(-25, -28, 56, 60, 24, '#92e796') +
        path('M-15 14Q3 32 23 11Q18 30 4 30Q-10 30-15 14', '#fff4b6', 'none') +
        group(3, 0, smile, 0, 1.25) +
        path('M-12-24Q-10-37-17-40Q-6-42-6-26Z', '#62985b') +
        path('M-10-27C-35-40-29-10-10-13C8-9 12-38-10-27Z', '#ff8291'),
    )
  )
}

function footprints(length: number) {
  const count = Math.max(2, Math.round(length / 33))
  const step = length / count
  const blue = '#76a4ce'
  const print =
    path('M-8 5Q0-10 8 5Q13 14 0 11Q-13 14-8 5Z', blue, 'none') +
    repeat(4, (i) => dot(-11 + i * 7.3, i === 0 || i === 3 ? -4 : -10, 3.2, blue))
  return (
    box(-12, -11, length + 24, 58, 21, '#e0f6ff', '#8cbbea') +
    box(-10, -10, length + 20, 51, 20, '#fffefd', 'none') +
    repeat(count, (i) =>
      group(
        step * (i + 0.5),
        i % 2 ? 26 : 9,
        group(-1.5, 0, print, 0, 1.05) + dot(0, 7, 3, '#aaceee'),
        i % 2 ? 102 : 78,
        Math.min(1, step / 26),
      ),
    ) +
    repeat(count + 1, (i) => group(step * i, i % 2 ? -9 : 41, twinkle, 0, 0.65))
  )
}

function toast() {
  return (
    path('M-23 4C-45-31-11-43 1-37C23-45 42-17 23 3V26Q23 36 13 36H-13Q-23 36-23 26Z', '#df924e') +
    path(
      'M-17 0C-35-22-16-34 0-29C18-35 32-14 17-1V25Q17 29 11 29H-11Q-17 29-17 25Z',
      '#fff1c6',
      '#bd743c',
      2,
    ) +
    group(0, -14, box(-9, -7, 18, 14, 4, '#ffdc5d', '#db963b', 1.8) + line('M-5-3h7', '#ffffe4', 3), -15) +
    group(0, 10, smile, 0, 0.9)
  )
}

function tile(i: number) {
  const red = '#e84b56',
    green = '#229775'
  const designs = [
    line('M-11-10H11V7H-11ZM0-19V18', red, 5),
    repeat(3, (j) =>
      group(
        (j - 1) * 7,
        (j - 1) * 12,
        dot(0, 0, 6, 'white', [green, red, '#4982c5'][j], 3) + dot(0, 0, 2.5, red),
      ),
    ),
    repeat(4, (j) =>
      group(j % 2 ? 8 : -8, j < 2 ? -11 : 11, line('M0-6V6', green, 6) + line('M-3 0H3', '#b3eb8c', 2)),
    ),
    box(-11, -17, 22, 34, 3, 'white', '#5086c9', 4),
  ]
  return box(-22, -28, 44, 63, 7, '#48b78d') + box(-22, -34, 44, 61, 7, '#fffcf0') + designs[i % 4]
}

function brick(i: number) {
  const color = ['#ff929d', '#ffd86c', '#80dcbe', '#98bafa'][i % 4]
  return (
    box(-20, -29, 15, 14, 3, color) +
    box(5, -29, 15, 14, 3, color) +
    box(-28, -19, 56, 46, 5, color) +
    line('M-22-12h39', '#ffffff', 3) +
    line('M-24 20h48', '#733a492e', 7) +
    group(0, 4, i % 2 ? twinkle : smile)
  )
}

function row(length: number, unit: number, motif: (i: number) => string, vertical: boolean) {
  const count = Math.max(1, Math.round(length / unit))
  const step = length / count
  return repeat(
    count,
    (i) =>
      `<g transform="translate(${step * (i + 0.5)} 18) scale(${step / unit} 1) rotate(${vertical ? -90 : 0})">${motif(i)}</g>`,
  )
}

type Weather = 'meteor' | 'petals' | 'sakura' | 'maple'
function showers(kind: Weather, w: number, h: number) {
  const palettes = {
    meteor: ['#8073d8', '#b2a6ff', '#6254ac'],
    petals: ['#fff3c8', '#ffd7bf', '#e89b8a'],
    sakura: ['#ffe3ee', '#ffc1d8', '#e08aaf'],
    maple: ['#ffedb1', '#ffc78a', '#d88851'],
  }
  const [top, bottom, rim] = palettes[kind]
  const maple =
    path(
      'M0-19L5-8L10-12L9-4L17-7L14 0L19 2L8 9L10 13L0 11L-10 13L-8 9L-19 2L-14 0L-17-7L-9-4L-10-12L-5-8Z',
      '#ff814a',
      '#bf4838',
      2,
    ) + line('M0-8v26M-9 0l9 6 9-6', '#af4436', 2)
  const petal =
    path('M0 2Q-15-7-5-19L0-15L5-19Q15-7 0 2Z', '#fff3f8', '#ee83a2', 1.6) +
    path('M0 0Q-4-4-3-10L0-6L4-9Q3-4 0 0Z', '#ffacca', 'none')
  const flower = repeat(5, (i) => group(0, 0, petal, i * 72, 0.85)) + dot(0, 0, 4, '#ffca55', '#ec8a66')
  const leaf = path('M0 4Q-12-10 4-17Q13-3 0 4Z', '#ffa645', '#d75c38', 2) + line('M0 6L3-9', '#d75c38', 1.7)
  const meteor =
    line('M-2 1L22-20M-5-5L10-19M5 6L22-9', '#ffbee1', 3) +
    path('M0-13L4-5L14-4L7 3L9 12L0 8L-9 12L-7 3L-14-4L-4-5Z', '#ffe278', '#8753a3', 2) +
    line('M-4 0v1M4 0v1', ink, 2)
  const count = Math.max(2, Math.round(Math.max(w, h) / 30))
  const step = Math.max(w, h) / count
  const shape = { meteor, petals: petal + group(7, 4, petal, 103, 0.7), sakura: flower, maple }[kind]
  const side = kind === 'maple' ? leaf : kind === 'meteor' ? twinkle : petal
  // A scalloped cloud joins the falling motifs and fills the whole selection.
  const edge = (direction: number) => {
    const n = Math.ceil(w / 22),
      s = (direction * w) / n
    return repeat(n, (i) => `q${s / 2} ${direction * (i % 2 ? -10 : -15)} ${s} 0`)
  }
  const backing = `M0-4${edge(1)}q9 0 9 10v${h - 12}q0 10-9 10${edge(-1)}` + `q-9 0-9-10v${12 - h}q0-10 9-10Z`
  return (
    gradient(top, bottom) +
    path(backing, 'url(#wash)', rim, 2) +
    repeat(count, (i) => {
      const along = (i + 0.5) * step
      const across = i % 2 ? 32 : 5
      const x = w >= h ? along : across,
        y = w >= h ? across : along
      const turn = kind === 'meteor' ? 0 : ((i * 47) % 100) - 50
      const bx = w >= h ? x : 36 - x,
        by = w >= h ? 36 - y : y
      return (
        group(x, y, shape, turn, i % 3 === 1 ? 0.87 : 1) +
        group(bx, by, i % 3 === 1 ? twinkle : side, turn + 66, 0.65) +
        group(bx - 9, by + (by > 18 ? 16 : -12), side, turn + 170, 0.52) +
        dot(x - 10, y + 9, 1.7, '#fffdf3') +
        dot(bx + 10, by - 8, 1.3, '#fffdf3')
      )
    })
  )
}

// Insets are [before, after, across] along the direction of growth.
// The ratio is for the protected area only, excluding these decorative margins.
export const stretchPack = {
  giraffe: { label: '长颈鹿', ratio: 0.4, color: '#ffda70', draw: giraffe, insets: [55, 42, 50] },
  pizza: {
    label: '芝士披萨',
    ratio: 3.6,
    color: '#ffcf49',
    draw: (l: number) => pull(l, true),
    insets: [36, 37, 35],
  },
  marshmallow: {
    label: '拉丝棉花糖',
    ratio: 3.2,
    color: '#ffc1d9',
    draw: (l: number) => pull(l, false),
    insets: [35, 35, 34],
  },
  yarn: { label: '毛线球', ratio: 5.3, color: '#fb86aa', draw: yarn, insets: [56, 78, 39] },
  tracks: { label: '雪地猫印', ratio: 4.1, color: '#fffefd', draw: footprints, insets: [16, 16, 17] },
  candle: { label: '许愿蜡烛', ratio: 0.42, color: '#ffabc8', draw: candle, insets: [56, 12, 15] },
  toast: {
    label: '吐司面包',
    ratio: 1.12,
    color: '#fff1c6',
    draw: (l: number, v: boolean) => row(l, v ? 61 : 42, toast, v),
    insets: [21, 21, 25],
  },
  balloon: { label: '魔术气球', ratio: 2.8, color: '#ff8dba', draw: balloon, insets: [70, 38, 55] },
  meteor: { label: '流星雨', ratio: 2.8, color: '#8073d8' },
  petals: { label: '花瓣雨', ratio: 2.8, color: '#fff3c8' },
  sakura: { label: '樱花雨', ratio: 2.8, color: '#ffe3ee' },
  maple: { label: '枫叶落叶', ratio: 2.8, color: '#ffedb1' },
  mahjong: {
    label: '麻将牌',
    ratio: 3.5,
    color: '#48b78d',
    draw: (l: number, v: boolean) => row(l, v ? 68 : 43, tile, v),
    insets: [6, 6, 20],
  },
  bricks: {
    label: '积木',
    ratio: 4.5,
    color: '#ffdb82',
    draw: (l: number, v: boolean) => row(l, v ? 47 : 55, brick, v),
    insets: [12, 8, 15],
  },
  snake: { label: '贪吃蛇', ratio: 3.6, color: '#82d990', draw: snake, insets: [42, 64, 29] },
}
export type StretchName = keyof typeof stretchPack

export function stretchArt(name: StretchName, ratio: number) {
  const spec = stretchPack[name]
  const upright = spec.ratio < 1
  const vertical = ratio < 1 || (ratio === 1 && upright)
  // Limit pattern complexity and bitmap memory on very narrow selections.
  // CSS and Canvas still scale the strip to the full requested length.
  const length = Math.min(1800, Math.round(36 * Math.max(ratio, 1 / ratio)))
  const w = vertical ? 36 : length,
    h = vertical ? length : 36
  let mx = 26,
    my = 26,
    right = 26,
    bottom = 26,
    drawing: string
  if ('draw' in spec) {
    const [before, after, across] = spec.insets
    mx = vertical ? across : before
    my = vertical ? before : across
    right = vertical ? across : after
    bottom = vertical ? after : across
    drawing = spec.draw(length, vertical)
    if (vertical !== upright) drawing = vertical ? group(36, 0, drawing, 90) : group(0, 36, drawing, -90)
  } else {
    drawing = showers(name as Weather, w, h)
  }
  const width = w + mx + right,
    height = h + my + bottom
  const scale = Math.min(5, 3072 / Math.max(width, height))
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${-mx} ${-my} ${width} ${height}" width="${Math.round(width * scale)}" height="${Math.round(height * scale)}" preserveAspectRatio="none" stroke-linejoin="round" stroke-linecap="round">${drawing}</svg>`
  return {
    src: 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg),
    background: spec.color,
    left: -mx / w,
    top: -my / h,
    width: width / w,
    height: height / h,
  }
}
