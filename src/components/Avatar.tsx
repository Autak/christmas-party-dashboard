import type { Player } from '../lib/types'

interface Props {
  player: Player
  size?: number
  className?: string
}

export default function Avatar({ player, size = 48, className = '' }: Props) {
  const style = { width: size, height: size, minWidth: size }
  if (player.photo_url) {
    return (
      <img
        src={player.photo_url}
        alt={player.name}
        style={style}
        className={`rounded-full object-cover border-2 border-white/70 shadow-lg ${className}`}
        draggable={false}
      />
    )
  }
  return (
    <div
      style={{ ...style, fontSize: size * 0.45 }}
      className={`rounded-full bg-holly-600 border-2 border-white/70 flex items-center justify-center font-black ${className}`}
    >
      {player.name.charAt(0).toUpperCase()}
    </div>
  )
}
