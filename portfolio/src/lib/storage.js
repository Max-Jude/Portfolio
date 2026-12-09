import { supabase, MEDIA_BUCKET } from './supabase'

export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/gif']

export function validateFile(file, { types = IMAGE_TYPES, maxMB = 8 } = {}) {
  if (!file) return 'No file selected.'
  if (!types.includes(file.type)) {
    const names = types.map((t) => t.split('/')[1].toUpperCase().replace('JPEG', 'JPG'))
    return `Unsupported file type. Use ${[...new Set(names)].join(', ')}.`
  }
  if (file.size > maxMB * 1024 * 1024) return `File is too large. The limit is ${maxMB} MB.`
  return null
}

function loadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file)
    const img = new Image()
    img.onload = () => {
      URL.revokeObjectURL(url)
      resolve(img)
    }
    img.onerror = () => {
      URL.revokeObjectURL(url)
      reject(new Error('That file could not be read as an image.'))
    }
    img.src = url
  })
}

function canvasToBlob(canvas, type, quality) {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

async function encode(canvas, quality = 0.86) {
  let blob = await canvasToBlob(canvas, 'image/webp', quality)
  if (blob && blob.type === 'image/webp') return blob
  // Browsers without WebP encoding (older Safari): fall back to JPEG on white
  const flat = document.createElement('canvas')
  flat.width = canvas.width
  flat.height = canvas.height
  const ctx = flat.getContext('2d')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, flat.width, flat.height)
  ctx.drawImage(canvas, 0, 0)
  blob = await canvasToBlob(flat, 'image/jpeg', quality)
  return blob
}

/** Downscale an image so its longest side is <= maxSize. GIFs are left untouched. */
export async function resizeImage(file, maxSize = 1600) {
  if (file.type === 'image/gif') return file
  const img = await loadImage(file)
  const scale = Math.min(1, maxSize / Math.max(img.naturalWidth, img.naturalHeight))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(img.naturalWidth * scale)
  canvas.height = Math.round(img.naturalHeight * scale)
  canvas.getContext('2d').drawImage(img, 0, 0, canvas.width, canvas.height)
  return encode(canvas)
}

export const encodeCanvas = encode

const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'image/gif': 'gif', 'application/pdf': 'pdf' }

function friendly(error) {
  const msg = error?.message || 'Upload failed.'
  if (/bucket not found/i.test(msg))
    return `The storage bucket "${MEDIA_BUCKET}" does not exist. Run the latest supabase/schema.sql in the Supabase SQL Editor.`
  if (/row-level security|policy|not authorized|unauthorized/i.test(msg))
    return 'Upload was not permitted. Make sure you are signed in and the storage policies from supabase/schema.sql have been applied.'
  if (/failed to fetch|network/i.test(msg)) return 'Could not reach Supabase. Check your connection and .env settings.'
  return msg
}

/** Upload a Blob/File to the public media bucket and return its public URL. */
export async function uploadMedia(blob, folder) {
  const ext = EXT[blob.type] || 'bin'
  const path = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`
  const { error } = await supabase.storage.from(MEDIA_BUCKET).upload(path, blob, {
    cacheControl: '31536000',
    contentType: blob.type,
    upsert: false,
  })
  if (error) throw new Error(friendly(error))
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path)
  return data.publicUrl
}

export async function uploadImage(file, folder, maxSize = 1600) {
  const problem = validateFile(file)
  if (problem) throw new Error(problem)
  const blob = await resizeImage(file, maxSize)
  return uploadMedia(blob, folder)
}
