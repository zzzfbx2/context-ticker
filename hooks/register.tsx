import { atom, read, update } from 'claude-code'
import type { Register, ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

const SCENE = 'ticker'
const fill = atom({ plugin: 'context-ticker', key: 'fill' } as const, 0)
const preview = atom({ plugin: 'context-ticker', key: 'preview' } as const, -1)
const limit = atom({ plugin: 'context-ticker', key: 'limit' } as const, -1)
const limitKind = atom({ plugin: 'context-ticker', key: 'limitKind' } as const, '')
const limitPreview = atom({ plugin: 'context-ticker', key: 'limitPreview' } as const, -1)

const KINDS: Record<string, string> = { five_hour: '5-HOUR LIMIT', seven_day: 'WEEKLY LIMIT', spend_limit: 'SPEND LIMIT' }

// A fuel gauge for the plan limit: a half ring that empties as the limit is used.
const gauge = (used: number, kind: string, isPreview: boolean): string => {
  if (used < 0) {
    return ''
  }
  const level = Math.max(0, Math.min(100, used))
  const left = 100 - level
  const tone = level >= 90 ? '#e0525a' : level >= 70 ? '#e0a030' : '#2bb3a3'
  const cx = 300
  const cy = 720
  const r = 110
  const arc = Math.PI * r
  const angle = Math.PI * (1 - left / 100)
  const nx = cx + Math.cos(angle) * (r - 22)
  const ny = cy - Math.sin(angle) * (r - 22)
  const label = KINDS[kind] ?? 'PLAN LIMIT'

  return (
    `<g opacity="0.85">` +
    `<path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="#f1ece0" stroke-opacity="0.12" stroke-width="16" stroke-linecap="round"/>` +
    `<path d="M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}" fill="none" stroke="${tone}" stroke-width="16" stroke-linecap="round" stroke-dasharray="${((arc * left) / 100).toFixed(1)} ${arc.toFixed(1)}"/>` +
    `<line x1="${cx}" y1="${cy}" x2="${nx.toFixed(1)}" y2="${ny.toFixed(1)}" stroke="#f1ece0" stroke-opacity="0.8" stroke-width="4" stroke-linecap="round"/>` +
    `<circle cx="${cx}" cy="${cy}" r="8" fill="#f1ece0" fill-opacity="0.8"/>` +
    `<text x="${cx - r}" y="${cy + 34}" text-anchor="middle" fill="#f1ece0" fill-opacity="0.45" font-family="monospace" font-size="20">E</text>` +
    `<text x="${cx + r}" y="${cy + 34}" text-anchor="middle" fill="#f1ece0" fill-opacity="0.45" font-family="monospace" font-size="20">F</text>` +
    `<text x="${cx}" y="${cy + 44}" text-anchor="middle" fill="${tone}" font-family="monospace" font-size="30" font-weight="700">${Math.round(left)}% LEFT</text>` +
    `<text x="${cx}" y="${cy + 76}" text-anchor="middle" fill="#f1ece0" fill-opacity="0.5" font-family="monospace" font-size="18" letter-spacing="3">${label}</text>` +
    (isPreview ? `<text x="${cx}" y="${cy + 102}" text-anchor="middle" fill="#e0a030" fill-opacity="0.8" font-family="monospace" font-size="18" letter-spacing="3">PREVIEW</text>` : '') +
    `</g>`
  )
}

// Obsidian stage, ivory type, teal for data, amber for warnings, red for damage.
const { theme, problems } = makeColors({
  label: 'Context ticker',
  roles: { accent: '#2bb3a3', danger: '#e0525a', success: '#3fb37f', warning: '#e0a030', pro: '#8f7fd6' },
  only: 'dark',
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0f12',
        'surface-1': '#11171b',
        'surface-2': '#161d22',
        'surface-3': '#1b242a',
        'text-primary': '#f1ece0',
        'text-secondary': '#c9c3b6',
        'text-muted': '#9aa39f',
      },
    },
  },
})

