import { t } from '../i18n'
import { useEffect, useId, type ReactNode } from 'react'

const paths: Record<string, ReactNode> = {
  undo: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  redo: <path d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />,
  plus: <path d="M12 5v14M5 12h14" />,
  minus: <path d="M5 12h14" />,
  eye: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
  eyeOff: <><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3 3.9M6.6 6.6C3.8 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6" /><path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" /></>,
  download: <path d="M12 3v12m0 0-5-5m5 5 5-5M4 21h16" />,
  photo: <><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></>,
  text: <path d="M5 6V4h14v2M12 4v16M9 20h6" />,
  sticker: <path d="M12 3c0 5 4 9 9 9-5 0-9 4-9 9 0-5-4-9-9-9 5 0 9-4 9-9Z" />,
  quote: <path d="M7 17c-2 0-3-1.5-3-4 0-3 2-6 5-7M17 17c-2 0-3-1.5-3-4 0-3 2-6 5-7" />,
  palette: <><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-1-1.5-1-2.5 1-1.5 2-1.5h2a4 4 0 0 0 4-4c0-4.4-4-8-9-8Z" /><circle cx="7.5" cy="11" r="1" /><circle cx="10" cy="7" r="1" /><circle cx="15" cy="7.5" r="1" /></>,
  layout: <><rect x="3" y="3" width="8" height="10" rx="1" /><rect x="13" y="3" width="8" height="6" rx="1" /><rect x="13" y="11" width="8" height="10" rx="1" /><rect x="3" y="15" width="8" height="6" rx="1" /></>,
  layers: <path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5M3 16l9 5 9-5" />,
  trash: <path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" />,
  copy: <><rect x="8" y="8" width="12" height="12" rx="2" /><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3" /></>,
  lock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 8 0v4" /></>,
  unlock: <><rect x="5" y="11" width="14" height="10" rx="2" /><path d="M8 11V7a4 4 0 0 1 7.5-2" /></>,
  up: <path d="m6 15 6-6 6 6" />,
  down: <path d="m6 9 6 6 6-6" />,
  top: <path d="M6 4h12M8 14l4-4 4 4M12 10v10" />,
  bottom: <path d="M6 20h12M8 10l4 4 4-4M12 14V4" />,
  back: <path d="M15 18 9 12l6-6" />,
  close: <path d="M6 6l12 12M18 6 6 18" />,
  grid: <path d="M3 3h18v18H3zM9 3v18M15 3v18M3 9h18M3 15h18" />,
  magnet: <path d="M6 3v8a6 6 0 0 0 12 0V3h-4v8a2 2 0 0 1-4 0V3H6ZM6 7h4M14 7h4" />,
  fit: <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />,
  play: <path d="M7 4v16l13-8L7 4Z" />,
  crop: <path d="M6 2v14a2 2 0 0 0 2 2h14M2 6h14a2 2 0 0 1 2 2v14" />,
  flip: <path d="M12 3v18M8 7 4 12l4 5V7ZM16 7l4 5-4 5V7Z" />,
  shuffle: <path d="M16 3h5v5M4 20 21 3M21 16v5h-5M15 15l6 6M4 4l5 5" />,
  upload: <path d="M12 21V9m0 0-5 5m5-5 5 5M4 3h16" />,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  sparkle: <path d="M12 2c.6 4.6 2.9 7 7.5 7.6-4.6.6-6.9 3-7.5 7.6-.6-4.6-2.9-7-7.5-7.6C9.1 9 11.4 6.6 12 2ZM19 15c.3 2 1 3 3 3.3-2 .3-2.7 1.3-3 3.3-.3-2-1-3-3-3.3 2-.3 2.7-1.3 3-3.3Z" />,
  alignLeft: <path d="M4 3v18M8 7h10v4H8zM8 14h6v4H8z" />,
  alignHC: <path d="M12 3v18M6 7h12v4H6zM8 14h8v4H8z" />,
  alignRight: <path d="M20 3v18M6 7h10v4H6zM10 14h6v4h-6z" />,
  alignTop: <path d="M3 4h18M7 8v10h4V8zM14 8v6h4V8z" />,
  alignVC: <path d="M3 12h18M7 6v12h4V6zM14 8v8h4V8z" />,
  alignBottom: <path d="M3 20h18M7 6v10h4V6zM14 10v6h4v-6z" />,
  distH: <path d="M4 3v18M20 3v18M10 7h4v10h-4z" />,
  distV: <path d="M3 4h18M3 20h18M7 10h10v4H7z" />,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  edit: <path d="M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4" />,
  more: <><circle cx="5" cy="12" r="1.5" /><circle cx="12" cy="12" r="1.5" /><circle cx="19" cy="12" r="1.5" /></>,
  sliders: <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0M14 4v4M8 10v4M16 16v4" />,
  arrowRight: <path d="M5 12h14m-5-5 5 5-5 5" />,
  check: <path d="m5 12 5 5L20 7" />,
}

