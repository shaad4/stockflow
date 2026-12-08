import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { Check, Crop, RotateCcw, X, ZoomIn, ZoomOut } from 'lucide-react'
import { cropImage, cropRect } from './imageCrop'
import './image-crop.css'

const center = { aspect: 1, zoom: 1, x: 0.5, y: 0.5 }
const ratios = [{ label: '1:1', value: 1 }, { label: '4:3', value: 4 / 3 }, { label: '3:4', value: 3 / 4 }]
const clamp = value => Math.max(0, Math.min(1, value))

function zoomLimit(image, aspect) {
  const fit = cropRect(image.naturalWidth, image.naturalHeight, { aspect, zoom: 1 })
  return Math.floor(Math.min(4, fit.width, fit.height) * 100) / 100
}

// Recalculate the offsets around the current subject when the frame changes size.
function reframe(image, previous, change) {
  const width = image.naturalWidth
  const height = image.naturalHeight
  const next = { ...previous, ...change }
  next.zoom = Math.min(zoomLimit(image, next.aspect), Math.max(1, next.zoom))
  const before = cropRect(width, height, previous)
  const after = cropRect(width, height, next)
  return {
    ...next,
    x: width > after.width ? clamp((before.x + (before.width - after.width) / 2) / (width - after.width)) : 0.5,
    y: height > after.height ? clamp((before.y + (before.height - after.height) / 2) / (height - after.height)) : 0.5,
  }
}

function CropViewport({ image, crop, setCrop, disabled }) {
  const area = useRef(null)
  const canvas = useRef(null)
  const drag = useRef(null)
  const rect = cropRect(image.naturalWidth, image.naturalHeight, crop)
  useLayoutEffect(() => {
    // Rasterize once for smooth panning, including a stable frame for animated images.
    const scale = Math.min(1, 1600 / Math.max(image.naturalWidth, image.naturalHeight))
    const preview = canvas.current
    preview.width = Math.max(1, Math.round(image.naturalWidth * scale))
    preview.height = Math.max(1, Math.round(image.naturalHeight * scale))
    preview.getContext('2d').drawImage(image, 0, 0, preview.width, preview.height)
  }, [image])

  function move(start, dx, dy) {
    const frame = area.current.getBoundingClientRect()
    const travelX = image.naturalWidth - rect.width
    const travelY = image.naturalHeight - rect.height
    setCrop({
      ...start,
      x: travelX > 0 ? clamp(start.x - dx * rect.width / frame.width / travelX) : 0.5,
      y: travelY > 0 ? clamp(start.y - dy * rect.height / frame.height / travelY) : 0.5,
    })
  }

  function startDrag(event) {
    if (disabled || !event.isPrimary || event.button !== 0) return
    event.preventDefault()
    area.current.focus({ preventScroll: true })
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { id: event.pointerId, x: event.clientX, y: event.clientY, crop }
  }

  function handleKey(event) {
    if (disabled) return
    const step = event.shiftKey ? 24 : 4
    const delta = { ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step] }[event.key]
    if (!delta) return
    event.preventDefault()
    move(crop, ...delta)
  }

  return (
    <div className="crop-stage" style={{ '--frame-aspect': rect.width / rect.height }}
      onPointerDown={startDrag}
      onPointerMove={event => {
        const start = drag.current
        if (start?.id === event.pointerId) move(start.crop, event.clientX - start.x, event.clientY - start.y)
      }}
      onLostPointerCapture={() => { drag.current = null }}>
      <div ref={area} className="crop-area" tabIndex={0} role="group" aria-label="Crop area"
        aria-describedby="crop-help" onKeyDown={handleKey}>
        <canvas ref={canvas} className="crop-photo" aria-hidden="true" style={{
          width: `${100 * image.naturalWidth / rect.width}%`,
          height: `${100 * image.naturalHeight / rect.height}%`,
          left: `${-100 * rect.x / rect.width}%`, top: `${-100 * rect.y / rect.height}%`,
        }} />
        <div className="crop-grid" aria-hidden="true" />
      </div>
    </div>
  )
}

