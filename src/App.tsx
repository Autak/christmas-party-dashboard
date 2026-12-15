import { useState } from 'react'
import CheckInModal from './components/CheckInModal'
import EmoteBackground from './components/EmoteBackground'
import GameBoard from './components/GameBoard'
import Leaderboard from './components/Leaderboard'
import Lobby from './components/Lobby'
import ResetModal from './components/ResetModal'
import SettingsModal from './components/SettingsModal'
import { usePartyData } from './hooks/usePartyData'
import { isConfigured } from './lib/supabase'

function SetupNotice() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="panel max-w-xl space-y-3 p-8">
        <h1 className="font-display text-4xl text-gold-400">🎄 Almost ready!</h1>
        <p>Supabase isn’t configured yet. Set these environment variables and restart / redeploy:</p>
        <pre className="rounded-xl bg-black/40 p-4 text-sm">
          VITE_SUPABASE_URL=...{'\n'}VITE_SUPABASE_ANON_KEY=...
        </pre>
        <p className="text-white/70">See README.md for the full setup.</p>
      </div>
    </div>
  )
}

function Dashboard() {
  const party = usePartyData()
  const [showCheckIn, setShowCheckIn] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showReset, setShowReset] = useState(false)

  return (
    <div className="relative min-h-screen">
      <EmoteBackground players={party.players} />

      <div className="relative z-10 flex min-h-screen flex-col gap-6 p-4 md:p-6">
        <header className="panel flex flex-wrap items-center justify-between gap-3 px-6 py-3">
          <h1 className="font-display text-4xl text-white md:text-5xl">
            🎄 Christmas Party <span className="text-gold-400">Dashboard</span>
          </h1>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-white/10 px-4 py-1.5 text-sm font-black uppercase tracking-wider">
              {party.phase === 'lobby' ? '🛎️ Lobby' : '🎮 Games on'} · {party.players.length} guests
            </span>
            <button className="btn btn-ghost" onClick={() => setShowSettings(true)}>
              ⚙️ Games & Lists
            </button>
            <button className="btn btn-ghost" onClick={() => setShowReset(true)}>
              🔄 Reset
            </button>
          </div>
        </header>

        {party.error && (
          <div className="panel border-holly-500! p-4 text-lg">
            ⚠️ Could not reach Supabase: {party.error}. Did you run <code>supabase/schema.sql</code>?
          </div>
        )}

        {party.loading ? (
          <div className="flex flex-1 items-center justify-center font-display text-4xl text-gold-400">
            Loading the party… 🎅
          </div>
        ) : party.phase === 'lobby' ? (
          <Lobby players={party.players} onCheckIn={() => setShowCheckIn(true)} onChanged={party.refresh} />
        ) : (
          <main className="grid flex-1 gap-6 lg:grid-cols-[2fr_1fr]">
            <GameBoard
              games={party.games}
              players={party.players}
              rounds={party.rounds}
              rewards={party.rewards}
              dares={party.dares}
              onSaved={party.refresh}
              onEditGames={() => setShowSettings(true)}
            />
            <Leaderboard players={party.players} scores={party.scores} />
          </main>
        )}
      </div>

      {showCheckIn && (
        <CheckInModal
          onClose={() => setShowCheckIn(false)}
          onDone={() => {
            setShowCheckIn(false)
            party.refresh()
          }}
        />
      )}
      {showSettings && (
        <SettingsModal
          games={party.games}
          rewards={party.rewards}
          dares={party.dares}
          onClose={() => setShowSettings(false)}
          onChanged={party.refresh}
        />
      )}
      {showReset && (
        <ResetModal
          players={party.players}
          onClose={() => setShowReset(false)}
          onDone={() => {
            setShowReset(false)
            party.refresh()
          }}
        />
      )}
    </div>
  )
}

export default function App() {
  return isConfigured ? <Dashboard /> : <SetupNotice />
}
