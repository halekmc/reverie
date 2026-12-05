import { useEffect, useRef, useState } from 'react'
import { StaticBoard } from '../render/BoardRenderer'
import type { Board } from '../lib/types'

/** Lazily renders a real board (same renderer as the editor & export) once it scrolls into view. */
export default function BoardPreview({ board, className = '', eager }: { board: Board; className?: string; eager?: boolean }) {
  const ref = useRef<HTMLDivElement>(null)
  const [w, setW] = useState(0)
  const [visible, setVisible] = useState(!!eager)
  useEffect(() => {
    const el = ref.current!
    const ro = new ResizeObserver(() => setW(el.clientWidth))
    ro.observe(el)
    let io: IntersectionObserver | undefined
    if (!eager) {
      io = new IntersectionObserver(([e]) => e.isIntersecting && (setVisible(true), io?.disconnect()), { rootMargin: '300px' })
      io.observe(el)
    }
    return () => (ro.disconnect(), io?.disconnect())
  }, [eager])
  return (
    <div ref={ref} className={`relative overflow-hidden ${className}`} style={{ aspectRatio: `${board.width} / ${board.height}`, background: board.background.color }}>
      {visible && w > 0 && (
        <div className="fade-in absolute inset-0">
          <StaticBoard board={board} width={w} />
        </div>
      )}
    </div>
  )
}
