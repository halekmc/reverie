import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import SiteNav, { SiteFooter } from '../components/SiteNav'
import BoardPreview from '../components/BoardPreview'
import { GALLERY, GALLERY_TAGS, type GalleryTag } from '../lib/gallery'
import { boardFromTemplate } from '../lib/templates'
import { createFromTemplate } from '../lib/boards'
import { Icon } from '../components/ui'
import { toast } from '../components/Toast'
import { useT } from '../i18n'
import { galTitle, tagLabel, tplName } from '../i18n/labels'

export default function Inspiration() {
  const t = useT()
  const nav = useNavigate()
  const [tag, setTag] = useState<GalleryTag | 'All'>('All')
  const items = useMemo(() => GALLERY.map((g) => ({ g, b: boardFromTemplate(g.templateId, g.opts) })), [])
  const list = tag === 'All' ? items : items.filter(({ g }) => g.tags.includes(tag))
  const similar = async (templateId: string, opts: object) => {
    try {
      const b = await createFromTemplate(templateId, opts)
      nav(`/editor/${b.id}`)
    } catch {
      toast(t('error.createBoard'), 'error')
    }
  }
  return (
    <div className="min-h-dvh bg-[var(--paper)]">
      <SiteNav />
      <section className="mx-auto max-w-[1320px] px-5 pb-8 pt-12 md:px-8 md:pt-16">
        <p className="eyebrow mb-4">{t('insp.eyebrow')}</p>
        <h1 className="max-w-4xl font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.94] tracking-tight">{t('insp.h1.pre')}<em>{t('insp.h1.em')}</em>{t('insp.h1.post')}</h1>
        <div className="chips mt-8" role="tablist" aria-label={t('insp.filter')}>
          {(['All', ...GALLERY_TAGS] as const).map((tg) => (
            <button key={tg} role="tab" aria-selected={tag === tg} className={`chip chip-lg ${tag === tg ? 'is-active' : ''}`} onClick={() => setTag(tg)}>{tg === 'All' ? t('common.all') : tagLabel(tg)}</button>
          ))}
        </div>
      </section>
      <section className="mx-auto max-w-[1320px] px-5 pb-24 md:px-8">
        <div className="columns-1 gap-7 sm:columns-2 lg:columns-3">
          {list.map(({ g, b }) => (
            <figure key={g.id} className="group mb-10 break-inside-avoid">
              <div className="relative">
                <BoardPreview board={b} className="rounded-sm shadow-[0_22px_44px_-24px_rgba(43,32,21,.6)]" />
                <div className="absolute left-3 top-3 flex flex-wrap gap-1">
                  {g.tags.slice(0, 2).map((tg) => <span key={tg} className="rounded-full bg-white/85 px-2.5 py-1 text-[10px] uppercase tracking-[0.14em] backdrop-blur">{tagLabel(tg)}</span>)}
                </div>
              </div>
              <figcaption className="mt-4 flex items-end justify-between gap-3">
                <div>
                  <div className="font-display text-2xl leading-tight">{galTitle(g.id, g.title)}</div>
                  <div className="text-xs text-[var(--muted)]">{tplName(g.templateId, g.by)}</div>
                </div>
                <button className="btn-soft shrink-0" onClick={() => similar(g.templateId, g.opts)}>
                  {t('insp.similar')} <Icon name="arrowRight" size={14} />
                </button>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>
      <SiteFooter />
    </div>
  )
}
