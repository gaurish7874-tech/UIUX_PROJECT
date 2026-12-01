import { useEffect, useRef, useState } from 'react'
import { ChartPie } from 'lucide-react'
import { CATEGORIES } from '../lib/constants.js'
import { formatMoney } from '../lib/currency.js'
import { EmptyState } from './ui.jsx'

const fullCircle = Math.PI * 2

export default function Chart({ categories, total, currency, compact = false }) {
  const canvasRef = useRef(null)
  const [hovered, setHovered] = useState(null)
  const [selected, setSelected] = useState(null)
  const active = categories.find(({ id }) => id === (hovered ?? selected))
  const money = (amount) => formatMoney(amount, currency)

  useEffect(() => {
    if (!total) return
    const canvas = canvasRef.current
    const context = canvas.getContext('2d')
    if (!context) return
    function draw() {
      const size = canvas.clientWidth
      if (!size) return
      const pixels = Math.round(size * (window.devicePixelRatio || 1))
      canvas.width = pixels
      canvas.height = pixels
      context.setTransform(pixels / size, 0, 0, pixels / size, 0, 0)
      const center = size / 2
      const width = size * 0.136
      const radius = center - width / 2 - 3
      let start = -Math.PI / 2
      for (const { id, amount } of categories) {
        const sweep = fullCircle * (amount / total)
        const gap = categories.length === 1 ? 0 : Math.min(0.052, sweep / 3)
        context.beginPath()
        context.arc(center, center, radius, start + gap / 2, start + sweep - gap / 2)
        context.strokeStyle = CATEGORIES.find((row) => row.id === id).color
        context.lineWidth = width + (active?.id === id ? 4 : 0)
        context.globalAlpha = !active || active.id === id ? 1 : 0.3
        context.stroke()
        start += sweep
      }
    }
    draw()
    const observer = new ResizeObserver(draw)
    observer.observe(canvas)
    window.addEventListener('resize', draw)
    return () => { observer.disconnect(); window.removeEventListener('resize', draw) }
  }, [categories, total, active])

  function pointAtCategory(event) {
    const bounds = event.currentTarget.getBoundingClientRect()
    const center = bounds.width / 2
    const x = event.clientX - bounds.left - center
    const y = event.clientY - bounds.top - center
    const distance = Math.hypot(x, y)
    if (distance < center * 0.68 || distance > center) return setHovered(null)
    const target = ((Math.atan2(y, x) + Math.PI / 2 + fullCircle) % fullCircle) / fullCircle * total
    let end = 0
    const row = categories.find(({ amount }) => { end += amount; return target < end })
    setHovered(row?.id ?? null)
  }

  if (!total) return <EmptyState icon={ChartPie} title="No spending to chart yet" detail="Add an expense to see where your trip budget goes." />
  return <figure className={`category-chart ${compact ? 'compact-chart' : ''}`}>
    <div className="doughnut">
      <canvas ref={canvasRef} aria-hidden="true" onPointerMove={pointAtCategory} onPointerLeave={() => setHovered(null)} />
      <div className="doughnut-label" aria-hidden="true"><span>{active ? `${Math.round(active.amount / total * 100)}% of total` : 'Total spent'}</span><strong>{money(active?.amount ?? total)}</strong></div>
    </div>
    <figcaption><ul className="chart-legend" aria-label="Spending by category">
      {categories.map(({ id, amount }) => {
        const { label, color } = CATEGORIES.find((row) => row.id === id)
        return <li key={id}><button type="button" className="legend-row" aria-pressed={selected === id}
          onPointerEnter={() => setHovered(id)} onPointerLeave={() => setHovered(null)} onFocus={() => setHovered(id)} onBlur={() => setHovered(null)}
          onClick={() => setSelected(selected === id ? null : id)}>
          <i style={{ '--category-color': color }} aria-hidden="true" /><span>{label}<small>{Math.round(amount / total * 100)}%</small></span><strong>{money(amount)}</strong>
        </button></li>
      })}
    </ul></figcaption>
  </figure>
}
