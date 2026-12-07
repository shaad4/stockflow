import { useEffect, useRef, useState } from 'react'
import { Crop, ImagePlus, Pencil, X } from 'lucide-react'
import { useController } from 'react-hook-form'
import { FormError } from './VariantEditor'
import { ImageCropDialog } from './ImageCropDialog'
import { validateImage } from './productForm'

export function ProductImageField({ form }) {
  const { control, clearErrors, setError, formState: { isSubmitting } } = form
  const { field, fieldState: { error } } = useController({ control, name: 'image' })
  const file = field.value
  const [original, setOriginal] = useState(null)
  const [framing, setFraming] = useState(null)
  const [editing, setEditing] = useState(false)
  const [thumbnail, setThumbnail] = useState(null)
  const input = useRef(null)
  const chooseButton = useRef(null)
  const cropButton = useRef(null)
  const ready = file && thumbnail?.file === file

  useEffect(() => {
    if (!file) return
    let active = true
    let url
    validateImage(file).then(message => {
      if (!active) return
      if (message) {
        setError('image', { type: 'validate', message })
      } else {
        url = URL.createObjectURL(file)
        setThumbnail({ file, url })
      }
    })
    return () => {
      active = false
      if (url) URL.revokeObjectURL(url)
    }
  }, [file, setError])

  function selectFile(next) {
    field.onChange(next)
    setOriginal(next)
    setFraming(null)
    setThumbnail(null)
    clearErrors('image')
  }

  function removeImage() {
    selectFile(null)
    input.current.value = ''
    requestAnimationFrame(() => chooseButton.current?.focus())
  }

  function applyCrop(croppedFile, nextFraming) {
    field.onChange(croppedFile)
    clearErrors('image')
    setFraming(nextFraming)
    setEditing(false)
    requestAnimationFrame(() => cropButton.current?.focus())
  }

  const chooseRef = element => {
    chooseButton.current = element
    field.ref(element)
  }

  return (
    <div className="intake-image">
      <label className="intake-label" htmlFor="product-image">Product image <span>(optional)</span></label>
      <input id="product-image" className="sr-only" type="file" ref={input} tabIndex={-1}
        accept="image/jpeg,image/png,image/webp,image/gif" disabled={isSubmitting}
        aria-invalid={Boolean(error)} aria-describedby={error ? 'image-error' : file ? 'image-filename' : 'image-types'}
        onChange={event => {
          const selected = event.target.files?.[0]
          if (selected) selectFile(selected)
          // The same original can be picked again to discard an applied crop.
          event.target.value = ''
        }} />
      {file ? (
        <>
          {ready && <div className="image-picker image-preview"><img src={thumbnail.url} alt="Selected product thumbnail" /></div>}
          <div className="image-actions">
            <button type="button" className="image-tool" ref={cropButton} disabled={isSubmitting || (!ready && !framing)}
              onClick={() => setEditing(true)}><Crop size={14} />Crop image</button>
            <button type="button" className="image-tool" ref={chooseRef} onBlur={field.onBlur}
              aria-disabled={isSubmitting} onClick={() => { if (!isSubmitting) input.current.click() }}><Pencil size={13} />Replace image</button>
          </div>
          <div className="image-filename"><span id="image-filename" title={file.name}>{file.name}</span>
            <button type="button" onClick={removeImage} disabled={isSubmitting} aria-label="Remove product image" title="Remove image"><X size={13} /></button>
          </div>
        </>
      ) : (
        <>
          <button type="button" className="image-picker" ref={chooseRef} onBlur={field.onBlur}
            aria-disabled={isSubmitting} onClick={() => { if (!isSubmitting) input.current.click() }}>
            <span className="image-prompt"><ImagePlus size={25} strokeWidth={1.4} /><strong>Choose image</strong></span>
          </button>
          <small id="image-types">JPEG, PNG, WebP, GIF</small>
        </>
      )}
      <FormError id="image-error" error={error} />
      {editing && original && <ImageCropDialog file={original} initialCrop={framing} onApply={applyCrop} onClose={() => setEditing(false)} />}
    </div>
  )
}
