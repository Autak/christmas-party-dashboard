import type { Player, Score } from './types'

/** Linear scoring: with n units, 1st gets n points, 2nd n-1, ... last gets 1. */
export function linearPoints(unitCount: number, placementIndex: number): number {
  return unitCount - placementIndex
}

export function shuffle<T>(items: T[]): T[] {
  const a = [...items]
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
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
  return items.length ? items[Math.floor(Math.random() * items.length)] : null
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
