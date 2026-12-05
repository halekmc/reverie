import { useRef } from 'react'
import { useActions, useEditor, useStore } from './store'
import { ColorField, Icon, IconButton, Section, Segmented, Slider } from '../components/ui'
import type { BoardElement, ImageElement, ImageFilter, Shadow, StickerElement, TextElement } from '../lib/types'
import { FONTS } from '../lib/fonts'
import { PRESETS } from '../lib/filters'
import { STICKER_MAP } from '../lib/stickers'
import { importFiles, getLoadedImage } from '../lib/assets'
import { toast } from '../components/Toast'
import { SOFT_SHADOW } from '../lib/factory'
import { photoBox } from '../render/geometry'
import { pct, t, useLang } from '../i18n'
import { filterLabel, fontGroupLabel, stickerName } from '../i18n/labels'
import { openStickerMaker } from './StickerMaker'

function Num({ label, value, onChange, step = 1 }: { label: string; value: number; onChange: (v: number) => void; step?: number }) {
  return (
    <label className="num-field">
      <span>{label}</span>
      <input type="number" step={step} value={Math.round(value * 10) / 10} onChange={(e) => { const v = parseFloat(e.target.value); if (!Number.isNaN(v)) onChange(v) }} />
    </label>
  )
}

function ShadowControls({ value, onChange }: { value?: Shadow; onChange: (s: Shadow) => void }) {
  const s = value ?? { ...SOFT_SHADOW, enabled: false }
  return (
    <>
      <label className="flex items-center justify-between text-sm">
        <span>{t('ins.dropShadow')}</span>
        <input type="checkbox" className="toggle" checked={s.enabled} onChange={(e) => onChange({ ...s, enabled: e.target.checked })} />
      </label>
      {s.enabled && (
        <>
          <Slider label={t('ins.softness')} value={s.blur} min={0} max={80} step={1} onChange={(v) => onChange({ ...s, blur: v })} format={(v) => `${v}`} />
          <Slider label={t('ins.distance')} value={s.offsetY} min={0} max={60} step={1} onChange={(v) => onChange({ ...s, offsetY: v, offsetX: 0 })} format={(v) => `${v}`} />
          <Slider label={t('ins.strength')} value={s.opacity} min={0} max={1} onChange={(v) => onChange({ ...s, opacity: v })} format={pct} />
        </>
      )}
    </>
  )
}

function Arrange({ el }: { el: BoardElement }) {
  const a = useActions()
  return (
    <Section
      title={t('ins.arrange')}
      right={
        <div className="flex gap-0.5">
          <IconButton icon={el.locked ? 'lock' : 'unlock'} label={el.locked ? t('ins.unlock') : t('ins.lock')} active={el.locked} onClick={() => a.update([el.id], { locked: !el.locked })} size={16} />
          <IconButton icon="copy" label={t('ins.duplicateKey')} onClick={() => a.duplicate([el.id])} size={16} />
          <IconButton icon="trash" label={t('ins.deleteKey')} onClick={() => a.remove([el.id])} size={16} />
        </div>
      }
    >
      <div className="grid grid-cols-4 gap-1">
        <IconButton icon="top" label={t('ins.front')} onClick={() => a.reorder(el.id, 'top')} />
        <IconButton icon="up" label={t('ins.forward')} onClick={() => a.reorder(el.id, 'up')} />
        <IconButton icon="down" label={t('ins.backward')} onClick={() => a.reorder(el.id, 'down')} />
        <IconButton icon="bottom" label={t('ins.back')} onClick={() => a.reorder(el.id, 'bottom')} />
      </div>
      <div className="grid grid-cols-6 gap-1">
        <IconButton icon="alignLeft" label={t('ins.alignLeft')} onClick={() => a.align('left')} size={16} />
        <IconButton icon="alignHC" label={t('ins.alignCentre')} onClick={() => a.align('hcenter')} size={16} />
        <IconButton icon="alignRight" label={t('ins.alignRight')} onClick={() => a.align('right')} size={16} />
        <IconButton icon="alignTop" label={t('ins.alignTop')} onClick={() => a.align('top')} size={16} />
        <IconButton icon="alignVC" label={t('ins.alignMiddle')} onClick={() => a.align('vcenter')} size={16} />
        <IconButton icon="alignBottom" label={t('ins.alignBottom')} onClick={() => a.align('bottom')} size={16} />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <Num label="X" value={el.x} onChange={(v) => a.update([el.id], { x: v }, 'x')} />
        <Num label="Y" value={el.y} onChange={(v) => a.update([el.id], { y: v }, 'y')} />
        {el.type !== 'text' && <Num label={t('ins.w')} value={el.width} onChange={(v) => a.update([el.id], { width: Math.max(8, v) }, 'w')} />}
        {el.type !== 'text' && <Num label={t('ins.h')} value={el.height} onChange={(v) => a.update([el.id], { height: Math.max(8, v) }, 'h')} />}
        {el.type === 'text' && <Num label={t('ins.w')} value={el.width} onChange={(v) => a.update([el.id], { width: Math.max(20, v) }, 'w')} />}
        <Num label="°" value={el.rotation} onChange={(v) => a.update([el.id], { rotation: v }, 'rot')} />
      </div>
      <Slider label={t('ins.opacity')} value={el.opacity} min={0.05} max={1} onChange={(v) => a.update([el.id], { opacity: v }, 'opacity')} format={pct} />
    </Section>
  )
}

