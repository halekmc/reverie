import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import './index.css'
import Landing from './pages/Landing'
import Templates from './pages/Templates'
import Inspiration from './pages/Inspiration'
import MyBoards from './pages/MyBoards'
import Guide from './pages/Guide'
import EditorPage from './editor/EditorPage'
import { Privacy, Support } from './pages/Legal'
import { Toaster } from './components/Toast'
import { ensureFonts } from './lib/fonts'
import { requestPersistentStorage } from './lib/db'
import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'
import { t, useLang } from './i18n'

ensureFonts()
requestPersistentStorage()

function ScrollTop() {
  const { pathname, hash } = useLocation()
  useEffect(() => {
    if (hash) document.querySelector(hash)?.scrollIntoView({ behavior: 'smooth' })
    else window.scrollTo(0, 0)
  }, [pathname, hash])
  return null
}

/** Localised tab title for the site pages (the editor sets its own). */
function DocTitle() {
  const lang = useLang()
  const { pathname } = useLocation()
  useEffect(() => {
    if (!pathname.startsWith('/editor/')) document.title = t('meta.title')
  }, [pathname, lang])
  return null
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <BrowserRouter>
      <ScrollTop />
      <DocTitle />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/templates" element={<Templates />} />
        <Route path="/inspiration" element={<Inspiration />} />
        <Route path="/boards" element={<MyBoards />} />
        <Route path="/guide" element={<Guide />} />
        <Route path="/editor/:id" element={<EditorPage />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/support" element={<Support />} />
        <Route path="*" element={<Landing />} />
      </Routes>
      <Toaster />
    </BrowserRouter>
  </StrictMode>,
)
