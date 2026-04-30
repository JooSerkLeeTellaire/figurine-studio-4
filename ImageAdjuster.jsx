import { useState, useCallback } from 'react'
import {
  DEFAULT_ADJUSTMENTS,
  buildFilterString,
  buildWarmthStyle,
  isDefault,
  clamp,
} from './ImageAdjuster.utils.js'

// ── Internal slider row ───────────────────────────────────────────────────────

function SliderRow({ label, value, min, max, step = 1, unit = '', onChange }) {
  const displayValue = (value > 0 && unit !== '°') ? `+${value}` : `${value}`
  return (
    <div className="adj-slider-row">
      <div className="adj-slider-header">
        <span className="adj-slider-label">{label}</span>
        <span className="adj-slider-value">{displayValue}{unit}</span>
      </div>
      <input
        type="range"
        className="resolution-slider"
        min={min} max={max} step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
      />
    </div>
  )
}

// ── Canvas export ─────────────────────────────────────────────────────────────

async function renderToCanvas(imageUrl, adj) {
  const img = await new Promise((resolve, reject) => {
    const el = new Image()
    el.crossOrigin = 'anonymous'
    el.onload = () => resolve(el)
    el.onerror = reject
    el.src = imageUrl
  })

  const canvas = document.createElement('canvas')
  canvas.width  = img.naturalWidth
  canvas.height = img.naturalHeight
  const ctx = canvas.getContext('2d')

  // Photometric filters via canvas filter API
  ctx.filter = buildFilterString(adj)
  ctx.drawImage(img, 0, 0)
  ctx.filter = 'none'

  // Warmth color overlay (soft-light blend)
  if (adj.warmth !== 0) {
    const alpha = Math.abs(adj.warmth) / 300
    ctx.globalCompositeOperation = 'soft-light'
    ctx.fillStyle = adj.warmth > 0
      ? `rgba(255, 140, 50, ${alpha})`
      : `rgba(50, 100, 255, ${alpha})`
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.globalCompositeOperation = 'source-over'
  }

  // Vignette — radial gradient darkening overlay
  if (adj.vignette > 0) {
    const { width: w, height: h } = canvas
    const cx = w / 2, cy = h / 2
    const innerR = Math.min(w, h) * 0.25
    const outerR = Math.max(w, h) * 0.75
    const grad = ctx.createRadialGradient(cx, cy, innerR, cx, cy, outerR)
    grad.addColorStop(0, 'rgba(0,0,0,0)')
    grad.addColorStop(1, `rgba(0,0,0,${clamp(adj.vignette / 100, 0, 1)})`)
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  }

  return canvas
}

// ── Main component ────────────────────────────────────────────────────────────

