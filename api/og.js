// Link previews for LinkedIn, WhatsApp, X, Slack, Telegram and friends.
// These crawlers do not run JavaScript, so they never see the tags a single-page app sets in the browser.
// vercel.json sends only those crawlers here; visitors still get the normal app.
import { absolute, clip, esc, origin, query } from './_lib.js'

const first = async (table, params) => (await query(table, { limit: '1', ...params }))[0]

export default async function handler(req, res) {
  const base = origin(req)
  const slug = String(req.query.slug || '')
  const id = String(req.query.id || '')
  const page = String(req.query.page || '')

  const [profile, settings] = await Promise.all([
    first('profile', { select: 'name,title,introduction,profile_image' }),
    query('settings', { select: 'key,value', key: 'in.(site_title,site_description)' }),
  ])
  const s = Object.fromEntries(settings.map((r) => [r.key, r.value]))
  const siteName = profile?.name || 'Portfolio'

  let title = s.site_title || [profile?.name, profile?.title].filter(Boolean).join(' – ') || 'Developer Portfolio'
  let description = s.site_description || clip(profile?.introduction, 200) || 'Software developer portfolio: projects, experience and skills.'
  let image = profile?.profile_image || ''
  let path = '/'
  let type = 'website'
  let published = ''

  if (slug && /^[a-z0-9-]{1,100}$/.test(slug)) {
    const post = await first('journey_posts', { select: 'title,excerpt,seo_title,seo_description,cover_image,published_at', slug: `eq.${slug}` })
    if (post) {
      title = `${post.seo_title || post.title} | My Tech Journey`
      description = clip(post.seo_description || post.excerpt, 200) || description
      image = post.cover_image || image
      path = `/journey/${slug}`
      type = 'article'
      published = post.published_at || ''
    }
  } else if (id && /^[0-9a-f-]{36}$/i.test(id)) {
    const p = await first('projects', { select: 'title,short_description,thumbnail_url', id: `eq.${id}`, status: 'eq.published' })
    if (p) {
      title = `${p.title} | ${siteName}`
      description = clip(p.short_description, 200) || description
      image = p.thumbnail_url || image
      path = `/projects/${id}`
    }
  } else if (page === 'journey') {
    title = `My Tech Journey | ${siteName}`
    description = "Notes on what I'm learning, building and figuring out along the way."
    path = '/journey'
  }

  const url = base + path
  const img = absolute(image, base)
  const card = img ? 'summary_large_image' : 'summary'

  const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8">
<title>${esc(title)}</title>
<meta name="description" content="${esc(description)}">
<link rel="canonical" href="${esc(url)}">
<meta property="og:site_name" content="${esc(siteName)}">
<meta property="og:type" content="${type}">
<meta property="og:url" content="${esc(url)}">
<meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}">
${img ? `<meta property="og:image" content="${esc(img)}">` : ''}
${published ? `<meta property="article:published_time" content="${esc(published)}">` : ''}
<meta name="twitter:card" content="${card}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${img ? `<meta name="twitter:image" content="${esc(img)}">` : ''}
</head><body>
<h1>${esc(title)}</h1><p>${esc(description)}</p><p><a href="${esc(url)}">${esc(url)}</a></p>
</body></html>`

  res.setHeader('Content-Type', 'text/html; charset=utf-8')
  res.setHeader('Cache-Control', 'public, s-maxage=600, stale-while-revalidate=86400')
  res.status(200).send(html)
}
