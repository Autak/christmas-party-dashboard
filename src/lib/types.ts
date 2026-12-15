export type Phase = 'lobby' | 'playing'
export type GameMode = 'solo' | 'duo'

export interface Player {
  id: string
  name: string
  photo_url: string | null
  photo_path: string | null
  created_at: string
}

export interface Game {
  id: string
  name: string
  description: string | null
  mode: GameMode
  sort_order: number
  bg_url: string | null
  bg_path: string | null
  bg_color: string | null
}

export interface Round {
  id: string
  game_id: string | null
  game_name: string
  mode: GameMode
  reward: string | null
  dare: string | null
  created_at: string
}

export interface Score {
  id: string
  round_id: string
  player_id: string
  team: number
  placement: number
  points: number
}

export interface ListItem {
  id: string
  text: string
}

export type ListTable = 'rewards' | 'dares'

/** A competing unit in a round: one player (solo) or a duo/trio (group). */
export type Unit = Player[]

export interface RankedUnit {
  players: Player[]
  placement: number // 1-based
  points: number
}

export interface RoundResult {
  roundId: string
  gameName: string
  mode: GameMode
  ranking: RankedUnit[]
  reward: string | null
  dare: string | null
}