const ASPECTS = [
  { label: '1:1', r: 1 },
  { label: '4:5', r: 4 / 5 },
  { label: '3:4', r: 3 / 4 },
  { label: '3:2', r: 3 / 2 },
  { label: '16:9', r: 16 / 9 },
]

function ImageProps({ el }: { el: ImageElement }) {
  const a = useActions()
  const store = useStore()
  const cropId = useEditor((s) => s.cropId)
  const fileRef = useRef<HTMLInputElement>(null)
  const up = (p: Partial<ImageElement>, tag?: string) => a.update([el.id], p as Partial<BoardElement>, tag)
  const upF = (p: Partial<ImageFilter>, tag: string) => up({ filter: { ...el.filter, ...p } }, tag)
  const cropping = cropId === el.id
  const original = () => {
    const img = getLoadedImage(el.src)
    if (!img) return
    const box = photoBox(el)
    const r = img.naturalWidth / img.naturalHeight
    const extra = el.height - box.h
    up({ height: (el.width - (el.width - box.w)) / r + extra, cropZoom: 1, focusX: 0.5, focusY: 0.5 })
  }
  return (
    <>
      <Section title={t('ins.photo')}>
        <div className="grid grid-cols-2 gap-1.5">
          <button className={`btn-soft ${cropping ? 'is-active' : ''}`} onClick={() => store.set({ cropId: cropping ? null : el.id })}>
            <Icon name="crop" size={15} /> {cropping ? t('common.done') : t('ins.crop')}
          </button>
          <button className="btn-soft" onClick={() => fileRef.current?.click()}>
            <Icon name="upload" size={15} /> {t('ins.replace')}
          </button>
          <button className="btn-soft col-span-2" onClick={() => openStickerMaker({ mode: 'photo', src: el.src, targetId: el.id })}>
            <Icon name="sticker" size={15} /> {t('sm.makeFromThis')}
          </button>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="sr-only"
            onChange={async (e) => {
              const f = e.target.files
              e.target.value = ''
              if (!f?.length) return
              const { images, errors } = await importFiles(f)
              errors.forEach((m) => toast(m, 'error'))
              if (images[0]) up({ src: images[0].src, focusX: 0.5, focusY: 0.5, cropZoom: 1, credit: undefined })
            }}
          />
        </div>
        <Slider label={t('ins.zoomFrame')} value={el.cropZoom} min={1} max={4} onChange={(v) => up({ cropZoom: v }, 'zoom')} format={(v) => `${v.toFixed(2)}×`} />
        <div className="field">
          <span className="field-label">{t('ins.frameShape')}</span>
          <div className="flex flex-wrap gap-1">
            {ASPECTS.map((x) => (
              <button key={x.label} className="chip" onClick={() => { const box = photoBox(el); const extraH = el.height - box.h; const extraW = el.width - box.w; up({ height: (el.width - extraW) / x.r + extraH }) }}>
                {x.label}
              </button>
            ))}
            <button className="chip" onClick={original}>{t('ins.original')}</button>
            <button className={`chip ${el.flipX ? 'is-active' : ''}`} onClick={() => up({ flipX: !el.flipX })}>
              <Icon name="flip" size={13} /> {t('ins.flip')}
            </button>
          </div>
        </div>
        <Segmented label={t('ins.mask')} value={el.mask} onChange={(v) => up({ mask: v })} options={[{ value: 'rect', label: '▭', title: t('ins.mask.rect') }, { value: 'rounded', label: '▢', title: t('ins.mask.rounded') }, { value: 'circle', label: '○', title: t('ins.mask.circle') }, { value: 'oval', label: '⬭', title: t('ins.mask.oval') }, { value: 'arch', label: '⌒', title: t('ins.mask.arch') }]} />
        {el.mask === 'rounded' && <Slider label={t('ins.radius')} value={el.radius} min={0} max={200} step={1} onChange={(v) => up({ radius: v }, 'radius')} format={(v) => `${v}`} />}
      </Section>
      <Section title={t('ins.frame')}>
        <Segmented value={el.frame} onChange={(v) => up({ frame: v, ...(v === 'polaroid' && el.frame !== 'polaroid' ? { height: el.width * 1.18 } : {}) })} options={[{ value: 'none', label: t('common.none') }, { value: 'border', label: t('ins.frame.border') }, { value: 'polaroid', label: t('ins.frame.polaroid') }, { value: 'sticker', label: t('ins.frame.sticker') }]} />
        {el.frame !== 'none' && <ColorField label={t('ins.frameColour')} value={el.frameColor} onChange={(c) => up({ frameColor: c }, 'framecolor')} />}
        {(el.frame === 'border' || el.frame === 'sticker') && <Slider label={t('ins.borderWidth')} value={el.borderWidth} min={2} max={60} step={1} onChange={(v) => up({ borderWidth: v }, 'bw')} format={(v) => `${v}`} />}
        {el.frame === 'polaroid' && (
          <>
            <label className="field">
              <span className="field-label">{t('ins.caption')}</span>
              <input className="input" value={el.caption ?? ''} placeholder={t('ins.captionPh')} onChange={(e) => up({ caption: e.target.value }, 'caption')} />
            </label>
            <label className="field">
              <span className="field-label">{t('ins.captionFont')}</span>
              <select className="input" value={el.captionFont ?? 'Caveat'} onChange={(e) => up({ captionFont: e.target.value })}>
                {FONTS.map((f) => <option key={f.family} value={f.family}>{f.label}</option>)}
              </select>
            </label>
          </>
        )}
      </Section>
      <Section title={t('ins.filters')}>
        <div className="grid grid-cols-3 gap-1.5">
          {Object.entries(PRESETS).map(([k, v]) => (
            <button key={k} className={`chip justify-center ${el.filter.preset === k ? 'is-active' : ''}`} onClick={() => upF({ preset: k as ImageFilter['preset'] }, 'preset')}>
              {filterLabel(k, v.label)}
            </button>
          ))}
        </div>
        <Slider label={t('ins.brightness')} value={el.filter.brightness} min={-0.6} max={0.6} onChange={(v) => upF({ brightness: v }, 'fb')} format={(v) => `${Math.round(v * 100)}`} />
        <Slider label={t('ins.contrast')} value={el.filter.contrast} min={-0.6} max={0.6} onChange={(v) => upF({ contrast: v }, 'fc')} format={(v) => `${Math.round(v * 100)}`} />
        <Slider label={t('ins.saturation')} value={el.filter.saturation} min={-1} max={1} onChange={(v) => upF({ saturation: v }, 'fs')} format={(v) => `${Math.round(v * 100)}`} />
        <Slider label={t('ins.warmth')} value={el.filter.warmth} min={-1} max={1} onChange={(v) => upF({ warmth: v }, 'fw')} format={(v) => `${Math.round(v * 100)}`} />
        <Slider label={t('ins.fade')} value={el.filter.fade} min={0} max={1} onChange={(v) => upF({ fade: v }, 'ff')} format={(v) => `${Math.round(v * 100)}`} />
        <Slider label={t('ins.grain')} value={el.filter.grain} min={0} max={1} onChange={(v) => upF({ grain: v }, 'fg')} format={(v) => `${Math.round(v * 100)}`} />
        <button className="text-xs underline" onClick={() => up({ filter: { preset: el.filter.preset, brightness: 0, contrast: 0, saturation: 0, warmth: 0, fade: 0, grain: 0 } })}>{t('ins.reset')}</button>
      </Section>
      <Section title={t('ins.shadow')}>
        <ShadowControls value={el.shadow} onChange={(s) => up({ shadow: s }, 'shadow')} />
      </Section>
      {el.credit && (
        <p className="px-5 pb-4 text-[10px] leading-snug text-[var(--muted)]">
          {t('ins.credit', { credit: el.credit })}
          {el.sourceUrl && (
            <>
              {' · '}
              <a href={el.sourceUrl} target="_blank" rel="noreferrer noopener" className="underline">{t('ins.viewSource')}</a>
            </>
          )}
        </p>
      )}
    </>
  )
}

