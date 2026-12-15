import { useEffect } from 'react'
import { resolveGameBgCss } from '../lib/backgrounds'
import type { Game } from '../lib/types'

interface Props {
  game: Game
  onContinue: () => void
}

const DEFAULT_BG =
  'radial-gradient(ellipse at top, rgba(200, 30, 58, 0.4), transparent 60%), radial-gradient(ellipse at bottom, rgba(17, 86, 54, 0.65), transparent 70%), #04170f'

export default function GameIntroScreen({ game, onContinue }: Props) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault()
        onContinue()
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onContinue])

  const customBgCss = resolveGameBgCss(game)

  return (
    <div
      className="fixed inset-0 z-40 flex flex-col items-center justify-center overflow-hidden p-6 text-center"
      style={!game.bg_url ? { background: customBgCss ?? DEFAULT_BG } : { backgroundColor: '#04170f' }}
    >
      {/* Full-screen picture when set */}
      {game.bg_url && (
        <>
          <img
            src={game.bg_url}
            alt={game.name}
            className="pointer-events-none absolute inset-0 h-full w-full object-cover"
            draggable={false}
          />
          <div
            className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-black/35"
            aria-hidden
          />
        </>
      )}

      {/* Top-right close button */}
      <button
        className="btn btn-ghost absolute right-5 top-5 z-10 !px-4 !py-2 text-xl backdrop-blur-md"
        onClick={onContinue}
        aria-label="Close game intro"
      >
        ✕
      </button>

      {/* Main title, description, and CTA */}
      <div className="pop-in relative z-10 flex max-w-4xl flex-col items-center gap-6">
        <span className="rounded-full border border-white/25 bg-black/50 px-5 py-1.5 text-base font-black uppercase tracking-widest text-gold-300 backdrop-blur-md">
          {game.mode === 'duo' ? '👯 Duos Game' : '🙋 Solo Game'}
        </span>

        <h2
          className="font-display text-6xl leading-tight text-gold-400 sm:text-7xl md:text-9xl"
          style={{ textShadow: '0 6px 28px rgba(0, 0, 0, 0.9)' }}
        >
          {game.name}
        </h2>

        {game.description && (
          <p className="max-w-3xl whitespace-pre-line rounded-3xl border border-white/15 bg-black/55 px-8 py-6 text-xl leading-relaxed font-semibold text-white/95 shadow-2xl backdrop-blur-md sm:text-2xl md:text-3xl">
            {game.description}
          </p>
        )}

        <button
          className="btn btn-gold mt-2 px-10 py-4 text-2xl shadow-2xl"
          onClick={onContinue}
          autoFocus
        >
          🎮 Continue to scoring ➜
        </button>
      </div>
    </div>
  )
}
