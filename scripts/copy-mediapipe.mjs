// Copies the MediaPipe WASM runtime from node_modules into public/ so smart
// select is served from this site (kept out of git; runs before dev/build).
import { cpSync, mkdirSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('..', import.meta.url))
const from = `${root}node_modules/@mediapipe/tasks-vision/wasm`
const to = `${root}public/mediapipe/wasm`
mkdirSync(to, { recursive: true })
for (const f of ['vision_wasm_internal.js', 'vision_wasm_internal.wasm']) cpSync(`${from}/${f}`, `${to}/${f}`)
console.log('mediapipe wasm → public/mediapipe/wasm')
