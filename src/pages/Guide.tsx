import { useEffect, useState, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import SiteNav, { SiteFooter } from '../components/SiteNav'
import { Icon } from '../components/ui'
import { useLang } from '../i18n'
import { GUIDES, type GuideCard, type GuideIcon, type GuideSection } from '../i18n/guide'

const PATHS: Partial<Record<GuideIcon, ReactNode>> = {
  board: <><rect x="4" y="3" width="16" height="18" rx="2" /><path d="M8 7h8M8 11h5M8 15h8" /></>,
  wand: <path d="M4 20 15 9M14 4v3M19 9h3M17.5 5.5l2-2M12 6.5 10.5 5M17.5 12.5 19 14" />,
  lasso: <><ellipse cx="12" cy="9" rx="8" ry="5" strokeDasharray="3 2.5" /><path d="M7 13c-1 2 0 4 2 4s2 2 0 4" /></>,
  eraser: <path d="m8 20-4-4L15 5l6 6-9 9H8ZM12 20h8M9 11l6 6" />,
  brush: <path d="M14 4l6 6-8 8-6-6 8-8ZM6 12l-2 6 2 2 6-2" />,
  shapes: <><circle cx="8" cy="8" r="4" /><path d="M14 14h6v6h-6zM16 4l4 6h-8z" /></>,
  finish: <><path d="M12 3c0 5 4 9 9 9-5 0-9 4-9 9 0-5-4-9-9-9 5 0 9-4 9-9Z" strokeDasharray="2.5 2" /><circle cx="12" cy="12" r="2.5" /></>,
  help: <><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8 1c0 1.7-2.3 2-2.3 3.5M12 17h0" /></>,
  save: <path d="M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6" />,
}

function GIcon({ name, size = 20 }: { name: GuideIcon; size?: number }) {
  const own = PATHS[name]
  if (!own) return <Icon name={name} size={size} />
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {own}
    </svg>
  )
}

