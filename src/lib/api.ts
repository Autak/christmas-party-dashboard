import { prepareBackgroundFile } from './backgrounds'
import { BG_BUCKET, PHOTO_BUCKET, supabase } from './supabase'
import type { Game, GameMode, ListTable, Phase, Player, RankedUnit, Round } from './types'

function check<T>(res: { data: T; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message)
  return res.data
}

// ---------- Players ----------

export async function checkInPlayer(name: string, photo: Blob): Promise<void> {
  const path = `${crypto.randomUUID()}.jpg`
  check(
    await supabase.storage
      .from(PHOTO_BUCKET)
      .upload(path, photo, { contentType: 'image/jpeg', upsert: false }),
  )
  const { data } = supabase.storage.from(PHOTO_BUCKET).getPublicUrl(path)
  check(
    await supabase.from('players').insert({ name: name.trim(), photo_url: data.publicUrl, photo_path: path }),
  )
}

export async function deletePlayer(player: Player): Promise<void> {
  check(await supabase.from('players').delete().eq('id', player.id))
  if (player.photo_path) await supabase.storage.from(PHOTO_BUCKET).remove([player.photo_path])
}

// ---------- Party state ----------

export async function setPhase(phase: Phase): Promise<void> {
  check(
    await supabase
      .from('party_state')
      .upsert({ id: 1, phase, updated_at: new Date().toISOString() }),
  )
}

export async function setActiveGame(activeGameId: string | null): Promise<void> {
  check(
    await supabase
      .from('party_state')
      .update({ active_game_id: activeGameId, updated_at: new Date().toISOString() })
      .eq('id', 1),
  )
}

// ---------- Games ----------

export async function addGame(name: string, sortOrder: number): Promise<void> {
  check(await supabase.from('games').insert({ name, mode: 'solo', sort_order: sortOrder }))
}

export async function updateGame(
  id: string,
  patch: Partial<Pick<Game, 'name' | 'description' | 'mode' | 'bg_url' | 'bg_path' | 'bg_color'>>,
): Promise<void> {
  check(await supabase.from('games').update(patch).eq('id', id))
}

export async function uploadGameBackground(game: Game, file: File): Promise<void> {
  const { blob, ext, contentType } = await prepareBackgroundFile(file)
  const path = `${game.id}-${crypto.randomUUID()}.${ext}`
  check(
    await supabase.storage
      .from(BG_BUCKET)
      .upload(path, blob, { contentType, upsert: false }),
  )
  const { data } = supabase.storage.from(BG_BUCKET).getPublicUrl(path)
  try {
    check(
      await supabase
        .from('games')
        .update({ bg_url: data.publicUrl, bg_path: path, bg_color: null })
        .eq('id', game.id),
    )
  } catch (e) {
    await supabase.storage.from(BG_BUCKET).remove([path])
    throw e
  }
  if (game.bg_path) await supabase.storage.from(BG_BUCKET).remove([game.bg_path])
}

export async function setGameBackgroundColor(game: Game, color: string | null): Promise<void> {
  check(
    await supabase
      .from('games')
      .update({ bg_color: color, bg_url: null, bg_path: null })
      .eq('id', game.id),
  )
  if (game.bg_path) await supabase.storage.from(BG_BUCKET).remove([game.bg_path])
}

export async function clearGameBackground(game: Game): Promise<void> {
  await setGameBackgroundColor(game, null)
}

export async function deleteGame(game: Game): Promise<void> {
  check(await supabase.from('games').delete().eq('id', game.id))
  if (game.bg_path) await supabase.storage.from(BG_BUCKET).remove([game.bg_path])
}

// ---------- Rewards / Dares ----------

export async function addListItem(table: ListTable, text: string): Promise<void> {
  check(await supabase.from(table).insert({ text: text.trim() }))
}

export async function updateListItem(table: ListTable, id: string, text: string): Promise<void> {
  check(await supabase.from(table).update({ text: text.trim() }).eq('id', id))
}

export async function deleteListItem(table: ListTable, id: string): Promise<void> {
  check(await supabase.from(table).delete().eq('id', id))
}

// ---------- Rounds ----------

export async function saveRound(params: {
  game: Game
  mode: GameMode
  ranking: RankedUnit[]
  reward: string | null
  dare: string | null
}): Promise<string> {
  const round = check(
    await supabase
      .from('rounds')
      .insert({
        game_id: params.game.id,
        game_name: params.game.name,
        mode: params.mode,
        reward: params.reward,
        dare: params.dare,
      })
      .select('id')
      .single(),
  ) as { id: string }

  const rows = params.ranking.flatMap((unit, teamIdx) =>
    unit.players.map((p) => ({
      round_id: round.id,
      player_id: p.id,
      team: teamIdx + 1,
      placement: unit.placement,
      points: unit.points,
    })),
  )
  const res = await supabase.from('scores').insert(rows)
  if (res.error) {
    await supabase.from('rounds').delete().eq('id', round.id)
    throw new Error(res.error.message)
  }
  return round.id
}

export async function updateRound(
  roundId: string,
  patch: Partial<Pick<Round, 'reward' | 'dare'>>,
): Promise<void> {
  check(await supabase.from('rounds').update(patch).eq('id', roundId))
}

// ---------- Reset ----------

/** Deletes all rounds (and their scores via cascade). Players stay. */
export async function resetScores(): Promise<void> {
  check(await supabase.from('rounds').delete().not('id', 'is', null))
}

/** Wipes scores, players and their photos, and returns to the lobby. */
export async function wipeParty(players: Player[]): Promise<void> {
  await resetScores()
  check(await supabase.from('players').delete().not('id', 'is', null))
  const paths = players.map((p) => p.photo_path).filter((p): p is string => Boolean(p))
  if (paths.length) await supabase.storage.from(PHOTO_BUCKET).remove(paths)
  await setPhase('lobby')
}
