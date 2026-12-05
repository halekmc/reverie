import { useEffect, useState } from 'react'

type Kind = 'info' | 'error' | 'success'
interface T { id: number; msg: string; kind: Kind }
let push: ((t: T) => void) | null = null
let n = 0

export function toast(msg: string, kind: Kind = 'info') {
  push?.({ id: ++n, msg, kind })
}

export function Toaster() {
  const [items, setItems] = useState<T[]>([])
  useEffect(() => {
    push = (t) => {
      setItems((s) => [...s.slice(-3), t])
      setTimeout(() => setItems((s) => s.filter((x) => x.id !== t.id)), 3800)
    }
    return () => {
      push = null
    }
  }, [])
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[100] flex flex-col items-center gap-2 px-4" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          className={`toast-in pointer-events-auto max-w-md rounded-full px-5 py-2.5 text-sm shadow-xl ${
            t.kind === 'error' ? 'bg-[#7a2f2a] text-white' : t.kind === 'success' ? 'bg-[var(--ink)] text-[var(--ivory)]' : 'bg-[var(--ink)] text-[var(--ivory)]'
          }`}
          role={t.kind === 'error' ? 'alert' : 'status'}
        >
          {t.msg}
        </div>
      ))}
    </div>
  )
}
