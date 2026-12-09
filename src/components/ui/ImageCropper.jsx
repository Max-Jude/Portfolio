import { useEffect, useRef, useState, useCallback } from 'react'
import Modal from './Modal'
import { encodeCanvas } from '../../lib/storage'

/** Drag to position, slide to zoom. Outputs a fixed-aspect image. */
export default function ImageCropper({ file, aspect = 4 / 5, outputWidth = 1000, onCancel, onConfirm }) {
  const FRAME_W = 280
  const FRAME_H = Math.round(FRAME_W / aspect)
  const [src, setSrc] = useState(null)
  const [natural, setNatural] = useState(null)
  const [zoom, setZoom] = useState(1)
  const [pos, setPos] = useState({ x: 0, y: 0 }) // image centre offset from frame centre, in frame px
  const [busy, setBusy] = useState(false)
  const imgRef = useRef(null)
  const drag = useRef(null)

  useEffect(() => {
    if (!file) return undefined
    const url = URL.createObjectURL(file)
    setSrc(url)
    setZoom(1)
    setPos({ x: 0, y: 0 })
    return () => URL.revokeObjectURL(url)
  }, [file])

  // Scale at zoom 1 = image just covers the frame
  const base = natural ? Math.max(FRAME_W / natural.w, FRAME_H / natural.h) : 1
  const scale = base * zoom

  const clamp = useCallback(
    (p, z = zoom) => {
      if (!natural) return p
      const s = base * z
      const maxX = Math.max(0, (natural.w * s - FRAME_W) / 2)
      const maxY = Math.max(0, (natural.h * s - FRAME_H) / 2)
      return { x: Math.min(maxX, Math.max(-maxX, p.x)), y: Math.min(maxY, Math.max(-maxY, p.y)) }
    },
    [natural, base, zoom, FRAME_W, FRAME_H]
  )

  const onPointerDown = (e) => {
    e.currentTarget.setPointerCapture?.(e.pointerId)
    drag.current = { x: e.clientX, y: e.clientY, start: pos }
  }
  const onPointerMove = (e) => {
    if (!drag.current) return
    setPos(clamp({ x: drag.current.start.x + e.clientX - drag.current.x, y: drag.current.start.y + e.clientY - drag.current.y }))
  }
  const onPointerUp = () => (drag.current = null)

  const onKeyDown = (e) => {
    const step = 12
    const d = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] }[e.key]
    if (d) {
      e.preventDefault()
      setPos((p) => clamp({ x: p.x + d[0], y: p.y + d[1] }))
    }
  }

  const changeZoom = (z) => {
    setZoom(z)
    setPos((p) => clamp(p, z))
  }

  const confirm = async () => {
    if (!natural || !imgRef.current) return
    setBusy(true)
    try {
      const outW = Math.min(outputWidth, Math.round(FRAME_W / scale))
      const outH = Math.round(outW / aspect)
      const canvas = document.createElement('canvas')
      canvas.width = outW
      canvas.height = outH
      // Source rectangle (in natural pixels) visible inside the frame
      const sw = FRAME_W / scale
      const sh = FRAME_H / scale
      const sx = natural.w / 2 - pos.x / scale - sw / 2
      const sy = natural.h / 2 - pos.y / scale - sh / 2
      canvas.getContext('2d').drawImage(imgRef.current, sx, sy, sw, sh, 0, 0, outW, outH)
      const blob = await encodeCanvas(canvas, 0.88)
      await onConfirm(blob)
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={Boolean(file)}
      onClose={busy ? undefined : onCancel}
      title="Adjust your photo"
      description="Drag to reposition. Use the slider to zoom."
      size="sm"
      footer={
        <>
          <button className="btn btn-secondary" onClick={onCancel} disabled={busy}>Cancel</button>
          <button className="btn btn-primary" onClick={confirm} disabled={busy || !natural}>
            {busy ? 'Uploading…' : 'Save photo'}
          </button>
        </>
      }
    >
      <div className="flex flex-col items-center gap-5">
        <div
          className="relative cursor-grab touch-none select-none overflow-hidden rounded-xl bg-surface-2 outline-none ring-1 ring-line focus-visible:ring-2 focus-visible:ring-accent active:cursor-grabbing"
          style={{ width: FRAME_W, height: FRAME_H }}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerCancel={onPointerUp}
          onKeyDown={onKeyDown}
          tabIndex={0}
          role="group"
          aria-label="Photo crop area. Use arrow keys to reposition."
          data-testid="crop-frame"
        >
          {src && (
            <img
              ref={imgRef}
              src={src}
              alt="Selected photo preview"
              draggable={false}
              onLoad={(e) => setNatural({ w: e.currentTarget.naturalWidth, h: e.currentTarget.naturalHeight })}
              style={{
                position: 'absolute',
                left: '50%',
                top: '50%',
                width: natural ? natural.w * scale : 'auto',
                height: natural ? natural.h * scale : 'auto',
                maxWidth: 'none',
                transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px))`,
              }}
            />
          )}
        </div>
        <label className="flex w-full max-w-[280px] items-center gap-3 text-sm text-ink-2">
          Zoom
          <input
            type="range"
            min="1"
            max="3"
            step="0.01"
            value={zoom}
            onChange={(e) => changeZoom(Number(e.target.value))}
            className="h-1.5 flex-1 accent-[var(--accent)]"
            aria-label="Zoom"
          />
        </label>
      </div>
    </Modal>
  )
}
