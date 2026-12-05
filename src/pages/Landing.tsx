import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SiteNav, { SiteFooter } from '../components/SiteNav'
import BoardPreview from '../components/BoardPreview'
import { boardFromTemplate, TEMPLATES } from '../lib/templates'
import { GALLERY } from '../lib/gallery'
import { createFromTemplate } from '../lib/boards'
import { stickerUrl } from '../lib/stickers'
import { Icon } from '../components/ui'
import { FORMATS } from '../lib/formats'
import { toast } from '../components/Toast'
import { useT, type Key } from '../i18n'
import { galTitle, tplBlurb, tplName } from '../i18n/labels'

function Deco({ id, c1, c2, className, style }: { id: string; c1: string; c2: string; className?: string; style?: React.CSSProperties }) {
  return <img src={stickerUrl(id, c1, c2)} alt="" aria-hidden className={`pointer-events-none absolute select-none ${className}`} style={style} draggable={false} />
}

export default function Landing() {
  const t = useT()
  const nav = useNavigate()
  const hero = useMemo(() => ({
    front: boardFromTemplate('editorial-scrapbook'),
    left: boardFromTemplate('travel-dreams'),
    right: boardFromTemplate('pinterest-aesthetic'),
  }), [])
  const styles = useMemo(() => ['minimal-luxury', 'cinematic', 'colorful-playful', 'polaroid-memories', 'manifestation'].map((id) => ({ t: TEMPLATES.find((x) => x.id === id)!, b: boardFromTemplate(id) })), [])
  const popular = useMemo(() => ['dream-home', 'career-success', 'manifestation', 'travel-dreams'].map((id) => ({ t: TEMPLATES.find((x) => x.id === id)!, b: boardFromTemplate(id) })), [])
  const gallery = useMemo(() => GALLERY.slice(9, 15).map((g) => ({ g, b: boardFromTemplate(g.templateId, g.opts) })), [])

  const use = async (id: string, opts = {}) => {
    try {
      const b = await createFromTemplate(id, opts)
      nav(`/editor/${b.id}`)
    } catch {
      toast(t('error.createBoard'), 'error')
    }
  }

  return (
    <div className="bg-[var(--paper)]">
      <SiteNav />
      {/* HERO */}
      <section className="relative overflow-hidden">
        <div className="paper-grain absolute inset-0" aria-hidden />
        <div className="relative mx-auto grid max-w-[1320px] items-center gap-10 px-5 pb-16 pt-10 md:px-8 lg:grid-cols-[1.05fr_1fr] lg:gap-6 lg:pb-24 lg:pt-14">
          <div className="rise">
            <p className="eyebrow mb-6 flex items-center gap-3"><span className="h-px w-10 bg-[var(--ink)]" /> {t('landing.eyebrow')}</p>
            <h1 className="font-display text-[clamp(3rem,7.2vw,6.6rem)] leading-[0.92] tracking-[-0.03em]">
              {t('landing.h1.pre')}<em className="text-[var(--rose-deep)]">{t('landing.h1.em')}</em>{t('landing.h1.post')}
            </h1>
            <p className="mt-6 max-w-md text-lg text-[var(--ink-soft)]">{t('landing.sub')}</p>
            <div className="mt-9 flex flex-wrap items-center gap-3">
              <Link to="/templates" className="btn-primary btn-lg">{t('landing.cta')} <Icon name="arrowRight" size={18} /></Link>
              <Link to="/inspiration" className="btn-ghost btn-lg">{t('landing.explore')}</Link>
            </div>
            <div className="mt-10 flex flex-wrap gap-x-8 gap-y-2 text-sm text-[var(--muted)]">
              <span>✦ {t('landing.perk1')}</span>
              <span>✦ {t('landing.perk2')}</span>
              <span>✦ {t('landing.perk3')}</span>
            </div>
          </div>
          <div className="relative mx-auto aspect-[1/1.02] w-full max-w-[620px]">
            <div className="hero-card absolute left-[0%] top-[4%] w-[44%] -rotate-[7deg]">
              <BoardPreview board={hero.left} eager className="rounded-[3px]" />
            </div>
            <div className="hero-card absolute right-[0%] top-[0%] w-[42%] rotate-[6deg]" style={{ animationDelay: '.15s' }}>
              <BoardPreview board={hero.right} eager className="rounded-[3px]" />
            </div>
            <div className="hero-card absolute left-[22%] top-[14%] z-10 w-[56%] rotate-[-1deg]" style={{ animationDelay: '.3s' }}>
              <BoardPreview board={hero.front} eager className="rounded-[3px]" />
            </div>
            <Deco id="washi-gingham" c1="#f7e7e4" c2="#d9817a" className="z-20 w-[26%] float-slow" style={{ left: '40%', top: '9%', transform: 'rotate(-6deg)' }} />
            <Deco id="sparkle" c1="#c9a24c" c2="#fff" className="z-20 w-[9%] float-slow" style={{ right: '8%', bottom: '14%' }} />
            <div className="pointer-events-none absolute z-20 hidden w-[34%] sm:block" style={{ left: '-2%', bottom: '4%', transform: 'rotate(-6deg)' }} aria-hidden>
              <img src={stickerUrl('label-ribbon', '#d9817a', '#fff')} alt="" className="w-full" />
              <span className="absolute inset-x-[12.5%] top-[6.6%] flex h-[69%] items-center justify-center font-['Playfair_Display'] text-[clamp(1rem,1.9vw,1.7rem)] italic text-white">{t('landing.ribbon')}</span>
            </div>
          </div>
        </div>
      </section>

      {/* MARQUEE */}
      <div className="overflow-hidden border-y border-[var(--line)] bg-[var(--ink)] py-4 text-[var(--ivory)]" aria-hidden>
        <div className="marquee font-display text-2xl italic">
          {[...Array(2)].map((_, k) => (
            <span key={k} className="flex shrink-0 items-center gap-10 pr-10">
              {TEMPLATES.map((tp) => (
                <span key={tp.id} className="flex items-center gap-10 whitespace-nowrap">{tplName(tp.id, tp.name)}<span className="text-[var(--rose)]">✦</span></span>
              ))}
            </span>
          ))}
        </div>
      </div>

      {/* STYLES */}
      <section className="mx-auto max-w-[1320px] px-5 py-20 md:px-8 md:py-28">
        <div className="mb-12 grid gap-6 md:grid-cols-[1fr_1fr] md:items-end">
          <h2 className="font-display text-[clamp(2.4rem,5vw,4.2rem)] leading-[0.95] tracking-tight">{t('styles.h2a')}<br /><em>{t('styles.h2b')}</em></h2>
          <p className="max-w-md text-[var(--ink-soft)] md:justify-self-end">{t('styles.p')}</p>
        </div>
        <div className="-mx-5 flex snap-x gap-5 overflow-x-auto px-5 pb-6 md:mx-0 md:grid md:grid-cols-5 md:overflow-visible md:px-0">
          {styles.map(({ t: tp, b }, i) => (
            <button key={tp.id} onClick={() => use(tp.id)} className="style-card group w-[64vw] shrink-0 snap-center text-left sm:w-[40vw] md:w-auto" style={{ transform: `translateY(${i % 2 ? 28 : 0}px)` }}>
              <BoardPreview board={b} className="rounded-sm shadow-[0_18px_40px_-22px_rgba(43,32,21,.55)] transition duration-500 group-hover:-translate-y-2 group-hover:rotate-[-1deg]" />
              <span className="mt-4 block font-display text-xl">{tplName(tp.id, tp.name)}</span>
              <span className="text-sm text-[var(--muted)]">{t('styles.start')}</span>
            </button>
          ))}
        </div>
      </section>

      {/* HOW */}
      <section id="how" className="scroll-mt-20 bg-[var(--cream)]">
        <div className="mx-auto max-w-[1320px] px-5 py-20 md:px-8 md:py-28">
          <p className="eyebrow mb-4">{t('how.eyebrow')}</p>
          <h2 className="mb-14 max-w-2xl font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-[0.98] tracking-tight">{t('how.h2')}</h2>
          <ol className="grid gap-10 md:grid-cols-4 md:gap-6">
            {([1, 2, 3, 4] as const).map((n) => [t(`how.${n}.h` as Key), t(`how.${n}.p` as Key)]).map(([h, p], i) => (
              <li key={h} className="relative border-t border-[var(--ink)] pt-6">
                <span className="font-display text-6xl italic text-[var(--rose-deep)]">0{i + 1}</span>
                <h3 className="mt-3 text-lg font-medium">{h}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[var(--ink-soft)]">{p}</p>
              </li>
            ))}
          </ol>
          <Link to="/guide" className="btn-ghost mt-12">{t('how.more')} <Icon name="arrowRight" size={16} /></Link>
        </div>
      </section>

      {/* POPULAR TEMPLATES */}
      <section className="mx-auto max-w-[1320px] px-5 py-20 md:px-8 md:py-28">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-none tracking-tight">{t('popular.h2')}</h2>
          <Link to="/templates" className="btn-ghost">{t('popular.all')} <Icon name="arrowRight" size={16} /></Link>
        </div>
        <div className="grid grid-cols-2 gap-5 md:grid-cols-4 md:gap-7">
          {popular.map(({ t: tp, b }) => (
            <article key={tp.id} className="group">
              <button onClick={() => use(tp.id)} className="block w-full" aria-label={t('popular.use', { name: tplName(tp.id, tp.name) })}>
                <BoardPreview board={b} className="rounded-sm shadow-[0_18px_40px_-22px_rgba(43,32,21,.55)] transition duration-500 group-hover:-translate-y-1.5" />
              </button>
              <h3 className="mt-4 font-display text-xl">{tplName(tp.id, tp.name)}</h3>
              <p className="mt-1 hidden text-sm text-[var(--muted)] sm:block">{tplBlurb(tp.id, tp.blurb)}</p>
            </article>
          ))}
        </div>
      </section>

      {/* FEATURES */}
      <section className="bg-[var(--ink)] text-[var(--ivory)]">
        <div className="mx-auto grid max-w-[1320px] gap-px px-5 py-20 md:grid-cols-3 md:px-8 md:py-28">
          <div className="md:col-span-3 md:mb-12">
            <p className="eyebrow mb-4 text-[var(--rose)]">{t('features.eyebrow')}</p>
            <h2 className="max-w-3xl font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-[0.98] tracking-tight">{t('features.h2')}</h2>
          </div>
          {([1, 2, 3, 4, 5, 6] as const).map((n) => [t(`features.${n}.h` as Key), t(`features.${n}.p` as Key, { count: FORMATS.length })]).map(([h, p]) => (
            <div key={h} className="border-t border-white/15 py-8 md:pr-10">
              <h3 className="font-display text-2xl italic">{h}</h3>
              <p className="mt-3 max-w-sm text-sm leading-relaxed text-white/65">{p}</p>
            </div>
          ))}
        </div>
      </section>

      {/* GALLERY */}
      <section className="mx-auto max-w-[1320px] px-5 py-20 md:px-8 md:py-28">
        <div className="mb-10 grid gap-4 md:grid-cols-2 md:items-end">
          <h2 className="font-display text-[clamp(2.2rem,4.5vw,3.8rem)] leading-none tracking-tight">{t('gallery.h2.pre')}<em>{t('gallery.h2.em')}</em></h2>
          <div className="md:justify-self-end">
            <Link to="/inspiration" className="btn-ghost">{t('gallery.explore')} <Icon name="arrowRight" size={16} /></Link>
          </div>
        </div>
        <div className="columns-2 gap-5 md:columns-3 md:gap-7">
          {gallery.map(({ g, b }) => (
            <figure key={g.id} className="group mb-5 break-inside-avoid md:mb-7">
              <BoardPreview board={b} className="rounded-sm shadow-[0_18px_40px_-22px_rgba(43,32,21,.5)]" />
              <figcaption className="mt-3 flex items-center justify-between gap-2">
                <span className="font-display text-lg leading-tight">{galTitle(g.id, g.title)}</span>
                <button onClick={() => use(g.templateId, g.opts)} className="shrink-0 text-xs underline underline-offset-4">{t('gallery.similar')}</button>
              </figcaption>
            </figure>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-[var(--blush)]">
        <Deco id="daisy" c1="#fffaf0" c2="#e3a93b" className="w-24 float-slow md:w-32" style={{ left: '6%', top: '18%' }} />
        <Deco id="stamp-postage" c1="#b5524b" c2="#fbf7ef" className="hidden w-24 rotate-12 md:block" style={{ right: '8%', top: '20%' }} />
        <Deco id="arrow-loop" c1="#2b2622" c2="#fff" className="hidden w-40 md:block" style={{ right: '20%', bottom: '18%' }} />
        <div className="relative mx-auto max-w-4xl px-5 py-24 text-center md:py-32">
          <p className="font-['Caveat'] text-3xl text-[var(--rose-deep)]">{t('cta.sign')}</p>
          <h2 className="mt-2 font-display text-[clamp(2.6rem,6.5vw,5.6rem)] leading-[0.92] tracking-tight">{t('cta.h2.pre')}<em>{t('cta.h2.em')}</em></h2>
          <div className="mt-10 flex flex-wrap justify-center gap-3">
            <Link to="/templates" className="btn-primary btn-lg">{t('landing.cta')} <Icon name="arrowRight" size={18} /></Link>
            <Link to="/templates?start=smart" className="btn-ghost btn-lg">{t('cta.smart')}</Link>
          </div>
        </div>
      </section>
      <SiteFooter />
    </div>
  )
}
