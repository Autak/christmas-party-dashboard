import { useState } from 'react'
import { resetScores, wipeParty } from '../lib/api'
import type { Player } from '../lib/types'
import Modal from './Modal'

const RESET_PIN = '0000'

interface Props {
  players: Player[]
  onClose: () => void
  onDone: () => void
}

export default function ResetModal({ players, onClose, onDone }: Props) {
  const [pin, setPin] = useState('')
  const [unlocked, setUnlocked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const unlock = () => {
    if (pin === RESET_PIN) {
      setUnlocked(true)
      setError(null)
    } else {
      setError('Wrong code 🎅')
      setPin('')
    }
  }

  const doReset = async (kind: 'scores' | 'all') => {
    const msg =
      kind === 'scores'
        ? 'Reset all scores? Players stay checked in.'
        : 'Start a new party? This removes ALL players, photos and scores.'
    if (!confirm(msg)) return
    setBusy(true)
    try {
      if (kind === 'scores') await resetScores()
      else await wipeParty(players)
      onDone()
    } catch (e) {
      setError((e as Error).message)
      setBusy(false)
    }
  }

  return (
    <Modal title="🔄 Reset party" onClose={onClose}>
      {!unlocked ? (
        <div className="space-y-4">
          <p className="text-white/80">Enter the host code to continue.</p>
          <input
            className="input text-center text-4xl tracking-[0.5em]"
            type="password"
            inputMode="numeric"
            autoFocus
            maxLength={4}
            value={pin}
            onChange={(e) => setPin(e.target.value.replace(/\D/g, ''))}
            onKeyDown={(e) => e.key === 'Enter' && unlock()}
          />
          {error && <p className="text-center font-bold text-holly-500">{error}</p>}
          <button className="btn btn-gold w-full text-xl" onClick={unlock} disabled={pin.length !== 4}>
            Unlock
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          <button className="btn btn-gold w-full flex-col !items-start !rounded-2xl p-4 text-left" disabled={busy} onClick={() => doReset('scores')}>
            <span className="text-xl">🧮 Reset scores only</span>
            <span className="text-sm font-semibold opacity-80">Keep everyone checked in, clear all rounds and points.</span>
          </button>
          <button className="btn btn-red w-full flex-col !items-start !rounded-2xl p-4 text-left" disabled={busy} onClick={() => doReset('all')}>
            <span className="text-xl">🎄 New party</span>
            <span className="text-sm font-semibold opacity-80">Wipe players, photos and scores, and go back to the lobby.</span>
          </button>
          {error && <p className="text-center font-bold text-holly-500">{error}</p>}
        </div>
      )}
    </Modal>
  )
}
