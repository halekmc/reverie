import { LANGS, setLang, useLang, t } from '../i18n'

/** EN / TR switch. The choice is stored in localStorage and applied instantly everywhere. */
export default function LangSwitch({ className = '' }: { className?: string }) {
  const lang = useLang()
  return (
    <div className={`lang-switch ${className}`} role="group" aria-label={t('lang.label')}>
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          aria-pressed={lang === l.id}
          title={l.name}
          aria-label={lang === l.id ? l.name : t('lang.switchTo', { name: l.name })}
          className={lang === l.id ? 'is-active' : ''}
          onClick={() => setLang(l.id)}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
