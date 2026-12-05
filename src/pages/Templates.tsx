import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import SiteNav, { SiteFooter } from '../components/SiteNav'
import BoardPreview from '../components/BoardPreview'
import { boardFromTemplate, TEMPLATES } from '../lib/templates'
import { createBlank, createFromTemplate, createRandom } from '../lib/boards'
import { Icon } from '../components/ui'
import { CANVAS_PRESETS } from '../lib/formats'
import { CATEGORIES } from '../lib/affirmations'
import { toast } from '../components/Toast'
import { useT } from '../i18n'
import { catLabel, presetLabel, tplBlurb, tplName } from '../i18n/labels'
import type { Category } from '../lib/types'

export default function Templates() {
  const t = useT()
  const nav = useNavigate()
  const [params] = useSearchParams()
  const [cat, setCat] = useState<Category | 'all'>('all')
  const [size, setSize] = useState(0)
  const boards = useMemo(() => TEMPLATES.map((t) => ({ t, b: boardFromTemplate(t.id) })), [])
  const list = cat === 'all' ? boards : boards.filter(({ t }) => t.categories.includes(cat))

  const go = async (p: Promise<{ id: string }>, q = '') => {
    try {
      const b = await p
      nav(`/editor/${b.id}${q}`)
    } catch {
      toast(t('error.createBoard'), 'error')
    }
  }

  const started = useRef(false)
  useEffect(() => {
    if (started.current) return
    started.current = true
    const s = params.get('start')
    if (s === 'blank') go(createBlank())
    if (s === 'smart') go(createBlank(), '?smart=1')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return (
    <div className="min-h-dvh bg-[var(--paper)]">
      <SiteNav />
      <section className="mx-auto max-w-[1320px] px-5 pb-10 pt-12 md:px-8 md:pt-16">
        <p className="eyebrow mb-4">{t('tpls.eyebrow')}</p>
        <h1 className="max-w-3xl font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.94] tracking-tight">{t('tpls.h1.pre')}<em>{t('tpls.h1.em')}</em></h1>
        <p className="mt-5 max-w-xl text-[var(--ink-soft)]">{t('tpls.sub')}</p>
      </section>

      <section className="mx-auto grid max-w-[1320px] gap-4 px-5 md:grid-cols-3 md:px-8">
        <div className="start-card">
          <div className="start-card-art bg-white">
            <div className="border border-[var(--line)] bg-[var(--ivory)] shadow-md transition-all duration-300" style={{ aspectRatio: `${CANVAS_PRESETS[size].width}/${CANVAS_PRESETS[size].height}`, ...(CANVAS_PRESETS[size].width > CANVAS_PRESETS[size].height ? { width: '62%' } : { height: '76%' }) }} />
          </div>
          <h2 className="font-display text-2xl">{t('tpls.blank.h')}</h2>
          <div className="my-3 flex flex-wrap gap-1">
            {CANVAS_PRESETS.slice(0, 5).map((p, i) => (
              <button key={p.id} className={`chip ${size === i ? 'is-active' : ''}`} onClick={() => setSize(i)}>{presetLabel(p.id, p.label)}</button>
            ))}
          </div>
          <button className="btn-primary w-full" onClick={() => go(createBlank(CANVAS_PRESETS[size].width, CANVAS_PRESETS[size].height))}>{t('tpls.blank.btn')}</button>
        </div>
        <div className="start-card">
          <div className="start-card-art bg-[var(--blush)]">
            <Icon name="shuffle" size={56} stroke={1.2} />
          </div>
          <h2 className="font-display text-2xl">{t('tpls.random.h')}</h2>
          <p className="my-3 text-sm text-[var(--muted)]">{t('tpls.random.p')}</p>
          <button className="btn-primary w-full" onClick={() => go(createRandom())}>{t('tpls.random.btn')}</button>
        </div>
        <div className="start-card">
          <div className="start-card-art bg-[var(--sage)]">
            <Icon name="sparkle" size={56} stroke={1.2} />
          </div>
          <h2 className="font-display text-2xl">{t('tpls.smart.h')}</h2>
          <p className="my-3 text-sm text-[var(--muted)]">{t('tpls.smart.p')}</p>
          <button className="btn-primary w-full" onClick={() => go(createBlank(), '?smart=1')}>{t('tpls.smart.btn')}</button>
        </div>
      </section>

      <section className="mx-auto max-w-[1320px] px-5 py-16 md:px-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4">
          <h2 className="font-display text-4xl">{t('tpls.h2')}</h2>
          <div className="chips" role="tablist" aria-label={t('tpls.filter')}>
            <button className={`chip ${cat === 'all' ? 'is-active' : ''}`} onClick={() => setCat('all')}>{t('common.all')}</button>
            {CATEGORIES.filter((c) => TEMPLATES.some((tp) => tp.categories.includes(c.id))).map((c) => (
              <button key={c.id} className={`chip ${cat === c.id ? 'is-active' : ''}`} onClick={() => setCat(c.id)}>{catLabel(c.id, c.label)}</button>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-1 gap-x-7 gap-y-14 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {list.map(({ t: tp, b }, i) => (
            <article key={tp.id} className="group">
              <button onClick={() => go(createFromTemplate(tp.id))} className="relative block w-full text-left" aria-label={t('tpls.useAria', { name: tplName(tp.id, tp.name) })}>
                <BoardPreview board={b} className="rounded-sm shadow-[0_22px_44px_-24px_rgba(43,32,21,.6)] transition duration-500 group-hover:-translate-y-1.5 group-hover:shadow-[0_30px_60px_-24px_rgba(43,32,21,.6)]" />
                <span className="absolute inset-x-4 bottom-4 flex translate-y-2 items-center justify-center gap-2 rounded-full bg-[var(--ink)] py-2.5 text-sm text-[var(--ivory)] opacity-0 transition group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:opacity-100">
                  {t('tpls.use')} <Icon name="arrowRight" size={15} />
                </span>
              </button>
              <div className="mt-4 flex items-start justify-between gap-3">
                <div>
                  <span className="text-[11px] tabular-nums text-[var(--muted)]">{String(i + 1).padStart(2, '0')}</span>
                  <h3 className="font-display text-2xl leading-tight">{tplName(tp.id, tp.name)}</h3>
                  <p className="mt-1 text-sm text-[var(--muted)]">{tplBlurb(tp.id, tp.blurb)}</p>
                </div>
                <span className="mt-6 flex shrink-0 overflow-hidden rounded-full border border-[var(--line)]">
                  {tp.swatch.map((c) => <span key={c} className="h-5 w-2.5" style={{ background: c }} />)}
                </span>
              </div>
              <button onClick={() => go(createFromTemplate(tp.id))} className="mt-3 text-sm underline underline-offset-4 md:hidden">{t('tpls.use')}</button>
            </article>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  )
}
