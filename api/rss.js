// /rss.xml: RSS 2.0 feed of the latest published stories.
import { absolute, clip, esc, origin, query } from './_lib.js'

export default async function handler(req, res) {
  const base = origin(req)
  const [posts, profileRows] = await Promise.all([
    query('journey_posts', { select: 'title,slug,excerpt,cover_image,tags,published_at', status: 'eq.published', order: 'published_at.desc', limit: '30' }),
    query('profile', { select: 'name', limit: '1' }),
  ])
  const name = profileRows[0]?.name || 'Portfolio'
  const items = posts.map((p) => {
    const link = `${base}/journey/${p.slug}`
    const img = absolute(p.cover_image, base)
    return `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(link)}</link>
      <guid isPermaLink="true">${esc(link)}</guid>
      ${p.published_at ? `<pubDate>${new Date(p.published_at).toUTCString()}</pubDate>` : ''}
      ${(p.tags || []).map((t) => `<category>${esc(t)}</category>`).join('')}
      <description>${esc(clip(p.excerpt, 400))}</description>
      ${img ? `<enclosure url="${esc(img)}" type="image/jpeg" length="0"/>` : ''}
    </item>`
  })

  res.setHeader('Content-Type', 'application/rss+xml; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=86400')
  res.status(200).send(`<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${esc(name)}: My Tech Journey</title>
    <link>${esc(base)}/journey</link>
    <description>Notes on what I'm learning, building and figuring out along the way.</description>
    <language>en</language>
    <atom:link href="${esc(base)}/rss.xml" rel="self" type="application/rss+xml"/>
${items.join('\n')}
  </channel>
</rss>
`)
}
