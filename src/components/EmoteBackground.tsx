import { useMemo, type CSSProperties } from 'react'
import type { Player } from '../lib/types'
import Avatar from './Avatar'

interface Emote {
  key: string
  player: Player
  style: CSSProperties
  size: number
}

// Deterministic pseudo-random from a string so emotes keep their path across re-renders.
function seeded(seed: string) {
  let h = 2166136261
  for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619)
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507)
    h = Math.imul(h ^ (h >>> 13), 3266489909)
    return ((h ^= h >>> 16) >>> 0) / 4294967296
  }
}

const TARGET_EMOTES = 14

export default function EmoteBackground({ players }: { players: Player[] }) {
  const emotes = useMemo<Emote[]>(() => {
    if (!players.length) return []
    const copies = Math.min(3, Math.max(1, Math.ceil(TARGET_EMOTES / players.length)))
    const list: Emote[] = []
    for (const player of players) {
      for (let c = 0; c < copies; c++) {
        const rand = seeded(`${player.id}-${c}`)
        const dur = 14 + rand() * 14
        const size = 60 + rand() * 60
        list.push({
          key: `${player.id}-${c}`,
          player,
          size,
          style: {
            left: `${rand() * 94}%`,
            ['--dur' as string]: `${dur}s`,
            ['--delay' as string]: `${-rand() * dur}s`,
            ['--sway-dur' as string]: `${3 + rand() * 3}s`,
            ['--sway-x' as string]: `${15 + rand() * 30}px`,
          },
        })
      }
    }
    return list
  }, [players])

  return (
    <div className="pointer-events-none fixed inset-0 z-0 overflow-hidden" aria-hidden>
      {emotes.map((e) => (
        <div key={e.key} className="emote" style={e.style}>
          <div className="emote-inner opacity-80">
            <Avatar player={e.player} size={e.size} className="!border-4 !border-gold-300/80" />
          </div>
        </div>
      ))}
    </div>
  )
}
