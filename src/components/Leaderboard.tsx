import { computeLeaderboard } from '../lib/scoring'
import type { Player, Score } from '../lib/types'
import Avatar from './Avatar'

const MEDALS = ['🥇', '🥈', '🥉']

export default function Leaderboard({ players, scores }: { players: Player[]; scores: Score[] }) {
  const rows = computeLeaderboard(players, scores)

  return (
    <section className="panel p-5">
      <h2 className="mb-4 font-display text-4xl text-gold-400">🏆 Leaderboard</h2>
      {rows.length === 0 ? (
        <p className="text-white/60">No players yet.</p>
      ) : (
        <ol className="space-y-2">
          {rows.map((row) => (
            <li
              key={row.player.id}
              className={`flex items-center gap-3 rounded-2xl px-3 py-2 transition-all ${
                row.rank === 1 && row.total > 0 ? 'bg-gold-400/20 ring-2 ring-gold-400' : 'bg-white/5'
              }`}
            >
              <span className="w-9 text-center text-2xl font-black">
                {row.total > 0 && row.rank <= 3 ? MEDALS[row.rank - 1] : row.rank}
              </span>
              <Avatar player={row.player} size={48} />
              <span className="flex-1 truncate text-xl font-bold">{row.player.name}</span>
              <span className="text-3xl font-black tabular-nums text-gold-300">{row.total}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  )
}
