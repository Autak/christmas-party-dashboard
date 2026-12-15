import type { Game } from './types'

export interface BgPreset {
  id: string
  label: string
  swatch: string
  css: string
}

export const BG_PRESETS: BgPreset[] = [
  {
    id: 'crimson',
    label: 'Santa Crimson',
    swatch: 'linear-gradient(135deg, #b91c1c, #7f1d1d)',
    css: 'radial-gradient(ellipse at top, rgba(246, 201, 69, 0.35), transparent 55%), radial-gradient(ellipse at bottom, rgba(220, 38, 38, 0.65), transparent 70%), #2a060b',
  },
  {
    id: 'frost',
    label: 'Winter Frost',
    swatch: 'linear-gradient(135deg, #0284c7, #1e3a8a)',
    css: 'radial-gradient(ellipse at top, rgba(125, 211, 252, 0.35), transparent 55%), radial-gradient(ellipse at bottom, rgba(3, 105, 161, 0.65), transparent 70%), #041527',
  },
  {
    id: 'gold',
    label: 'Golden Gala',
    swatch: 'linear-gradient(135deg, #d97706, #78350f)',
    css: 'radial-gradient(ellipse at top, rgba(251, 191, 36, 0.4), transparent 55%), radial-gradient(ellipse at bottom, rgba(180, 83, 9, 0.55), transparent 70%), #1c1004',
  },
  {
    id: 'midnight',
    label: 'Silent Night',
    swatch: 'linear-gradient(135deg, #6d28d9, #1e1b4b)',
    css: 'radial-gradient(ellipse at top, rgba(167, 139, 250, 0.35), transparent 55%), radial-gradient(ellipse at bottom, rgba(91, 33, 182, 0.6), transparent 70%), #0e0720',
  },
  {
    id: 'fireplace',
    label: 'Cozy Fireplace',
    swatch: 'linear-gradient(135deg, #ea580c, #7c2d12)',
    css: 'radial-gradient(ellipse at top, rgba(251, 146, 60, 0.38), transparent 55%), radial-gradient(ellipse at bottom, rgba(194, 65, 12, 0.6), transparent 70%), #1f0c05',
  },
  {
    id: 'emerald',
    label: 'Grinch Glow',
    swatch: 'linear-gradient(135deg, #16a34a, #14532d)',
    css: 'radial-gradient(ellipse at top, rgba(74, 222, 128, 0.35), transparent 55%), radial-gradient(ellipse at bottom, rgba(21, 128, 61, 0.65), transparent 70%), #031f0c',
  },
]

export function getPreset(id: string | null | undefined): BgPreset | undefined {
  return id ? BG_PRESETS.find((p) => p.id === id) : undefined
}

/** Returns CSS background value for a game's color/theme setting (excluding image). */
export function resolveGameBgCss(game: Pick<Game, 'bg_color'> | null | undefined): string | null {
  const color = game?.bg_color
  if (!color) return null
  const preset = getPreset(color)
  if (preset) return preset.css
  if (/^#[0-9a-f]{6}$/i.test(color)) {
    return `radial-gradient(ellipse at top, ${color}bb, transparent 65%), radial-gradient(ellipse at bottom, ${color}88, transparent 75%), #070b0a`
  }
  return null
}

/** Resize static images up to 1920px JPEG; keep animated GIFs intact. */
export async function prepareBackgroundFile(file: File): Promise<{ blob: Blob; ext: string; contentType: string }> {
  if (file.type === 'image/gif') {
    if (file.size > 10 * 1024 * 1024) throw new Error('GIF must be under 10 MB')
    return { blob: file, ext: 'gif', contentType: 'image/gif' }
  }
  const url = URL.createObjectURL(file)
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image()
      el.onload = () => resolve(el)
      el.onerror = () => reject(new Error('Could not read that image'))
      el.src = url
    })
    const maxDim = 1920
    const scale = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight))
    const w = Math.max(1, Math.round(img.naturalWidth * scale))
    const h = Math.max(1, Math.round(img.naturalHeight * scale))
    const canvas = document.createElement('canvas')
    canvas.width = w
    canvas.height = h
    const ctx = canvas.getContext('2d')!
    ctx.drawImage(img, 0, 0, w, h)
    const blob = await new Promise<Blob>((resolve, reject) =>
      canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process image'))), 'image/jpeg', 0.85),
    )
    return { blob, ext: 'jpg', contentType: 'image/jpeg' }
  } finally {
    URL.revokeObjectURL(url)
  }
}
