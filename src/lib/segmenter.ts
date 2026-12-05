// "Tap an object" segmentation, fully on-device.
// Google MediaPipe Interactive Segmenter (Apache-2.0) with the MagicTouch model.
// The WASM runtime and the model are served from this site (public/mediapipe),
// loaded only the first time Smart select is used. No API, key or account.

import type { InteractiveSegmenterLegacy } from '@mediapipe/tasks-vision'

const BASE = `${import.meta.env.BASE_URL}mediapipe`
let pending: Promise<InteractiveSegmenterLegacy> | null = null

export function loadSegmenter() {
  if (!pending) {
    pending = (async () => {
      const { FilesetResolver, InteractiveSegmenterLegacy } = await import('@mediapipe/tasks-vision')
      const fileset = await FilesetResolver.forVisionTasks(`${BASE}/wasm`)
      return InteractiveSegmenterLegacy.createFromOptions(fileset, {
        baseOptions: { modelAssetPath: `${BASE}/magic_touch.tflite`, delegate: 'CPU' },
        outputConfidenceMasks: true,
        outputCategoryMask: false,
      })
    })()
    pending.catch(() => (pending = null))
  }
  return pending
}

/** Segments the object under a normalised point. Returns a 0..1 confidence map. */
export async function segmentAt(image: HTMLCanvasElement, nx: number, ny: number) {
  const seg = await loadSegmenter()
  return new Promise<{ data: Float32Array; width: number; height: number }>((resolve, reject) => {
    try {
      seg.segment(image, { keypoint: { x: nx, y: ny } }, (r) => {
        const m = r.confidenceMasks?.[0]
        if (!m) return reject(new Error('no mask'))
        resolve({ data: m.getAsFloat32Array().slice(), width: m.width, height: m.height })
      })
    } catch (e) {
      reject(e)
    }
  })
}
