# Reverie — Vision Board Studio

A local-first vision board studio that runs in the browser, with no account needed. Editorial and scrapbook templates, a full canvas editor, a photo-to-sticker maker and print-ready export — all on your device, with no API keys.

**Live:** https://reverie-eta-bice.vercel.app · *[Türkçe açıklama aşağıda](#türkçe)*

![Landing page](docs/screenshots/landing.jpg)

## Features

- **Templates and Smart Layout** — start from a ready-made template, or upload your photos and let Reverie arrange them.
- **Canvas editor** — move, resize, rotate; masks, frames, filters, layers, alignment guides, undo / redo.
- **Sticker maker** — cut objects out of photos (smart select, magic wand, lasso, erase / restore, shape cut-outs) or make badges from text and emoji; die-cut border and soft shadow.
- **Image search** — openly licensed images from Openverse and Wikimedia Commons; creator, source and licence are saved with every image.
- **Export** — Instagram, Pinterest, phone / desktop wallpaper, A4 / A3 print; PNG, JPG or PDF (with DPI and margin settings).
- **Turkish (default) and English** interface, plus a step-by-step **Guide** page (`/guide`).
- **Local-first** — boards and photos stay in the browser's IndexedDB; no account, no server-side storage.

| Templates | Editor |
| --- | --- |
| ![Templates](docs/screenshots/templates.jpg) | ![Editor](docs/screenshots/editor.jpg) |
| **Sticker maker** | **Guide** |
| ![Sticker maker](docs/screenshots/sticker-maker.jpg) | ![Guide](docs/screenshots/guide.jpg) |

## Run

Requires Node.js 20 or newer.

```bash
npm install
npm run dev                  # http://localhost:5173 (includes the image search API)
npm run build && npm start   # production: dist/ + the API on PORT (default 4173)
```

Before `npm run dev` and `npm run build`, the MediaPipe WASM files are copied automatically from `node_modules` to `public/mediapipe/wasm/` (`scripts/copy-mediapipe.mjs`).

## Deploying to Vercel

The project is ready for Vercel; no environment variables are needed.

- The static site is served from `dist/`, and every page falls back to `index.html` as an SPA (`vercel.json`).
- Image search runs through the `api/images.js` serverless function (`/api/images/providers | search | file`).
- Because of Vercel's response size limit, proxied images are capped at 4.3 MB there.

```bash
npm i -g vercel
vercel          # preview
vercel --prod   # production
```

Or import the GitHub repository from the Vercel dashboard; settings are read from `vercel.json`.

## How the sticker maker works

Everything happens in the browser on a canvas. Smart select uses Google MediaPipe's **Interactive Segmenter** task with the **MagicTouch** model (`@mediapipe/tasks-vision`, Apache-2.0). The runtime (~15 MB WASM) and the model (~6 MB) are served from `public/mediapipe/` and only downloaded the first time smart select is used. Photos never leave the device.

Saved stickers are written to IndexedDB as transparent PNGs and listed under *My stickers*.

## Image search

Google Images has no usable official API, and scraping is not allowed. So search uses two open sources that need **no key and no account**, through a small server-side proxy (`server/imageSearch.mjs`):

| Source | Licence shown |
| --- | --- |
| Openverse | CC licences that allow modification, CC0, public domain |
| Wikimedia Commons | Free licences / public domain from file metadata |

Responses are cached for 24 hours. Full-size images stream through `/api/images/file` with a fixed host allow-list and are then stored locally, so boards work offline and export without CORS problems. Both sources are mostly tagged in English, so Turkish searches with few results are retried using a small Turkish→English glossary (`server/trGlossary.mjs`).

## Stack

Vite, React 19, TypeScript, Tailwind CSS v4, Konva (react-konva), idb, jsPDF, MediaPipe Tasks Vision.

## Project structure

```
src/lib       data model, templates, Smart Layout, export, storage, sticker engine
src/render    Konva board renderer shared by the editor, previews and export
src/editor    editor state (undo / redo, autosave), canvas, panels, sticker maker
src/pages     landing, templates, inspiration, my boards, guide
src/i18n      dictionaries (en.ts, tr.ts) and guide content (guide.en.ts, guide.tr.ts)
server/       image search API (dev middleware + production server)
api/          Vercel serverless function
```

To add a language, add a dictionary under `src/i18n/` and an entry in `LANGS`; missing keys fail the build.

## Licences and credits

- Curated photos: [Lorem Picsum](https://picsum.photos) (photos from Unsplash, Unsplash License).
- Search results: [Openverse](https://openverse.org) and [Wikimedia Commons](https://commons.wikimedia.org); each image's own licence is saved with it.
- Smart select: [MediaPipe](https://ai.google.dev/edge/mediapipe) Interactive Segmenter and the MagicTouch model (Apache-2.0).

---

## Türkçe

**Canlı:** https://reverie-eta-bice.vercel.app

**Reverie**, tarayıcıda çalışan ve hesap gerektirmeyen bir vizyon panosu (vision board) atölyesidir. Editoryal ve scrapbook şablonları, tam donanımlı bir tuval editörü, Akıllı Yerleşim, fotoğraftan sticker kesme ve baskıya hazır dışa aktarma sunar; hepsi cihazında, hiçbir API anahtarı olmadan.

### Özellikler

- **Şablonlar ve Akıllı Yerleşim** — hazır bir şablonla başla ya da fotoğraflarını yükle, Reverie senin için yerleştirsin.
- **Tuval editörü** — taşı, boyutlandır, döndür; maske, çerçeve, filtre, katmanlar, hizalama kılavuzları, geri al / yinele.
- **Sticker oluşturucu** — fotoğraftan nesne kesme (akıllı seçim, sihirli değnek, kement, silgi / geri getir, şekil kesimi) ya da yazı ve emojiden rozet; beyaz kesim kenarı ve yumuşak gölge.
- **Görsel arama** — Openverse ve Wikimedia Commons'taki açık lisanslı görseller; sanatçı, kaynak ve lisans görselle birlikte saklanır.
- **Dışa aktarma** — Instagram, Pinterest, telefon / masaüstü duvar kağıdı, A4 / A3 baskı; PNG, JPG ya da PDF (DPI ve kenar boşluğu ayarlı).
- **Türkçe (varsayılan) ve İngilizce** arayüz, adım adım **Rehber** sayfası (`/guide`).
- **Yerel öncelikli** — panolar ve fotoğraflar tarayıcının IndexedDB deposunda kalır; hesap ya da sunucu tarafı depolama yok.

### Çalıştırma

Node.js 20 veya üstü gerekir.

```bash
npm install
npm run dev                  # http://localhost:5173 (görsel arama API'si dahil)
npm run build && npm start   # üretim: dist/ + API, PORT (varsayılan 4173)
```

### Vercel'e yayınlama

Proje Vercel için hazırdır, ortam değişkeni gerekmez. Statik site `dist/` klasöründen sunulur, görsel arama `api/images.js` sunucusuz fonksiyonu üzerinden çalışır. `vercel --prod` komutuyla ya da GitHub deposunu Vercel panelinden içe aktararak yayınlayabilirsin.

### Gizlilik ve lisanslar

Akıllı seçim, MediaPipe Interactive Segmenter (Apache-2.0) ile tamamen cihazda çalışır; model ilk kullanımda bir kez indirilir ve fotoğraflar cihazdan çıkmaz. Arama sonuçları Openverse ve Wikimedia Commons'tan gelir, her görselin lisansı görselle birlikte saklanır. Seçilmiş fotoğraflar Lorem Picsum'dan (Unsplash Lisansı) gelir.
