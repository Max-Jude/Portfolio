// /sitemap.xml: home, journey, every published story and project. Built from live data.
import { configured, esc, origin, query } from './_lib.js'

export default async function handler(req, res) {
  const base = origin(req)
  const [posts, projects] = configured
    ? await Promise.all([
        query('journey_posts', { select: 'slug,updated_at,published_at', status: 'eq.published', order: 'published_at.desc' }),
        query('projects', { select: 'id,updated_at', status: 'eq.published' }),
      ])
    : [[], []]

  const day = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '')
  const entry = (path, lastmod) => `  <url><loc>${esc(base + path)}</loc>${lastmod ? `<lastmod>${day(lastmod)}</lastmod>` : ''}</url>`
  const urls = [
    entry('/'),
    posts.length ? entry('/journey', posts[0].updated_at || posts[0].published_at) : '',
    ...posts.map((p) => entry(`/journey/${p.slug}`, p.updated_at || p.published_at)),
    ...projects.map((p) => entry(`/projects/${p.id}`, p.updated_at)),
  ].filter(Boolean)

  res.setHeader('Content-Type', 'application/xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`)
}