export function ImageCropDialog({ file, initialCrop, onApply, onClose }) {
  const modal = useRef(null)
  const mounted = useRef(false)
  const exporting = useRef(false)
  const [image, setImage] = useState(null)
  const [crop, setCrop] = useState(initialCrop ?? center)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const maxZoom = image ? zoomLimit(image, crop.aspect) : 1

  useEffect(() => {
    const dialog = modal.current
    dialog.showModal()
    mounted.current = true
    return () => {
      mounted.current = false
      dialog.close()
    }
  }, [])

  useEffect(() => {
    const url = URL.createObjectURL(file)
    const source = new Image()
    source.onload = () => setImage(source)
    source.onerror = () => setError('This image could not be opened. Choose another file.')
    source.src = url
    return () => {
      source.onload = source.onerror = null
      URL.revokeObjectURL(url)
    }
  }, [file])

  function zoomTo(value) {
    setCrop(previous => reframe(image, previous, { zoom: value }))
  }

  async function apply() {
    if (exporting.current || !image) return
    exporting.current = true
    setBusy(true)
    setError('')
    try {
      const cropped = await cropImage(image, file, crop)
      if (mounted.current) onApply(cropped, crop)
    } catch {
      if (mounted.current) setError('The crop could not be saved. Try again or choose another image.')
    } finally {
      exporting.current = false
      if (mounted.current) setBusy(false)
    }
  }

  return createPortal(
    <dialog ref={modal} className="image-crop-dialog" aria-labelledby="crop-title"
      onCancel={event => { event.preventDefault(); onClose() }}>
      <header className="crop-header">
        <span className="crop-icon"><Crop size={19} aria-hidden="true" /></span>
        <div><h2 id="crop-title">Crop image</h2><p title={file.name}>{file.name}</p></div>
        <button type="button" className="icon-button" aria-label="Close crop editor" onClick={onClose}><X size={16} /></button>
      </header>
      {image ? <CropViewport image={image} crop={crop} setCrop={setCrop} disabled={busy} /> :
        <div className="crop-loading" role="status">{error ? 'Preview unavailable' : 'Opening image…'}</div>}
      <div className="crop-controls">
        <p id="crop-help">Drag the image or use the arrow keys to position it.</p>
        <fieldset className="crop-ratios" disabled={!image || busy}>
          <legend>Aspect ratio</legend>
          <div>{ratios.map(({ value, label }) => (
            <button type="button" key={label} aria-pressed={crop.aspect === value}
              disabled={image && (value > image.naturalWidth || value < 1 / image.naturalHeight)}
              onClick={() => setCrop(previous => reframe(image, previous, { aspect: value }))}>{label}</button>
          ))}</div>
        </fieldset>
        <div className="crop-zoom-label"><label htmlFor="crop-zoom">Zoom</label><output htmlFor="crop-zoom">{Math.round(crop.zoom * 100)}%</output></div>
        <div className="crop-zoom">
          <button type="button" className="icon-button" disabled={!image || busy || crop.zoom <= 1} aria-label="Zoom out" onClick={() => zoomTo(crop.zoom - 0.25)}><ZoomOut size={16} /></button>
          <input type="range" id="crop-zoom" aria-label="Zoom" aria-valuetext={`${Math.round(crop.zoom * 100)} percent`}
            min={1} max={maxZoom} step={0.01} value={crop.zoom} disabled={busy || maxZoom <= 1}
            style={{ '--zoom-progress': `${maxZoom > 1 ? 100 * (crop.zoom - 1) / (maxZoom - 1) : 0}%` }}
            onChange={event => zoomTo(Number(event.target.value))} />
          <button type="button" className="icon-button" disabled={busy || crop.zoom >= maxZoom} aria-label="Zoom in" onClick={() => zoomTo(crop.zoom + 0.25)}><ZoomIn size={16} /></button>
        </div>
        {file.type === 'image/gif' && <p className="crop-format-note">The cropped GIF will be saved as a still PNG.</p>}
        {error && <p className="crop-error" role="alert">{error}</p>}
      </div>
      <footer className="crop-footer">
        <button type="button" className="crop-reset" disabled={!image || busy} onClick={() => setCrop({ ...center, aspect: crop.aspect })}><RotateCcw size={14} />Reset</button>
        <button type="button" className="btn btn-secondary" onClick={onClose}>Cancel</button>
        <button type="button" className="btn btn-primary" disabled={busy || !image} aria-busy={busy} onClick={apply}><Check size={15} />{busy ? 'Applying…' : 'Apply crop'}</button>
      </footer>
    </dialog>, document.body)
}
