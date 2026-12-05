import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import SiteNav, { SiteFooter } from '../components/SiteNav'
import BoardPreview from '../components/BoardPreview'
import { boardsRepo } from '../lib/db'
import { duplicateBoard } from '../lib/boards'
import type { Board } from '../lib/types'
import { timeAgo } from '../lib/util'
import { Icon, Modal } from '../components/ui'
import { toast } from '../components/Toast'
import { useT } from '../i18n'

export default function MyBoards() {
  const t = useT()
  const nav = useNavigate()
  const [boards, setBoards] = useState<Board[] | null>(null)
  const [renaming, setRenaming] = useState<string | null>(null)
  const [confirm, setConfirm] = useState<Board | null>(null)
  const load = () => boardsRepo.list().then(setBoards, () => setBoards([]))
  useEffect(() => {
    load()
  }, [])
  const rename = async (b: Board, title: string) => {
    setRenaming(null)
    if (!title.trim() || title === b.title) return
    await boardsRepo.put({ ...b, title: title.trim(), updatedAt: Date.now() })
    load()
  }
  return (
    <div className="min-h-dvh bg-[var(--paper)]">
      <SiteNav />
      <section className="mx-auto max-w-[1320px] px-5 pb-24 pt-12 md:px-8 md:pt-16">
        <div className="mb-10 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="eyebrow mb-3">{t('boards.eyebrow')}</p>
            <h1 className="font-display text-[clamp(2.6rem,6vw,4.6rem)] leading-none tracking-tight">{t('boards.h1')}</h1>
          </div>
          <Link to="/templates" className="btn-primary"><Icon name="plus" size={16} /> {t('boards.new')}</Link>
        </div>
        {boards === null ? (
          <p className="text-[var(--muted)]">{t('common.loading')}</p>
        ) : boards.length === 0 ? (
          <div className="rounded-[18px] border border-dashed border-[var(--line)] bg-white/40 px-6 py-20 text-center">
            <p className="font-display text-3xl italic">{t('boards.empty.h')}</p>
            <p className="mx-auto mt-2 max-w-sm text-[var(--muted)]">{t('boards.empty.p')}</p>
            <Link to="/templates" className="btn-primary mt-6 inline-flex">{t('boards.empty.cta')}</Link>
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-x-5 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
            {boards.map((b) => (
              <article key={b.id} className="group">
                <Link to={`/editor/${b.id}`} className="block" aria-label={t('boards.openAria', { title: b.title })}>
                  <BoardPreview board={b} className="rounded-sm shadow-[0_18px_40px_-22px_rgba(43,32,21,.55)] transition duration-500 group-hover:-translate-y-1" />
                </Link>
                <div className="mt-3">
                  {renaming === b.id ? (
                    <input autoFocus defaultValue={b.title} onFocus={(e) => e.target.select()} className="input" onBlur={(e) => rename(b, e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setRenaming(null) }} aria-label={t('boards.titleAria')} />
                  ) : (
                    <h2 className="truncate font-display text-xl">{b.title}</h2>
                  )}
                  <p className="text-xs text-[var(--muted)]">{t('boards.edited', { ago: timeAgo(b.updatedAt) })} · {b.width}×{b.height}</p>
                  <div className="mt-2 flex flex-wrap gap-1">
                    <button className="chip" onClick={() => nav(`/editor/${b.id}`)}>{t('boards.open')}</button>
                    <button className="chip" onClick={() => setRenaming(b.id)}>{t('boards.rename')}</button>
                    <button className="chip" onClick={async () => { await duplicateBoard(b); toast(t('boards.duplicated'), 'success'); load() }}>{t('boards.duplicate')}</button>
                    <button className="chip" onClick={() => setConfirm(b)}>{t('boards.delete')}</button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
      <Modal open={!!confirm} onClose={() => setConfirm(null)} label={t('boards.confirm.label')}>
        <div className="p-7">
          <h2 className="font-display text-3xl">{t('boards.confirm.h', { title: confirm?.title ?? '' })}</h2>
          <p className="mt-2 text-sm text-[var(--muted)]">{t('boards.confirm.p')}</p>
          <div className="mt-6 flex justify-end gap-2">
            <button className="btn-soft" onClick={() => setConfirm(null)}>{t('boards.confirm.keep')}</button>
            <button className="btn-primary bg-[#7a2f2a]" onClick={async () => { await boardsRepo.delete(confirm!.id); setConfirm(null); toast(t('boards.deleted')); load() }}>{t('boards.confirm.delete')}</button>
          </div>
        </div>
      </Modal>
      <SiteFooter />
    </div>
  )
}
