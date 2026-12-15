import { useState } from 'react'
import { Link, NavLink } from 'react-router-dom'
import { Logo } from './Logo'
import { Icon } from './ui'
import LangSwitch from './LangSwitch'
import { useT, type Key } from '../i18n'

const LINKS: { to: string; key: Key; end?: boolean }[] = [
  { to: '/', key: 'nav.home', end: true },
  { to: '/templates', key: 'nav.templates' },
  { to: '/inspiration', key: 'nav.inspiration' },
  { to: '/guide', key: 'nav.guide' },
  { to: '/boards', key: 'nav.boards' },
]

export default function SiteNav() {
  const t = useT()
  const [open, setOpen] = useState(false)
  return (
    <header className="site-nav">
      <div className="mx-auto flex h-16 max-w-[1320px] items-center justify-between gap-3 px-5 md:px-8">
        <Link to="/" aria-label={t('nav.homeAria')}>
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 lg:flex xl:gap-7" aria-label={t('nav.main')}>
          {LINKS.map((l) =>
            l.to.includes('#') ? (
              <a key={l.to} href={l.to} className="nav-link">{t(l.key)}</a>
            ) : (
              <NavLink key={l.to} to={l.to} end={l.end} className={({ isActive }) => `nav-link ${isActive ? 'is-active' : ''}`}>
                {t(l.key)}
              </NavLink>
            ),
          )}
        </nav>
        <div className="flex items-center gap-2">
          <LangSwitch />
          <Link to="/templates" className="btn-primary hidden sm:inline-flex">{t('nav.create')}</Link>
          <button className="icon-btn lg:hidden" aria-label={t('nav.menu')} aria-expanded={open} onClick={() => setOpen(!open)}>
            <Icon name={open ? 'close' : 'menu'} />
          </button>
        </div>
      </div>
      {open && (
        <nav className="border-t border-[var(--line)] bg-[var(--paper)] px-5 py-4 lg:hidden" aria-label={t('nav.mobile')}>
          {LINKS.map((l) =>
            l.to.includes('#') ? (
              <a key={l.to} href={l.to} onClick={() => setOpen(false)} className="block py-2 font-display text-2xl">{t(l.key)}</a>
            ) : (
              <Link key={l.to} to={l.to} onClick={() => setOpen(false)} className="block py-2 font-display text-2xl">{t(l.key)}</Link>
            ),
          )}
          <Link to="/templates" onClick={() => setOpen(false)} className="btn-primary mt-3 w-full">{t('nav.create')}</Link>
        </nav>
      )}
    </header>
  )
}

export function SiteFooter() {
  const t = useT()
  return (
    <footer className="border-t border-[var(--line)] bg-[var(--paper)]">
      <div className="mx-auto grid max-w-[1320px] gap-8 px-5 py-12 md:grid-cols-[1.4fr_1fr_1fr_1fr] md:px-8">
        <div>
          <Logo />
          <p className="mt-3 max-w-xs text-sm text-[var(--muted)]">{t('footer.tagline')}</p>
          <LangSwitch className="mt-4" />
        </div>
        <div className="text-sm">
          <div className="eyebrow mb-3">{t('footer.create')}</div>
          <Link to="/templates" className="block py-1 hover:underline">{t('nav.templates')}</Link>
          <Link to="/templates?start=blank" className="block py-1 hover:underline">{t('footer.blank')}</Link>
          <Link to="/templates?start=smart" className="block py-1 hover:underline">{t('footer.smart')}</Link>
        </div>
        <div className="text-sm">
          <div className="eyebrow mb-3">{t('footer.explore')}</div>
          <Link to="/inspiration" className="block py-1 hover:underline">{t('nav.inspiration')}</Link>
          <Link to="/boards" className="block py-1 hover:underline">{t('footer.boards')}</Link>
          <Link to="/guide" className="block py-1 hover:underline">{t('nav.guide')}</Link>
        </div>
        <div className="text-sm text-[var(--muted)]">
          <div className="eyebrow mb-3">{t('footer.know')}</div>
          <p>{t('footer.privacy')}</p>
          <p className="mt-2 text-xs">{t('footer.credits')}</p>
          <p className="mt-3 flex gap-4 text-[var(--ink)]">
            <Link to="/privacy" className="hover:underline">{t('footer.privacyLink')}</Link>
            <Link to="/support" className="hover:underline">{t('footer.supportLink')}</Link>
          </p>
        </div>
      </div>
    </footer>
  )
}
