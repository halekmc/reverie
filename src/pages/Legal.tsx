import SiteNav, { SiteFooter } from '../components/SiteNav'
import { useLang } from '../i18n'
import { PRIVACY, SUPPORT, SUPPORT_ISSUES_URL, type LegalPage } from '../i18n/legal'

function LegalLayout({ page, children }: { page: LegalPage; children?: React.ReactNode }) {
  return (
    <div className="min-h-dvh bg-[var(--paper)]">
      <SiteNav />
      <main className="mx-auto max-w-3xl px-5 pb-24 pt-12 md:px-8 md:pt-16">
        <p className="eyebrow mb-4">{page.eyebrow}</p>
        <h1 className="font-display text-[clamp(2.4rem,5.5vw,4.2rem)] leading-[0.96] tracking-tight">{page.h1}</h1>
        <p className="mt-6 text-[15px] leading-relaxed text-[var(--ink-soft)]">{page.lead}</p>
        {page.updated && <p className="mt-3 text-xs text-[var(--muted)]">{page.updated}</p>}
        {children}
        <div className="mt-12 space-y-10">
          {page.sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`${s.id}-title`}>
              <h2 id={`${s.id}-title`} className="font-display text-2xl tracking-tight">{s.title}</h2>
              <div className="mt-3 space-y-3 text-[15px] leading-relaxed text-[var(--ink-soft)]">
                {s.body.map((p, i) => <p key={i}>{p}</p>)}
              </div>
            </section>
          ))}
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}

export function Privacy() {
  const lang = useLang()
  return <LegalLayout page={PRIVACY[lang]} />
}

export function Support() {
  const lang = useLang()
  return (
    <LegalLayout page={SUPPORT[lang]}>
      <a href={SUPPORT_ISSUES_URL} target="_blank" rel="noreferrer" className="btn-primary mt-8">
        {lang === 'tr' ? 'GitHub’da konu aç' : 'Open an issue on GitHub'}
      </a>
    </LegalLayout>
  )
}