export function Icon({ name, size = 18, className = '', stroke = 1.6 }: { name: keyof typeof paths | string; size?: number; className?: string; stroke?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={stroke} strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden>
      {paths[name]}
    </svg>
  )
}

export function IconButton({ icon, label, onClick, disabled, active, className = '', size = 18 }: { icon: string; label: string; onClick?: () => void; disabled?: boolean; active?: boolean; className?: string; size?: number }) {
  return (
    <button type="button" title={label} aria-label={label} aria-pressed={active} disabled={disabled} onClick={onClick} className={`icon-btn ${active ? 'is-active' : ''} ${className}`}>
      <Icon name={icon} size={size} />
    </button>
  )
}

export function Slider({ label, value, min, max, step = 0.01, onChange, format, onCommit }: { label: string; value: number; min: number; max: number; step?: number; onChange: (v: number) => void; format?: (v: number) => string; onCommit?: () => void }) {
  const id = useId()
  return (
    <div className="field">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="field-label">{label}</label>
        <span className="text-[11px] tabular-nums text-[var(--muted)]">{format ? format(value) : Math.round(value * 100) / 100}</span>
      </div>
      <input id={id} type="range" min={min} max={max} step={step} value={value} onChange={(e) => onChange(parseFloat(e.target.value))} onPointerUp={onCommit} className="range" />
    </div>
  )
}

export const SWATCHES = ['#2b2622', '#5a4636', '#8a7d70', '#fbf7ef', '#ffffff', '#f4ede2', '#e9c9bf', '#d9817a', '#b5524b', '#e3a93b', '#c9a96e', '#7d8a5c', '#4e5a48', '#5f7a8c', '#22303a', '#1c1a18']

export function ColorField({ label, value, onChange }: { label: string; value: string; onChange: (v: string) => void }) {
  const id = useId()
  return (
    <div className="field">
      <label htmlFor={id} className="field-label">{label}</label>
      <div className="flex flex-wrap items-center gap-1.5">
        {SWATCHES.map((c) => (
          <button key={c} type="button" aria-label={t('ui.colour', { c })} title={c} onClick={() => onChange(c)} className={`swatch ${value.toLowerCase() === c ? 'is-active' : ''}`} style={{ background: c }} />
        ))}
        <label className="swatch swatch-custom" title={t('ui.customColour')}>
          <input id={id} type="color" value={/^#[0-9a-f]{6}$/i.test(value) ? value : '#000000'} onChange={(e) => onChange(e.target.value)} className="sr-only" />
          <span aria-hidden>+</span>
        </label>
      </div>
    </div>
  )
}

export function Segmented<T extends string>({ value, options, onChange, label }: { value: T; options: { value: T; label: ReactNode; title?: string }[]; onChange: (v: T) => void; label?: string }) {
  return (
    <div className="field">
      {label && <span className="field-label">{label}</span>}
      <div className="segmented" role="radiogroup" aria-label={label}>
        {options.map((o) => (
          <button key={o.value} type="button" role="radio" aria-checked={value === o.value} title={o.title} className={value === o.value ? 'is-active' : ''} onClick={() => onChange(o.value)}>
            {o.label}
          </button>
        ))}
      </div>
    </div>
  )
}

export function Section({ title, children, right }: { title: string; children: ReactNode; right?: ReactNode }) {
  return (
    <section className="panel-section">
      <div className="mb-3 flex items-center justify-between">
        <h3 className="panel-title">{title}</h3>
        {right}
      </div>
      <div className="space-y-3">{children}</div>
    </section>
  )
}

export function Modal({ open, onClose, children, label, wide }: { open: boolean; onClose: () => void; children: ReactNode; label: string; wide?: boolean }) {
  useEffect(() => {
    if (!open) return
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation()
        onClose()
      }
    }
    window.addEventListener('keydown', k, true)
    return () => window.removeEventListener('keydown', k, true)
  }, [open, onClose])
  if (!open) return null
  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center bg-[#1c1a18]/55 backdrop-blur-sm sm:items-center sm:p-6" onMouseDown={(e) => e.target === e.currentTarget && onClose()} role="dialog" aria-modal aria-label={label}>
      <div className={`modal-in relative max-h-[94dvh] w-full overflow-hidden rounded-t-[22px] bg-[var(--ivory)] shadow-2xl sm:rounded-[22px] ${wide ? 'max-w-6xl' : 'max-w-xl'}`}>
        <button className="icon-btn absolute right-3 top-3 z-10" onClick={onClose} aria-label={t('common.close')}>
          <Icon name="close" />
        </button>
        {children}
      </div>
    </div>
  )
}
