import { useCallback, useEffect, useRef, useState } from 'react'
import { checkInPlayer } from '../lib/api'
import Modal from './Modal'

const PHOTO_SIZE = 512

/** Draws a centered square crop of the source onto a canvas and returns a JPEG blob. */
function squareJpeg(
  source: CanvasImageSource,
  srcW: number,
  srcH: number,
  mirror: boolean,
): Promise<Blob> {
  const canvas = document.createElement('canvas')
  canvas.width = PHOTO_SIZE
  canvas.height = PHOTO_SIZE
  const ctx = canvas.getContext('2d')!
  const side = Math.min(srcW, srcH)
  const sx = (srcW - side) / 2
  const sy = (srcH - side) / 2
  if (mirror) {
    ctx.translate(PHOTO_SIZE, 0)
    ctx.scale(-1, 1)
  }
  ctx.drawImage(source, sx, sy, side, side, 0, 0, PHOTO_SIZE, PHOTO_SIZE)
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error('Could not process photo'))), 'image/jpeg', 0.85),
  )
}

function loadImage(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve(img)
    img.onerror = () => reject(new Error('Could not read that image'))
    img.src = URL.createObjectURL(file)
  })
}

interface Props {
  onClose: () => void
  onDone: () => void
}

export default function CheckInModal({ onClose, onDone }: Props) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const streamRef = useRef<MediaStream | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const [cameraError, setCameraError] = useState<string | null>(null)
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [name, setName] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const stopCamera = useCallback(() => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
  }, [])

  const startCamera = useCallback(async () => {
    setCameraError(null)
    if (!navigator.mediaDevices?.getUserMedia) {
      setCameraError('Camera not available in this browser — upload a photo instead.')
      return
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: { ideal: 1280 }, height: { ideal: 720 } },
        audio: false,
      })
      streamRef.current = stream
      if (videoRef.current) {
        videoRef.current.srcObject = stream
        await videoRef.current.play().catch(() => {})
      }
    } catch {
      setCameraError('Could not access the camera — allow access or upload a photo instead.')
    }
  }, [])

  useEffect(() => {
    startCamera()
    return stopCamera
  }, [startCamera, stopCamera])

  useEffect(() => {
    if (!photo) {
      setPreview(null)
      return
    }
    const url = URL.createObjectURL(photo)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [photo])

  const capture = async () => {
    const video = videoRef.current
    if (!video || !video.videoWidth) return
    setPhoto(await squareJpeg(video, video.videoWidth, video.videoHeight, true))
    stopCamera()
  }

  const retake = () => {
    setPhoto(null)
    startCamera()
  }

  const onFile = async (file: File | undefined) => {
    if (!file) return
    try {
      const img = await loadImage(file)
      setPhoto(await squareJpeg(img, img.naturalWidth, img.naturalHeight, false))
      URL.revokeObjectURL(img.src)
      stopCamera()
    } catch (e) {
      setError((e as Error).message)
    }
  }

  const submit = async () => {
    if (!photo || !name.trim()) return
    setSaving(true)
    setError(null)
    try {
      await checkInPlayer(name, photo)
      onDone()
    } catch (e) {
      setError((e as Error).message)
      setSaving(false)
    }
  }

  return (
    <Modal title="📸 Guest Check-In" onClose={onClose}>
      <div className="space-y-4">
        <div className="relative mx-auto aspect-square w-full max-w-sm overflow-hidden rounded-3xl border-4 border-gold-400/70 bg-black">
          {preview ? (
            <img src={preview} alt="Preview" className="h-full w-full object-cover" />
          ) : cameraError ? (
            <div className="flex h-full items-center justify-center p-6 text-center text-white/80">{cameraError}</div>
          ) : (
            <video
              ref={videoRef}
              playsInline
              muted
              className="h-full w-full object-cover"
              style={{ transform: 'scaleX(-1)' }}
            />
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-3">
          {preview ? (
            <button className="btn btn-ghost" onClick={retake}>
              🔁 Retake
            </button>
          ) : (
            !cameraError && (
              <button className="btn btn-red text-lg" onClick={capture}>
                📸 Snap photo
              </button>
            )
          )}
          <button className="btn btn-ghost" onClick={() => fileRef.current?.click()}>
            🖼️ Upload photo
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            capture="user"
            className="hidden"
            onChange={(e) => onFile(e.target.files?.[0])}
          />
        </div>

        <input
          className="input text-xl"
          placeholder="Guest name"
          value={name}
          maxLength={30}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />

        {error && <p className="rounded-xl bg-holly-600/30 p-3 text-sm">⚠️ {error}</p>}

        <button
          className="btn btn-gold w-full text-xl"
          disabled={!photo || !name.trim() || saving}
          onClick={submit}
        >
          {saving ? 'Checking in…' : '🎄 Check in'}
        </button>
      </div>
    </Modal>
  )
}
