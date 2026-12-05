// Vercel serverless entry for the image search API (/api/images/*).
// vercel.json rewrites /api/images/<path> → /api/images?__p=<path>; the shared
// Connect-style handler in server/imageSearch.mjs does the rest.
import { createImageApi } from '../server/imageSearch.mjs'

const handler = createImageApi()

export default async function images(req, res) {
  const u = new URL(req.url, 'http://local')
  const p = u.searchParams.get('__p')
  if (p !== null) {
    u.searchParams.delete('__p')
    req.url = `/api/images/${p}${u.search}`
  }
  await handler(req, res, () => {
    res.statusCode = 404
    res.end()
  })
}
