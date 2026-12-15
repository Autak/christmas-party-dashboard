import type { RoundResult } from '../lib/types'
import Avatar from './Avatar'
import Modal from './Modal'

function names(players: { name: string }[]) {
  return players.map((p) => p.name).join(' & ')
}

interface Props {
  result: RoundResult
  canRerollReward: boolean
  canRerollDare: boolean
  onRerollReward: () => void
  onRerollDare: () => void
  onClose: () => void
}

export default function RoundResults({
  result,
  canRerollReward,
  canRerollDare,
  onRerollReward,
  onRerollDare,
  onClose,
}: Props) {
  const winner = result.ranking[0]
  const last = result.ranking.length > 1 ? result.ranking[result.ranking.length - 1] : null
  const middle = result.ranking.slice(1, last ? -1 : undefined)

  return (
    <Modal title={`🎉 ${result.gameName} — Results`} onClose={onClose} wide>
      <div className="space-y-5">
        {/* Winner */}
        <div className="pop-in rounded-3xl bg-gradient-to-br from-gold-400/40 to-gold-400/10 p-6 text-center ring-4 ring-gold-400">
          <div className="text-xl font-black uppercase tracking-widest text-gold-300">
            🥇 Winner{winner.players.length > 1 ? 's' : ''}
          </div>
          <div className="my-4 flex justify-center gap-3">
            {winner.players.map((p) => (
              <Avatar key={p.id} player={p} size={120} className="!border-4 !border-gold-400" />
            ))}
          </div>
          <div className="text-4xl font-black">{names(winner.players)}</div>
          <div className="mt-1 text-xl text-gold-300">+{winner.points} points</div>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-black/30 p-4 text-2xl">
            <span key={result.reward ?? 'none'} className="pop-in">
              🎁 <span className="font-bold">Reward:</span> {result.reward ?? 'Eternal bragging rights!'}
            </span>
            {canRerollReward && (
              <button className="btn btn-ghost !px-3 !py-1.5 text-sm" onClick={onRerollReward} title="Pick a different random reward">
                🎲 Re-roll
              </button>
            )}
          </div>
        </div>

        {/* Middle places */}
        {middle.length > 0 && (
          <div className="grid gap-2 sm:grid-cols-2">
            {middle.map((u) => (
              <div key={u.placement} className="flex items-center gap-3 rounded-2xl bg-white/5 px-4 py-2">
                <span className="w-8 text-2xl font-black text-white/70">{u.placement}</span>
                <div className="flex -space-x-3">
                  {u.players.map((p) => (
                    <Avatar key={p.id} player={p} size={40} />
                  ))}
                </div>
                <span className="flex-1 truncate text-lg font-bold">{names(u.players)}</span>
                <span className="font-black text-gold-300">+{u.points}</span>
              </div>
            ))}
          </div>
        )}

        {/* Last place + dare */}
        {last && (
          <div
            className="pop-in rounded-3xl bg-holly-600/30 p-6 text-center ring-4 ring-holly-500"
            style={{ animationDelay: '0.2s' }}
          >
            <div className="text-xl font-black uppercase tracking-widest text-holly-500">😈 Last place</div>
            <div className="my-3 flex justify-center gap-3">
              {last.players.map((p) => (
                <Avatar key={p.id} player={p} size={84} className="!border-4 !border-holly-500" />
              ))}
            </div>
            <div className="text-3xl font-black">{names(last.players)}</div>
            <div className="mt-1 text-white/70">
              +{last.points} point{last.points === 1 ? '' : 's'}
            </div>
            <div className="mt-4 flex flex-wrap items-center justify-center gap-3 rounded-2xl bg-black/30 p-4 text-2xl">
              <span key={result.dare ?? 'none'} className="pop-in">
                🎯 <span className="font-bold">Dare:</span> {result.dare ?? 'No dares in the list — lucky you!'}
              </span>
              {canRerollDare && (
                <button className="btn btn-ghost !px-3 !py-1.5 text-sm" onClick={onRerollDare} title="Pick a different random dare">
                  🎲 Re-roll dare
                </button>
              )}
            </div>
          </div>
        )}

        <button className="btn btn-gold w-full text-xl" onClick={onClose}>
          Next round ➜
        </button>
      </div>
    </Modal>
  )
}
