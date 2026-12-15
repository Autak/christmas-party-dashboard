import { useState } from 'react'
import {
  addGame,
  addListItem,
  deleteGame,
  deleteListItem,
  updateGame,
  updateListItem,
} from '../lib/api'
import type { Game, GameMode, ListItem, ListTable } from '../lib/types'
import GameBackgroundPicker from './GameBackgroundPicker'
import Modal from './Modal'

type Tab = 'games' | ListTable

interface Props {
  games: Game[]
  rewards: ListItem[]
  dares: ListItem[]
  initialTab?: Tab
  onClose: () => void
  onChanged: () => void
}

const run = async (fn: () => Promise<void>, after: () => void) => {
  try {
    await fn()
  } catch (e) {
    alert((e as Error).message)
  }
  after()
}

function GamesEditor({ games, onChanged }: { games: Game[]; onChanged: () => void }) {
  const add = () =>
    run(() => addGame(`Game ${games.length + 1}`, Math.max(0, ...games.map((g) => g.sort_order)) + 1), onChanged)

  return (
    <div className="space-y-3">
      {games.map((g) => (
        <div key={g.id} className="space-y-2 rounded-2xl bg-white/5 p-3">
          <div className="flex items-center gap-2">
            <input
              className="input text-lg"
              defaultValue={g.name}
              onBlur={(e) => {
                const name = e.target.value.trim()
                if (name && name !== g.name) run(() => updateGame(g.id, { name }), onChanged)
                else e.target.value = g.name
              }}
              onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
            />
            <select
              className="input !w-36"
              value={g.mode}
              onChange={(e) => run(() => updateGame(g.id, { mode: e.target.value as GameMode }), onChanged)}
            >
              <option value="solo" className="text-black">🙋 Solo</option>
              <option value="duo" className="text-black">👯 Duos</option>
            </select>
            <button
              className="btn btn-ghost !px-3"
              aria-label={`Delete ${g.name}`}
              onClick={() => confirm(`Delete "${g.name}"?`) && run(() => deleteGame(g), onChanged)}
            >
              🗑️
            </button>
          </div>
          <textarea
            className="input resize-none text-sm"
            rows={2}
            placeholder="Game description or rules (shown on full-screen intro)…"
            defaultValue={g.description ?? ''}
            onBlur={(e) => {
              const description = e.target.value.trim() || null
              if (description !== (g.description ?? null)) run(() => updateGame(g.id, { description }), onChanged)
            }}
          />
          <div className="flex flex-wrap items-center gap-2 pl-1">
            <span className="text-xs font-bold uppercase tracking-wider text-white/60">Background:</span>
            <GameBackgroundPicker game={g} onChanged={onChanged} />
          </div>
        </div>
      ))}
      <button className="btn btn-red mt-2" onClick={add}>
        ＋ Add game
      </button>
    </div>
  )
}

function ListEditor({ table, items, onChanged }: { table: ListTable; items: ListItem[]; onChanged: () => void }) {
  const [draft, setDraft] = useState('')
  const add = () => {
    if (!draft.trim()) return
    run(() => addListItem(table, draft), onChanged)
    setDraft('')
  }

  return (
    <div className="space-y-2">
      {items.map((item) => (
        <div key={item.id} className="flex items-center gap-2">
          <input
            className="input"
            defaultValue={item.text}
            onBlur={(e) => {
              const text = e.target.value.trim()
              if (text && text !== item.text) run(() => updateListItem(table, item.id, text), onChanged)
              else e.target.value = item.text
            }}
            onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
          />
          <button
            className="btn btn-ghost !px-3"
            aria-label="Delete"
            onClick={() => run(() => deleteListItem(table, item.id), onChanged)}
          >
            🗑️
          </button>
        </div>
      ))}
      {items.length === 0 && <p className="text-white/60">The list is empty.</p>}
      <div className="flex gap-2 pt-2">
        <input
          className="input"
          placeholder={table === 'rewards' ? 'New reward…' : 'New dare…'}
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && add()}
        />
        <button className="btn btn-red" onClick={add} disabled={!draft.trim()}>
          ＋ Add
        </button>
      </div>
    </div>
  )
}

const TABS: { id: Tab; label: string }[] = [
  { id: 'games', label: '🎮 Games' },
  { id: 'rewards', label: '🎁 Rewards' },
  { id: 'dares', label: '🎯 Dares' },
]

export default function SettingsModal({ games, rewards, dares, initialTab = 'games', onClose, onChanged }: Props) {
  const [tab, setTab] = useState<Tab>(initialTab)

  return (
    <Modal title="⚙️ Games & Lists" onClose={onClose} wide={tab === 'games'}>
      <div className="mb-4 flex gap-2">
        {TABS.map((t) => (
          <button
            key={t.id}
            className={`btn !px-4 !py-2 ${tab === t.id ? 'btn-gold' : 'btn-ghost'}`}
            onClick={() => setTab(t.id)}
          >
            {t.label}
          </button>
        ))}
      </div>
      {tab === 'games' && <GamesEditor games={games} onChanged={onChanged} />}
      {tab === 'rewards' && <ListEditor key="rewards" table="rewards" items={rewards} onChanged={onChanged} />}
      {tab === 'dares' && <ListEditor key="dares" table="dares" items={dares} onChanged={onChanged} />}
    </Modal>
  )
}
