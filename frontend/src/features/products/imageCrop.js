const extensions = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' }
const maxOutputEdge = 2048

function bounded(value, min, max, fallback) {
  return Math.min(max, Math.max(min, Number.isFinite(value) ? value : fallback))
}

export function cropRect(width, height, crop = {}) {
  if (!Number.isInteger(width) || !Number.isInteger(height) || width < 1 || height < 1) {
    throw new Error('The source image has no usable pixel dimensions.')
  }
  // A crop must contain at least one source pixel along each axis.
  const requestedAspect = crop.aspect > 0 ? crop.aspect : 1
  const aspect = bounded(requestedAspect, 1 / height, width, 1)
  const fitWidth = Math.min(width, height * aspect)
  const fitHeight = Math.min(height, width / aspect)
  const zoom = bounded(crop.zoom, 1, Math.min(4, fitWidth, fitHeight), 1)
  const cropWidth = Math.max(1, fitWidth / zoom)
  const cropHeight = Math.max(1, fitHeight / zoom)
  return {
    x: (width - cropWidth) * bounded(crop.x, 0, 1, 0.5),
    y: (height - cropHeight) * bounded(crop.y, 0, 1, 0.5),
    width: cropWidth,
    height: cropHeight,
  }
}

export async function cropImage(imageElement, originalFile, crop) {
  const rect = cropRect(imageElement.naturalWidth, imageElement.naturalHeight, crop)
  const scale = Math.min(1, maxOutputEdge / Math.max(rect.width, rect.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.min(Math.floor(rect.width), Math.round(rect.width * scale)))
  canvas.height = Math.max(1, Math.min(Math.floor(rect.height), Math.round(rect.height * scale)))
  const context = canvas.getContext('2d')
  if (!context) throw new Error('The browser could not open a canvas for the crop.')
  const exactPixels = Number.isInteger(rect.x) && Number.isInteger(rect.y) &&
    canvas.width === rect.width && canvas.height === rect.height
  context.imageSmoothingEnabled = !exactPixels
  context.imageSmoothingQuality = 'high'
  context.drawImage(imageElement, rect.x, rect.y, rect.width, rect.height, 0, 0, canvas.width, canvas.height)

  const type = Object.hasOwn(extensions, originalFile.type) ? originalFile.type : 'image/png'
  const blob = await new Promise(resolve => canvas.toBlob(resolve, type, 0.92))
  if (!blob?.size || !Object.hasOwn(extensions, blob.type)) {
    throw new Error('The browser could not encode the cropped image.')
  }
  const basename = originalFile.name.replace(/\.[^.]*$/, '') || 'product'
  return new File([blob], `${basename}-crop.${extensions[blob.type]}`, { type: blob.type })
}
