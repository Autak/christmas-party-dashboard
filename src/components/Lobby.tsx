import { useState } from 'react'
import { deletePlayer, setPhase } from '../lib/api'
import type { Player } from '../lib/types'
import Avatar from './Avatar'

interface Props {
  players: Player[]
  onCheckIn: () => void
  onChanged: () => void
}

export default function Lobby({ players, onCheckIn, onChanged }: Props) {
  const [busy, setBusy] = useState(false)

  const remove = async (p: Player) => {
    if (!confirm(`Remove ${p.name} from the party?`)) return
    await deletePlayer(p).catch((e) => alert(e.message))
    onChanged()
  }

  const start = async () => {
    setBusy(true)
    await setPhase('playing').catch((e) => alert(e.message))
    setBusy(false)
    onChanged()
  }

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <section className="panel flex flex-col items-center gap-4 p-8 text-center">
        <h2 className="font-display text-5xl text-gold-400">Welcome to the party!</h2>
        <p className="text-xl text-white/80">
          Snap a photo of each guest as they arrive. When everyone is here, start the games.
        </p>
        <div className="flex flex-wrap justify-center gap-4">
          <button className="btn btn-red px-8 py-4 text-2xl" onClick={onCheckIn}>
            📸 Check in guest
          </button>
          <button
            className="btn btn-gold px-8 py-4 text-2xl"
            onClick={start}
            disabled={players.length < 2 || busy}
            title={players.length < 2 ? 'Check in at least 2 guests first' : undefined}
          >
            🎮 Start the games
          </button>
        </div>
      </section>

      <section className="panel p-6">
        <h3 className="mb-4 text-2xl font-black">
          Checked in <span className="text-gold-400">({players.length})</span>
        </h3>
        {players.length === 0 ? (
          <p className="py-10 text-center text-xl text-white/60">No guests yet — check in the first one! 🎅</p>
        ) : (
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
            {players.map((p) => (
              <div key={p.id} className="pop-in group relative flex flex-col items-center gap-2 rounded-2xl bg-white/5 p-4">
                <Avatar player={p} size={96} />
                <span className="w-full truncate text-center text-lg font-bold">{p.name}</span>
                <button
                  className="absolute right-2 top-2 rounded-full bg-black/50 px-2 text-sm opacity-0 transition group-hover:opacity-100 focus:opacity-100"
                  onClick={() => remove(p)}
                  aria-label={`Remove ${p.name}`}
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  )
}