export default function Guide() {
  const lang = useLang()
  const g = GUIDES[lang]
  const [active, setActive] = useState<string>(g.sections[0].id)

  // highlight the section in view
  useEffect(() => {
    const els = g.sections.map((s) => document.getElementById(s.id)).filter(Boolean) as HTMLElement[]
    const io = new IntersectionObserver(
      (entries) => {
        const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (vis[0]) setActive(vis[0].target.id)
      },
      { rootMargin: '-20% 0px -65% 0px' },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [g])

  return (
    <div className="min-h-dvh bg-[var(--paper)]">
      <SiteNav />
      <header id="top" className="mx-auto max-w-[1320px] px-5 pb-10 pt-12 md:px-8 md:pt-16">
        <p className="eyebrow mb-4">{g.eyebrow}</p>
        <h1 className="max-w-4xl font-display text-[clamp(2.6rem,6vw,5rem)] leading-[0.94] tracking-tight">{g.h1}</h1>
        <p className="mt-6 max-w-2xl text-[15px] leading-relaxed text-[var(--ink-soft)]">{g.lead}</p>
        <div className="chips mt-8">
          {g.sections.map((s) => (
            <a key={s.id} href={`#${s.id}`} className="chip chip-lg">
              <GIcon name={s.icon} size={15} /> {s.title}
            </a>
          ))}
        </div>
      </header>

      <div className="mx-auto grid max-w-[1320px] gap-10 px-5 pb-24 md:px-8 lg:grid-cols-[220px_1fr]">
        <nav aria-label={g.toc} className="hidden lg:block">
          <div className="sticky top-24">
            <p className="eyebrow mb-3">{g.toc}</p>
            <ol className="space-y-1 border-l border-[var(--line)]">
              {g.sections.map((s) => (
                <li key={s.id}>
                  <a
                    href={`#${s.id}`}
                    aria-current={active === s.id ? 'true' : undefined}
                    className={`-ml-px block border-l-2 py-1.5 pl-4 text-sm transition-colors ${active === s.id ? 'border-[var(--ink)] text-[var(--ink)]' : 'border-transparent text-[var(--muted)] hover:text-[var(--ink)]'}`}
                  >
                    {s.title}
                  </a>
                </li>
              ))}
            </ol>
            <Link to="/templates" className="btn-primary mt-8 w-full">{g.openEditor}</Link>
          </div>
        </nav>

        <main className="min-w-0 space-y-20">
          {g.sections.map((s) => (
            <SectionBlock key={s.id} s={s} labels={g} faq={s.id === 'faq' ? g.faq : undefined} />
          ))}
          <a href="#top" className="btn-ghost">↑ {g.backToTop}</a>
        </main>
      </div>
      <SiteFooter />
    </div>
  )
}

function SectionBlock({ s, labels, faq }: { s: GuideSection; labels: { stepLabel: string; whenLabel: string; tipLabel: string }; faq?: { q: string; a: string }[] }) {
  return (
    <section id={s.id} className="scroll-mt-24" aria-labelledby={`${s.id}-h`}>
      <div className="mb-8 flex items-start gap-4 border-t border-[var(--ink)] pt-6">
        <span className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[var(--cream)] text-[var(--ink)]">
          <GIcon name={s.icon} size={22} />
        </span>
        <div>
          <h2 id={`${s.id}-h`} className="font-display text-[clamp(1.9rem,3.6vw,2.9rem)] leading-none tracking-tight">{s.title}</h2>
          <p className="mt-3 max-w-2xl text-sm leading-relaxed text-[var(--ink-soft)]">{s.intro}</p>
        </div>
      </div>

      {s.recipe && (
        <div className="mb-8 rounded-2xl bg-[var(--cream)] p-5 md:p-7">
          <p className="mb-4 font-display text-xl italic">{s.recipe.title}</p>
          <ol className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {s.recipe.steps.map((st, i) => (
              <li key={i} className="flex gap-3 text-sm leading-snug">
                <span className="font-display text-3xl italic leading-none text-[var(--rose-deep)]" aria-label={`${labels.stepLabel} ${i + 1}`}>{i + 1}</span>
                <span>{st}</span>
              </li>
            ))}
          </ol>
        </div>
      )}

      {s.cards.length > 0 && (
        <div className="grid gap-5 md:grid-cols-2">
          {s.cards.map((c) => <Card key={c.title} c={c} labels={labels} />)}
        </div>
      )}

      {faq && (
        <div className="divide-y divide-[var(--line)] rounded-2xl border border-[var(--line)] bg-white/50">
          {faq.map((f) => (
            <details key={f.q} className="group px-5 py-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 text-[15px] font-medium">
                {f.q}
                <span className="text-xl leading-none text-[var(--muted)] transition-transform group-open:rotate-45" aria-hidden>+</span>
              </summary>
              <p className="mt-3 max-w-3xl text-sm leading-relaxed text-[var(--ink-soft)]">{f.a}</p>
            </details>
          ))}
        </div>
      )}
    </section>
  )
}

function Card({ c, labels }: { c: GuideCard; labels: { whenLabel: string; tipLabel: string } }) {
  return (
    <article className="flex flex-col rounded-2xl border border-[var(--line)] bg-white/60 p-5">
      <div className="mb-3 flex items-center gap-3">
        <span className="grid h-9 w-9 place-items-center rounded-lg bg-[var(--ink)] text-[var(--ivory)]">
          <GIcon name={c.icon} size={18} />
        </span>
        <h3 className="text-[17px] font-medium">{c.title}</h3>
      </div>
      {c.when && (
        <p className="mb-3 text-[13px] leading-snug text-[var(--ink-soft)]">
          <span className="eyebrow mr-1.5 !text-[10px]">{labels.whenLabel}</span>
          {c.when}
        </p>
      )}
      <ol className="space-y-2">
        {c.steps.map((st, i) => (
          <li key={i} className="flex gap-2.5 text-sm leading-snug">
            <span className="mt-px grid h-5 w-5 shrink-0 place-items-center rounded-full border border-[var(--line)] text-[11px] tabular-nums text-[var(--muted)]">{i + 1}</span>
            <span>{st}</span>
          </li>
        ))}
      </ol>
      {c.tip && (
        <p className="mt-4 rounded-lg bg-[var(--cream)] px-3 py-2 text-[12.5px] leading-snug">
          <strong className="font-medium">{labels.tipLabel}:</strong> {c.tip}
        </p>
      )}
    </article>
  )
}
