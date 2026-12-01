import { useEffect, useRef, useState } from 'react'
import { ImagePlus, LoaderCircle, X } from 'lucide-react'
import { MAX_RECEIPT_LENGTH } from '../lib/storage.js'
import { Field, IconButton } from './ui.jsx'

const acceptedTypes = ['image/png', 'image/jpeg', 'image/webp']
const maxBytes = 2 * 1024 * 1024

async function makeThumbnail(src) {
  const image = new Image()
  image.src = src
  await image.decode()
  if (!image.naturalWidth || !image.naturalHeight || image.naturalWidth * image.naturalHeight > 40_000_000) {
    throw new Error('Choose an image with smaller dimensions.')
  }
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')
  for (const edge of [480, 320, 220]) {
    const scale = Math.min(1, edge / Math.max(image.naturalWidth, image.naturalHeight))
    canvas.width = Math.max(1, Math.round(image.naturalWidth * scale))
    canvas.height = Math.max(1, Math.round(image.naturalHeight * scale))
    context.fillStyle = '#fff'
    context.fillRect(0, 0, canvas.width, canvas.height)
    context.drawImage(image, 0, 0, canvas.width, canvas.height)
    const thumbnail = canvas.toDataURL('image/jpeg', 0.78)
    if (thumbnail.startsWith('data:image/jpeg;') && thumbnail.length <= MAX_RECEIPT_LENGTH) return thumbnail
  }
  throw new Error('This receipt could not be compressed. Try a smaller image.')
}

export default function ReceiptInput({ receipt, onChange, busy, onBusy }) {
  const active = useRef(null)
  const [error, setError] = useState('')

  function stopReading() {
    const reader = active.current
    active.current = null
    if (reader?.readyState === FileReader.LOADING) reader.abort()
  }

  useEffect(() => stopReading, [])

  function selectFile(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    stopReading()
    setError('')
    onBusy(false)
    if (!acceptedTypes.includes(file.type)) return setError('Choose a PNG, JPEG, or WebP image.')
    if (!file.size || file.size > maxBytes) return setError('Choose an image up to 2 MB.')
    onBusy(true)
    const reader = new FileReader()
    active.current = reader
    reader.onerror = () => {
      if (active.current !== reader) return
      active.current = null
      onBusy(false)
      setError('The image could not be read. Try another file.')
    }
    reader.onload = async () => {
      try {
        const src = await makeThumbnail(reader.result)
        if (active.current === reader) onChange({ name: (file.name.trim() || 'Receipt').slice(0, 255), src })
      } catch {
        if (active.current === reader) setError('The image could not be prepared. Try a smaller, valid image.')
      } finally {
        if (active.current === reader) {
          active.current = null
          onBusy(false)
        }
      }
    }
    reader.readAsDataURL(file)
  }

  return <section className="form-section">
    <h3><ImagePlus size={18} /> Receipt</h3>
    <Field label="Receipt image (optional)" error={error} hint="PNG, JPEG, or WebP, up to 2 MB. SplitTrip saves a compressed thumbnail.">
      <input type="file" accept={acceptedTypes.join(',')} onChange={selectFile} />
    </Field>
    {busy && <p className="loading-text" role="status"><LoaderCircle size={16} aria-hidden="true" /> Preparing preview…</p>}
    {receipt && <div className="receipt-preview"><img src={receipt.src} alt="Receipt thumbnail" /><span>{receipt.name}</span>
      <IconButton label="Remove receipt" onClick={() => { stopReading(); setError(''); onBusy(false); onChange(null) }}><X size={18} /></IconButton></div>}
  </section>
}
