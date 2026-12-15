import { useEffect, useMemo, useState } from 'react'
import { saveRound } from '../lib/api'
import { linearPoints, pickRandom, randomDuos } from '../lib/scoring'
import type { Game, ListItem, Player, RankedUnit, Round, RoundResult, Unit } from '../lib/types'
import Avatar from './Avatar'
import RoundResults from './RoundResults'

interface Props {
  games: Game[]
  players: Player[]
  rounds: Round[]
  rewards: ListItem[]
  dares: ListItem[]
  onSaved: () => void
  onEditGames: () => void
}

function ordinal(n: number) {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return n + (s[(v - 20) % 10] || s[v] || s[0])
}

export default function GameBoard({ games, players, rounds, rewards, dares, onSaved, onEditGames }: Props) {
  const playedCount = useMemo(() => {
    const m = new Map<string, number>()
    for (const r of rounds) if (r.game_id) m.set(r.game_id, (m.get(r.game_id) ?? 0) + 1)
    return m
  }, [rounds])

  const [gameId, setGameId] = useState<string | null>(null)
  const game = games.find((g) => g.id === gameId) ?? null
  const mode = game?.mode ?? 'solo'

  const [units, setUnits] = useState<Unit[]>([])
  const [order, setOrder] = useState<number[]>([]) // indices into units, in finishing order
  const [saving, setSaving] = useState(false)
  const [result, setResult] = useState<RoundResult | null>(null)

  // Default selection: first game not played yet.
  useEffect(() => {
    if (game || !games.length) return
    setGameId((games.find((g) => !playedCount.get(g.id)) ?? games[0]).id)
  }, [games, game, playedCount])

  // Rebuild competing units whenever the game, mode, or roster changes.
  const rosterKey = players.map((p) => p.id).join(',')
  useEffect(() => {
    setUnits(mode === 'solo' ? players.map((p) => [p]) : [])
    setOrder([])
  }, [gameId, mode, rosterKey]) // eslint-disable-line react-hooks/exhaustive-deps

  const shuffleDuos = () => {
    setUnits(randomDuos(players))
    setOrder([])
  }

  const toggleUnit = (idx: number) => {
    setOrder((prev) => (prev.includes(idx) ? prev.filter((i) => i !== idx) : [...prev, idx]))
  }

  const allRanked = units.length > 0 && order.length === units.length

  const finish = async () => {
    if (!game || !allRanked) return
    const ranking: RankedUnit[] = order.map((unitIdx, place) => ({
      players: units[unitIdx],
      placement: place + 1,
      points: linearPoints(units.length, place),
    }))
    const reward = pickRandom(rewards)?.text ?? null
    const dare = ranking.length > 1 ? pickRandom(dares)?.text ?? null : null
    setSaving(true)
    try {
      await saveRound({ game, mode, ranking, reward, dare })
      setResult({ gameName: game.name, mode, ranking, reward, dare })
      onSaved()
    } catch (e) {
      alert(`Could not save round: ${(e as Error).message}`)
    } finally {
      setSaving(false)
    }
  }

  const closeResults = () => {
    setResult(null)
    setOrder([])
  }

  return (
    <section className="panel space-y-5 p-5">
      {/* Game picker */}
      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-display text-4xl text-gold-400">🎮 Games</h2>
          <button className="btn btn-ghost !py-1.5 text-sm" onClick={onEditGames}>
            ✏️ Edit games
          </button>
        </div>
        {games.length === 0 ? (
          <p className="text-white/60">No games yet — add some with “Edit games”.</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {games.map((g) => {
              const played = playedCount.get(g.id) ?? 0
              const active = g.id === gameId
              return (
                <button
                  key={g.id}
                  onClick={() => setGameId(g.id)}
                  className={`rounded-2xl px-4 py-2 text-left transition ${
                    active ? 'bg-holly-600 ring-2 ring-gold-400' : 'bg-white/10 hover:bg-white/20'
                  }`}
                >
                  <div className="text-lg font-black">{g.name}</div>
                  <div className="text-xs font-semibold uppercase tracking-wide text-white/70">
                    {g.mode === 'duo' ? '👯 Duos' : '🙋 Solo'}
                    {played > 0 && ` · ✓ played${played > 1 ? ` ×${played}` : ''}`}
                  </div>
                </button>
              )
            })}
          </div>
        )}
      </div>

      {game && (
        <div className="space-y-4 border-t border-white/10 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h3 className="text-3xl font-black">{game.name}</h3>
              <p className="text-white/70">
                {units.length === 0
                  ? 'Randomize the duos to begin.'
                  : `Tap ${mode === 'duo' ? 'teams' : 'players'} in finishing order — 1st place first. Tap again to undo.`}
              </p>
            </div>
            <div className="flex gap-2">
              {mode === 'duo' && (
                <button className="btn btn-red" onClick={shuffleDuos} disabled={players.length < 2}>
                  🎲 {units.length ? 'Re-shuffle duos' : 'Randomize duos'}
                </button>
              )}
              {order.length > 0 && (
                <button className="btn btn-ghost" onClick={() => setOrder([])}>
                  Clear
                </button>
              )}
            </div>
          </div>

          {units.length > 0 && (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
              {units.map((unit, idx) => {
                const place = order.indexOf(idx)
                const ranked = place >= 0
                return (
                  <button
                    key={unit.map((p) => p.id).join('-')}
                    onClick={() => toggleUnit(idx)}
                    className={`pop-in relative flex flex-col items-center gap-2 rounded-2xl p-3 transition ${
                      ranked
                        ? place === 0
                          ? 'bg-gold-400/30 ring-4 ring-gold-400'
                          : 'bg-pine-700 ring-2 ring-white/50'
                        : 'bg-white/5 hover:bg-white/15'
                    }`}
                  >
                    <div className="flex -space-x-4">
                      {unit.map((p) => (
                        <Avatar key={p.id} player={p} size={unit.length > 1 ? 64 : 80} />
                      ))}
                    </div>
                    <span className="w-full truncate text-center text-lg font-bold">
                      {unit.map((p) => p.name).join(' & ')}
                    </span>
                    {ranked && (
                      <span className="absolute -right-2 -top-2 rounded-full bg-holly-600 px-3 py-1 text-lg font-black shadow-lg">
                        {ordinal(place + 1)} · +{linearPoints(units.length, place)}
                      </span>
                    )}
                  </button>
                )
              })}
            </div>
          )}

          <button className="btn btn-gold w-full py-4 text-2xl" disabled={!allRanked || saving} onClick={finish}>
            {saving ? 'Saving…' : allRanked ? '✅ Finish round' : `Rank everyone (${order.length}/${units.length})`}
          </button>
        </div>
      )}

      {result && <RoundResults result={result} onClose={closeResults} />}
    </section>
  )
}
