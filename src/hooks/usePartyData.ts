import { useCallback, useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import type { Game, ListItem, Phase, Player, Round, Score } from '../lib/types'

export interface PartyData {
  players: Player[]
  games: Game[]
  rounds: Round[]
  scores: Score[]
  rewards: ListItem[]
  dares: ListItem[]
  phase: Phase
  activeGameId: string | null
}

const EMPTY: PartyData = {
  players: [],
  games: [],
  rounds: [],
  scores: [],
  rewards: [],
  dares: [],
  phase: 'lobby',
  activeGameId: null,
}

const TABLES = ['players', 'games', 'rounds', 'scores', 'rewards', 'dares', 'party_state']

/** Loads all party data and keeps it live via Supabase Realtime. */
export function usePartyData() {
  const [data, setData] = useState<PartyData>(EMPTY)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const refresh = useCallback(async () => {
    const [players, games, rounds, scores, rewards, dares, state] = await Promise.all([
      supabase.from('players').select('*').order('created_at'),
      supabase.from('games').select('*').order('sort_order').order('created_at'),
      supabase.from('rounds').select('*').order('created_at'),
      supabase.from('scores').select('*'),
      supabase.from('rewards').select('id,text').order('created_at'),
      supabase.from('dares').select('id,text').order('created_at'),
      supabase.from('party_state').select('phase,active_game_id').eq('id', 1).maybeSingle(),
    ])
    const firstError = [players, games, rounds, scores, rewards, dares, state].find((r) => r.error)?.error
    if (firstError) {
      setError(firstError.message)
    } else {
      setError(null)
      setData({
        players: players.data ?? [],
        games: games.data ?? [],
        rounds: rounds.data ?? [],
        scores: scores.data ?? [],
        rewards: rewards.data ?? [],
        dares: dares.data ?? [],
        phase: (state.data?.phase as Phase) ?? 'lobby',
        activeGameId: (state.data?.active_game_id as string | null) ?? null,
      })
    }
    setLoading(false)
  }, [])

  useEffect(() => {
    refresh()
    let timer: ReturnType<typeof setTimeout> | undefined
    const trigger = () => {
      clearTimeout(timer)
      timer = setTimeout(refresh, 150)
    }
    const channel = supabase.channel('party-changes')
    for (const table of TABLES) {
      channel.on('postgres_changes', { event: '*', schema: 'public', table }, trigger)
    }
    channel.subscribe()
    return () => {
      clearTimeout(timer)
      supabase.removeChannel(channel)
    }
  }, [refresh])

  return { ...data, loading, error, refresh }
}