export default function ImageAdjuster({ imageUrl, label, filename, onClose, onAccept }) {
  const [adj, setAdj] = useState({ ...DEFAULT_ADJUSTMENTS })
  const [exporting, setExporting] = useState(false)
  const [accepting, setAccepting] = useState(false)
  const [actionError, setActionError] = useState(null)

  const set = useCallback((key, value) => {
    setAdj(prev => ({ ...prev, [key]: value }))
  }, [])

  const handleReset = useCallback(() => {
    setAdj({ ...DEFAULT_ADJUSTMENTS })
    setActionError(null)
  }, [])

  const renderBlob = useCallback(async () => {
    const canvas = await renderToCanvas(imageUrl, adj)
    return new Promise((resolve, reject) => {
      canvas.toBlob(b => b ? resolve(b) : reject(new Error('Canvas render failed')), 'image/png')
    })
  }, [imageUrl, adj])

  const handleExport = useCallback(async () => {
    setExporting(true)
    setActionError(null)
    try {
      const blob = await renderBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = filename || 'figurine-tweaked.png'
      a.click()
      URL.revokeObjectURL(url)
    } catch {
      setActionError('Export failed — the image may not support cross-origin canvas access. Try the ↓ Save link instead.')
    } finally {
      setExporting(false)
    }
  }, [renderBlob, filename])

  const handleAccept = useCallback(async () => {
    setAccepting(true)
    setActionError(null)
    try {
      const blob = await renderBlob()
      await onAccept(blob)
    } catch (err) {
      setActionError(err.message || 'Accept failed — please try again.')
      setAccepting(false)
    }
  }, [renderBlob, onAccept])

  const filterString  = buildFilterString(adj)
  const warmthStyle   = buildWarmthStyle(adj.warmth)
  const vignetteStyle = adj.vignette > 0
    ? { background: `radial-gradient(ellipse at center, transparent 25%, rgba(0,0,0,${adj.vignette / 100}) 100%)` }
    : null

  const busy = exporting || accepting

  return (
    <div className="adjuster-scrim" onClick={e => e.target === e.currentTarget && !busy && onClose()}>
      <div className="adjuster-modal">

        {/* Header */}
        <div className="adjuster-header">
          <span className="adjuster-title">Tweak — {label}</span>
          <button className="adjuster-close" onClick={onClose} disabled={busy} aria-label="Close">✕</button>
        </div>

        <div className="adjuster-body">

          {/* Preview */}
          <div className="adjuster-preview">
            <div className="adjuster-image-wrap">
              <img
                src={imageUrl}
                alt={label}
                style={{ filter: filterString }}
                draggable={false}
              />
              {warmthStyle && (
                <div className="adjuster-overlay" style={warmthStyle} />
              )}
              {vignetteStyle && (
                <div className="adjuster-overlay" style={vignetteStyle} />
              )}
            </div>
          </div>

          {/* Controls */}
          <div className="adjuster-controls">

            <div className="adjuster-section">
              <span className="adjuster-section-title">Luminance</span>
              <SliderRow label="Exposure"  value={adj.exposure}  min={-100} max={100} unit="%" onChange={v => set('exposure', v)} />
              <SliderRow label="Contrast"  value={adj.contrast}  min={-100} max={100} unit="%" onChange={v => set('contrast', v)} />
            </div>

            <div className="adjuster-section">
              <span className="adjuster-section-title">Color</span>
              <SliderRow label="Saturation" value={adj.saturation} min={-100} max={100} unit="%" onChange={v => set('saturation', v)} />
              <SliderRow label="Hue"        value={adj.hue}        min={-180} max={180} unit="°" onChange={v => set('hue', v)} />
              <SliderRow label="Warmth"     value={adj.warmth}     min={-100} max={100} unit="%" onChange={v => set('warmth', v)} />
            </div>

            <div className="adjuster-section">
              <span className="adjuster-section-title">Effects</span>
              <SliderRow label="Blur"     value={adj.blur}     min={0} max={10} step={0.5} unit="px" onChange={v => set('blur', v)} />
              <SliderRow label="Vignette" value={adj.vignette} min={0} max={100} unit="%" onChange={v => set('vignette', v)} />
              <SliderRow label="Sepia"    value={adj.sepia}    min={0} max={100} unit="%" onChange={v => set('sepia', v)} />
            </div>

          </div>
        </div>

        {/* Footer */}
        <div className="adjuster-footer">
          {actionError && (
            <div className="adjuster-export-error">{actionError}</div>
          )}
          <div className="adjuster-actions">
            <button
              className="btn-ghost"
              onClick={handleReset}
              disabled={busy || isDefault(adj)}
            >
              Reset
            </button>
            <button
              className="btn-primary adjuster-export-btn"
              onClick={handleExport}
              disabled={busy}
            >
              {exporting ? <><span className="spinner" /> Exporting…</> : '↓ Export PNG'}
            </button>
            {onAccept && (
              <button
                className="btn-primary adjuster-accept-btn"
                onClick={handleAccept}
                disabled={busy}
              >
                {accepting ? <><span className="spinner" /> Saving…</> : '✓ Accept Changes'}
              </button>
            )}
          </div>
        </div>

      </div>
    </div>
  )
}
