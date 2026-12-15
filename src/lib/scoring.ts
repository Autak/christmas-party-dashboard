import type { ListItem, Player, Score } from './types'

/** Linear scoring: with n units, 1st gets n points, 2nd n-1, ... last gets 1. */
export function linearPoints(unitCount: number, placementIndex: number): number {
  return unitCount - placementIndex
}

function randomInt(max: number): number {
  if (max <= 1) return 0
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const buf = new Uint32Array(1)
    const limit = Math.floor(0x100000000 / max) * max
    let v = 0
    do {
      crypto.getRandomValues(buf)
      v = buf[0]
    } while (v >= limit)
    return v % max
  }
  return Math.floor(Math.random() * max)
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = randomInt(i + 1)
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/**
 * Randomly pair players into duos. With an odd number of players the
 * leftover player joins the last duo, forming one trio.
 */
export function randomDuos<T>(items: T[]): T[][] {
  const shuffled = shuffle(items)
  const groups: T[][] = []
  for (let i = 0; i < shuffled.length; i += 2) groups.push(shuffled.slice(i, i + 2))
  if (groups.length > 1 && groups[groups.length - 1].length === 1) {
    const [leftover] = groups.pop()!
    groups[groups.length - 1].push(leftover)
  }
  return groups
}

export function pickRandom<T>(items: T[]): T | null {
  return items.length ? items[randomInt(items.length)] : null
}

/**
 * Shuffle-bag random picker: cycles through every item in random order before
 * repeating any item, and avoids picking the immediately preceding / excluded
 * item whenever at least 2 options exist.
 */
export function pickNext(
  items: ListItem[],
  usedHistory: (string | null)[],
  exclude?: string | null,
): string | null {
  if (!items.length) return null
  if (items.length === 1) return items[0].text

  const lastUsed = exclude ?? [...usedHistory].reverse().find((x): x is string => Boolean(x)) ?? null

  const counts = new Map<string, number>()
  for (const item of items) counts.set(item.text, 0)
  for (const text of usedHistory) {
    if (text && counts.has(text)) counts.set(text, counts.get(text)! + 1)
  }

  // Prefer least-used items that are not the immediately excluded item.
  const eligible = lastUsed ? items.filter((item) => item.text !== lastUsed) : items
  const pool = eligible.length ? eligible : items
  const minCount = Math.min(...pool.map((item) => counts.get(item.text) ?? 0))
  const candidates = pool.filter((item) => (counts.get(item.text) ?? 0) === minCount)

  return pickRandom(candidates)?.text ?? null
}

export interface LeaderboardRow {
  player: Player
  total: number
  rank: number
}

export function computeLeaderboard(players: Player[], scores: Score[]): LeaderboardRow[] {
  const totals = new Map<string, number>()
  for (const s of scores) totals.set(s.player_id, (totals.get(s.player_id) ?? 0) + s.points)
  const rows = players
    .map((player) => ({ player, total: totals.get(player.id) ?? 0, rank: 0 }))
    .sort((a, b) => b.total - a.total || a.player.name.localeCompare(b.player.name))
  rows.forEach((row, i) => {
    row.rank = i > 0 && rows[i - 1].total === row.total ? rows[i - 1].rank : i + 1
  })
  return rows
}