function TextProps({ el }: { el: TextElement }) {
  const a = useActions()
  const up = (p: Partial<TextElement>, tag?: string) => a.update([el.id], p as Partial<BoardElement>, tag)
  const font = FONTS.find((f) => f.family === el.fontFamily)
  const bold = el.fontStyle.includes('bold')
  const italic = el.fontStyle.includes('italic')
  const style = (b: boolean, i: boolean) => ((i && b ? 'italic bold' : i ? 'italic' : b ? 'bold' : 'normal') as TextElement['fontStyle'])
  return (
    <>
      <Section title={t('ins.text')}>
        <textarea id="text-content-input" className="input min-h-[84px] resize-y" value={el.text} onChange={(e) => up({ text: e.target.value }, 'text')} aria-label={t('ins.textContent')} />
        <label className="field">
          <span className="field-label">{t('ins.font')}</span>
          <select className="input" value={el.fontFamily} onChange={(e) => up({ fontFamily: e.target.value })} style={{ fontFamily: el.fontFamily }}>
            {(['Serif', 'Display', 'Sans', 'Handwritten'] as const).map((g) => (
              <optgroup key={g} label={fontGroupLabel(g)}>
                {FONTS.filter((f) => f.group === g).map((f) => (
                  <option key={f.family} value={f.family} style={{ fontFamily: f.family }}>{f.label}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </label>
        <div className="flex items-end gap-2">
          <div className="flex-1">
            <Slider label={t('ins.size')} value={el.fontSize} min={8} max={300} step={1} onChange={(v) => up({ fontSize: v }, 'fsize')} format={(v) => `${Math.round(v)}`} />
          </div>
          <IconButton icon="text" label={t('ins.bold')} active={bold} disabled={!font?.bold} onClick={() => up({ fontStyle: style(!bold, italic) })} className="font-bold" />
          <button className={`icon-btn italic ${italic ? 'is-active' : ''}`} aria-pressed={italic} aria-label={t('ins.italic')} title={t('ins.italic')} disabled={!font?.italic} onClick={() => up({ fontStyle: style(bold, !italic) })}>
            <span className="font-['Instrument_Serif'] text-lg">I</span>
          </button>
        </div>
        <ColorField label={t('ins.colour')} value={el.fill} onChange={(c) => up({ fill: c }, 'fill')} />
        <Segmented label={t('ins.alignment')} value={el.align} onChange={(v) => up({ align: v })} options={[{ value: 'left', label: <Icon name="alignLeft" size={15} />, title: t('ins.left') }, { value: 'center', label: <Icon name="alignHC" size={15} />, title: t('ins.centre') }, { value: 'right', label: <Icon name="alignRight" size={15} />, title: t('ins.right') }]} />
        <Slider label={t('ins.letterSpacing')} value={el.letterSpacing} min={-5} max={40} step={0.5} onChange={(v) => up({ letterSpacing: v }, 'ls')} format={(v) => `${v}`} />
        <Slider label={t('ins.lineHeight')} value={el.lineHeight} min={0.7} max={2.4} onChange={(v) => up({ lineHeight: v }, 'lh')} format={(v) => v.toFixed(2)} />
        <label className="flex items-center justify-between text-sm">
          <span>{t('ins.uppercase')}</span>
          <input type="checkbox" className="toggle" checked={!!el.uppercase} onChange={(e) => up({ uppercase: e.target.checked })} />
        </label>
      </Section>
      <Section title={t('ins.effect')}>
        <Segmented value={el.effect} onChange={(v) => up({ effect: v })} options={[{ value: 'none', label: t('common.none') }, { value: 'highlight', label: t('ins.eff.highlight') }, { value: 'outline', label: t('ins.eff.outline') }, { value: 'ransom', label: t('ins.eff.ransom') }]} />
        {(el.effect === 'highlight' || el.effect === 'ransom') && <ColorField label={el.effect === 'ransom' ? t('ins.accentPaper') : t('ins.labelColour')} value={el.effectColor} onChange={(c) => up({ effectColor: c }, 'ec')} />}
        {el.effect !== 'ransom' && <ShadowControls value={el.shadow} onChange={(s) => up({ shadow: s }, 'shadow')} />}
      </Section>
    </>
  )
}

function StickerProps({ el }: { el: StickerElement }) {
  const a = useActions()
  const def = STICKER_MAP[el.kind]
  const up = (p: Partial<StickerElement>, tag?: string) => a.update([el.id], p as Partial<BoardElement>, tag)
  return (
    <Section title={def ? stickerName(def.id, def.name) : t('ins.sticker')}>
      <ColorField label={t('ins.mainColour')} value={el.color} onChange={(c) => up({ color: c }, 'c1')} />
      <ColorField label={def?.labelBox ? t('ins.textAccent') : t('ins.accent')} value={el.color2} onChange={(c) => up({ color2: c }, 'c2')} />
      {def?.labelBox && (
        <label className="field">
          <span className="field-label">{t('ins.labelText')}</span>
          <input className="input" value={el.label ?? ''} onChange={(e) => up({ label: e.target.value }, 'label')} />
        </label>
      )}
      <div className="flex gap-1.5">
        <button className={`chip ${el.flipX ? 'is-active' : ''}`} onClick={() => up({ flipX: !el.flipX })}>
          <Icon name="flip" size={13} /> {t('ins.flip')}
        </button>
        <button className="chip" onClick={() => up({ width: def.w * (el.height / def.h) })}>{t('ins.resetProp')}</button>
      </div>
      <ShadowControls value={el.shadow} onChange={(s) => up({ shadow: s }, 'shadow')} />
    </Section>
  )
}

function MultiProps({ ids }: { ids: string[] }) {
  const a = useActions()
  return (
    <Section title={t('ins.multi', { n: ids.length })}>
      <div className="grid grid-cols-6 gap-1">
        <IconButton icon="alignLeft" label={t('ins.alignLeft')} onClick={() => a.align('left')} size={16} />
        <IconButton icon="alignHC" label={t('ins.alignCentres')} onClick={() => a.align('hcenter')} size={16} />
        <IconButton icon="alignRight" label={t('ins.alignRight')} onClick={() => a.align('right')} size={16} />
        <IconButton icon="alignTop" label={t('ins.alignTop')} onClick={() => a.align('top')} size={16} />
        <IconButton icon="alignVC" label={t('ins.alignMiddles')} onClick={() => a.align('vcenter')} size={16} />
        <IconButton icon="alignBottom" label={t('ins.alignBottom')} onClick={() => a.align('bottom')} size={16} />
      </div>
      <div className="grid grid-cols-2 gap-1.5">
        <button className="btn-soft" disabled={ids.length < 3} onClick={() => a.distribute('h')}>
          <Icon name="distH" size={15} /> {t('ins.distH')}
        </button>
        <button className="btn-soft" disabled={ids.length < 3} onClick={() => a.distribute('v')}>
          <Icon name="distV" size={15} /> {t('ins.distV')}
        </button>
        <button className="btn-soft" onClick={() => a.duplicate()}>
          <Icon name="copy" size={15} /> {t('ins.duplicate')}
        </button>
        <button className="btn-soft" onClick={() => a.remove()}>
          <Icon name="trash" size={15} /> {t('ins.delete')}
        </button>
        <button className="btn-soft" onClick={() => a.update(ids, { locked: true })}>
          <Icon name="lock" size={15} /> {t('ins.lockAll')}
        </button>
        <button className="btn-soft" onClick={() => a.update(ids, { locked: false })}>
          <Icon name="unlock" size={15} /> {t('ins.unlockAll')}
        </button>
      </div>
    </Section>
  )
}

function EmptyProps() {
  return (
    <Section title={t('ins.empty.title')}>
      <ul className="space-y-2 text-[13px] leading-snug text-[var(--muted)]">
        <li>• {t('ins.tip1')}</li>
        <li>• {t('ins.tip2')}</li>
        <li>• {t('ins.tip3')}</li>
      </ul>
      <a href="/guide" target="_blank" rel="noopener" className="mt-3 inline-block text-xs underline">{t('ins.guide')} ↗</a>
      <div className="mt-4 grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-[var(--muted)]">
        {[['⌘Z / ⇧⌘Z', t('key.undoRedo')], ['⌘C / ⌘V', t('key.copyPaste')], ['⌘D', t('key.duplicate')], ['⌫', t('key.delete')], [t('key.arrows'), t('key.nudge')], [t('key.spaceDrag'), t('key.pan')], [t('key.scroll'), t('key.zoom')], ['Esc', t('key.deselect')]].map(([k, v]) => (
          <div key={k} className="contents">
            <kbd className="font-mono text-[var(--ink)]">{k}</kbd>
            <span>{v}</span>
          </div>
        ))}
      </div>
    </Section>
  )
}

export default function Inspector() {
  useLang()
  const selected = useEditor((s) => s.selected)
  const elements = useEditor((s) => s.board.elements)
  if (selected.length > 1) return <MultiProps ids={selected} />
  const el = elements.find((e) => e.id === selected[0])
  if (!el) return <EmptyProps />
  return (
    <>
      {el.type === 'image' && <ImageProps el={el} />}
      {el.type === 'text' && <TextProps el={el} />}
      {el.type === 'sticker' && <StickerProps el={el} />}
      <Arrange el={el} />
    </>
  )
}
