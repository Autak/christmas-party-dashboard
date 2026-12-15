import { useRef, useState } from 'react'
import { clearGameBackground, setGameBackgroundColor, uploadGameBackground } from '../lib/api'
import { BG_PRESETS, getPreset } from '../lib/backgrounds'
import type { Game } from '../lib/types'

interface Props {
  game: Game
  onChanged: () => void
}

export default function GameBackgroundPicker({ game, onChanged }: Props) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)

  const hasCustom = Boolean(game.bg_url || game.bg_color)
  const isHex = Boolean(game.bg_color && !getPreset(game.bg_color) && /^#[0-9a-f]{6}$/i.test(game.bg_color))

  const handleAction = async (fn: () => Promise<void>) => {
    setBusy(true)
    try {
      await fn()
      onChanged()
    } catch (e) {
      alert((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const onFile = (file: File | undefined) => {
    if (!file) return
    if (fileRef.current) fileRef.current.value = ''
    handleAction(() => uploadGameBackground(game, file))
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {/* Default Pine swatch */}
      <button
        type="button"
        disabled={busy}
        title="Default Christmas Pine"
        onClick={() => handleAction(() => clearGameBackground(game))}
        className={`h-7 w-7 rounded-full border-2 transition ${
          !hasCustom ? 'scale-110 border-gold-400 ring-2 ring-gold-400/50' : 'border-white/30 hover:border-white/80'
        }`}
        style={{ background: 'linear-gradient(135deg, #115636, #04170f)' }}
        aria-label="Default background"
      />

      {/* Preset festive themes */}
      {BG_PRESETS.map((preset) => {
        const active = !game.bg_url && game.bg_color === preset.id
        return (
          <button
            key={preset.id}
            type="button"
            disabled={busy}
            title={preset.label}
            onClick={() => handleAction(() => setGameBackgroundColor(game, preset.id))}
            className={`h-7 w-7 rounded-full border-2 transition ${
              active ? 'scale-110 border-gold-400 ring-2 ring-gold-400/50' : 'border-white/30 hover:border-white/80'
            }`}
            style={{ background: preset.swatch }}
            aria-label={preset.label}
          />
        )
      })}

      {/* Custom color picker */}
      <label
        title="Custom color"
        className={`relative flex h-7 w-7 cursor-pointer items-center justify-center overflow-hidden rounded-full border-2 text-xs transition ${
          !game.bg_url && isHex ? 'scale-110 border-gold-400 ring-2 ring-gold-400/50' : 'border-white/30 hover:border-white/80'
        }`}
        style={{ background: isHex ? game.bg_color! : 'conic-gradient(red, yellow, lime, cyan, blue, magenta, red)' }}
      >
        <input
          type="color"
          disabled={busy}
          value={isHex ? game.bg_color! : '#c81e3a'}
          onChange={(e) => handleAction(() => setGameBackgroundColor(game, e.target.value))}
          className="absolute inset-0 cursor-pointer opacity-0"
          aria-label="Pick custom background color"
        />
      </label>

      {/* Upload custom image */}
      <button
        type="button"
        disabled={busy}
        onClick={() => fileRef.current?.click()}
        className="btn btn-ghost !px-3 !py-1 text-xs"
      >
        {busy ? '⏳ Uploading…' : game.bg_url ? '🖼️ Change image' : '🖼️ Upload image'}
      </button>
      <input
        ref={fileRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => onFile(e.target.files?.[0])}
      />

      {/* Thumbnail + reset button when custom image/bg is active */}
      {game.bg_url && (
        <img
          src={game.bg_url}
          alt={`${game.name} background`}
          className="h-7 w-11 rounded-md border border-gold-400/70 object-cover"
        />
      )}
      {hasCustom && (
        <button
          type="button"
          disabled={busy}
          onClick={() => handleAction(() => clearGameBackground(game))}
          className="btn btn-ghost !px-2.5 !py-1 text-xs text-white/70 hover:text-white"
          title="Reset to default background"
        >
          Reset
        </button>
      )}
    </div>
  )
}