const LOOK: ThemeSetArgs = { colors: theme, backdrop: { scene: SCENE, glass: { blur: 4, tint: '#0b0f12', opacity: 0.45 } } }

const W = 1600
const H = 900
const CANDLES = 50

// The "price" is a story about headroom: a steady rally while the window is
// roomy, a stall past 55% full, and a sell-off that speeds up toward 100%.
const priceAt = (used: number): number => {
  const wobble = Math.sin(used * 0.9) * 2.2 + Math.sin(used * 0.37 + 1.3) * 1.6
  if (used <= 55) {
    return 38 + (used / 55) * 44 + wobble
  }
  if (used <= 72) {
    return 82 + Math.sin(((used - 55) / 17) * Math.PI) * 3 + wobble
  }
  const fall = (used - 72) / 28

  return 82 - 70 * fall * fall - 6 * fall + wobble * (1 - fall * 0.6)
}

const y = (price: number): number => 760 - (price / 100) * 600

const draw = (used: number, isPreview: boolean, fuel = ''): string => {
  const level = Math.max(0, Math.min(100, used))
  const step = 100 / CANDLES
  const slot = 1320 / CANDLES
  const parts: string[] = []

  for (let i = 0; i < CANDLES; i++) {
    const from = i * step
    if (from >= level) {
      break
    }
    const to = Math.min(level, from + step)
    const open = priceAt(from)
    const close = priceAt(to)
    const high = Math.max(open, close) + 1.8 + Math.abs(Math.sin(i * 1.7)) * 2
    const low = Math.min(open, close) - 1.8 - Math.abs(Math.sin(i * 2.3)) * 2
    const isUp = close >= open
    const color = isUp ? '#3fb37f' : '#e0525a'
    const x = 150 + i * slot
    const top = y(Math.max(open, close))
    const body = Math.max(3, Math.abs(y(open) - y(close)))

    parts.push(
      `<line x1="${(x + slot * 0.35).toFixed(1)}" x2="${(x + slot * 0.35).toFixed(1)}" y1="${y(high).toFixed(1)}" y2="${y(low).toFixed(1)}" stroke="${color}" stroke-width="2"/>` +
        `<rect x="${x.toFixed(1)}" y="${top.toFixed(1)}" width="${(slot * 0.7).toFixed(1)}" height="${body.toFixed(1)}" rx="2" fill="${color}"/>`,
    )
  }
  const last = priceAt(level)
  const lastX = 150 + Math.min(CANDLES, Math.ceil(level / step)) * slot
  const isBroken = level >= 90
  const tone = level >= 90 ? '#e0525a' : level >= 72 ? '#e0a030' : '#2bb3a3'
  const grid = [0, 25, 50, 75, 100]
    .map(p => `<line x1="150" x2="1470" y1="${y(p)}" y2="${y(p)}" stroke="#f1ece0" stroke-opacity="0.06"/>`)
    .join('')

  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">` +
    `<style>.pulse{animation:pulse 1.6s ease-in-out infinite}@keyframes pulse{0%{opacity:.55}50%{opacity:1}100%{opacity:.55}}</style>` +
    `<rect width="${W}" height="${H}" fill="#0b0f12"/>` +
    `<g opacity="0.8">${grid}${parts.join('')}` +
    `<line x1="150" x2="1470" y1="${y(last).toFixed(1)}" y2="${y(last).toFixed(1)}" stroke="${tone}" stroke-dasharray="6 8" stroke-opacity="0.7"/>` +
    `<circle class="pulse" cx="${lastX.toFixed(1)}" cy="${y(last).toFixed(1)}" r="7" fill="${tone}"/></g>` +
    `<text x="150" y="112" fill="#f1ece0" fill-opacity="0.6" font-family="monospace" font-size="40" font-weight="700" letter-spacing="6">CTX</text>` +
    `<text x="150" y="146" fill="#f1ece0" fill-opacity="0.45" font-family="monospace" font-size="18" letter-spacing="3">CONTEXT WINDOW</text>` +
    (isPreview ? `<text x="150" y="172" fill="#e0a030" fill-opacity="0.8" font-family="monospace" font-size="18" letter-spacing="3">PREVIEW</text>` : '') +
    `<text x="1470" y="120" text-anchor="end" fill="${tone}" fill-opacity="0.85" font-family="monospace" font-size="44" font-weight="700">${Math.round(level)}% USED</text>` +
    (isBroken
      ? `<g class="pulse"><rect x="1190" y="146" width="280" height="46" rx="7" fill="#e0525a" fill-opacity="0.9"/>` +
        `<text x="1330" y="177" text-anchor="middle" fill="#0b0f12" font-family="monospace" font-size="21" font-weight="700" letter-spacing="3">CIRCUIT BREAKER</text></g>`
      : '') +
    fuel +
    `</svg>`
  )
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const unpainted = problems.find(line => line.startsWith("Desktop won't paint"))

    if (unpainted !== undefined) {
      $.ui.toast(unpainted)
    }
    await $.command.register({
      name: 'ticker',
      description: 'Preview the context chart at a level (0 to 100), the plan-limit gauge with "limit <0-100>", or "live" for the real figures',
      argumentHint: '<0-100 | limit 0-100 | live>',
    })
    const usage = await $.session.usage()

    if (usage.context.percent !== undefined) {
      const now = usage.context.percent
      await update($, fill, () => now)
    }
    const fullest = [...usage.rateLimits].sort((a, b) => b.percentUsed - a.percentUsed)[0]

    if (fullest !== undefined) {
      await update($, limit, () => fullest.percentUsed)
      await update($, limitKind, () => fullest.kind)
    }
    const set = await $.theme.set(LOOK)

    if (!set.isDrawn) {
      $.ui.status(set.reason)
    }

    return next(e)
  })

  on('session.measure', async ($, e, next) => {
    const now = e.context.percent

    if (now !== undefined) {
      await update($, fill, () => now)
    }
    const fullest = [...e.rateLimits].sort((a, b) => b.percentUsed - a.percentUsed)[0]

    if (fullest !== undefined) {
      await update($, limit, () => fullest.percentUsed)
      await update($, limitKind, () => fullest.kind)
    }

    return next(e)
  })

  on('command.run', { command: 'ticker' }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()

    if (asked === '' || asked === 'live') {
      await update($, preview, () => -1)
      await update($, limitPreview, () => -1)

      return { text: 'Context ticker: following the live context window and plan limit.' }
    }
    if (asked.startsWith('limit')) {
      const used = Number(asked.slice(5).trim())

      if (!Number.isFinite(used) || used < 0 || used > 100) {
        return { text: 'Give the plan limit used, from 0 to 100: /ticker limit 85' }
      }
      await update($, limitPreview, () => used)

      return { text: `Context ticker: previewing the plan limit at ${used}% used. Run /ticker live to go back.` }
    }
    const level = Number(asked)

    if (!Number.isFinite(level) || level < 0 || level > 100) {
      return { text: 'Give a level from 0 to 100, or "live".' }
    }
    await update($, preview, () => level)

    return { text: `Context ticker: previewing ${level}% used. Run /ticker live to go back.` }
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    if (e.props.scene !== SCENE || (e.surface !== 'desktop' && e.surface !== 'mobile')) {
      return next(e)
    }
    const { Svg } = $.ui.resolve(e)
    const shown = await read($, preview)
    const live = await read($, fill)
    const isPreview = shown >= 0
    const level = isPreview ? shown : live
    const fuelShown = await read($, limitPreview)
    const fuelLive = await read($, limit)
    const kind = await read($, limitKind)
    const fuel = gauge(fuelShown >= 0 ? fuelShown : fuelLive, kind, fuelShown >= 0)

    return (
      <Svg
        source={draw(level, isPreview, fuel)}
        alt={`The context window drawn as a price chart: ${Math.round(level)} percent used`}
        isInteractive
      />
    )
  })
}
