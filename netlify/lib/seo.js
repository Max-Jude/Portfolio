// Pure helpers shared by the Netlify edge functions: link-preview HTML, sitemap and RSS.
// Data is read through Supabase's public REST API with the anon key, so Row Level Security still applies.

export const BOT_RE = /facebookexternalhit|Facebot|LinkedInBot|WhatsApp|Twitterbot|Slackbot|TelegramBot|Discordbot|SkypeUriPreview|Pinterest|Embedly|redditbot|Mastodon/i

export function makeQuery(url, key) {
  const base = String(url || '').replace(/\/+$/, '')
  return async (table, params) => {
    if (!base || !key) return []
    try {
      const r = await fetch(`${base}/rest/v1/${table}?${new URLSearchParams(params)}`, { headers: { apikey: key, Authorization: `Bearer ${key}` } })
      return r.ok ? await r.json() : []
    } catch {
      return []
    }
  }
}

export const esc = (s = '') =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;')

const absolute = (url, base) => {
  if (!url) return ''
  try { return new URL(url, base).href } catch { return '' }
}

const clip = (s = '', n = 200) => {
  const t = String(s).replace(/\s+/g, ' ').trim()
  return t.length > n ? `${t.slice(0, n - 1).trimEnd()}…` : t
}

const first = async (query, table, params) => (await query(table, { limit: '1', ...params }))[0]

/** Preview HTML for one public URL path (home, /journey, /journey/:slug, /projects/:id). */
export async function ogHtml(base, pathname, query) {
  const [profile, settings] = await Promise.all([
    first(query, 'profile', { select: 'name,title,introduction,profile_image' }),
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

  const post = pathname.match(/^\/journey\/([a-z0-9-]{1,100})\/?$/)
  const proj = pathname.match(/^\/projects\/([0-9a-f-]{36})\/?$/i)
  if (post) {
    const p = await first(query, 'journey_posts', { select: 'title,excerpt,seo_title,seo_description,cover_image,published_at', slug: `eq.${post[1]}` })
    if (p) {
      title = `${p.seo_title || p.title} | My Tech Journey`
      description = clip(p.seo_description || p.excerpt, 200) || description
      image = p.cover_image || image
      path = `/journey/${post[1]}`
      type = 'article'
      published = p.published_at || ''
    }
  } else if (proj) {
    const p = await first(query, 'projects', { select: 'title,short_description,thumbnail_url', id: `eq.${proj[1]}`, status: 'eq.published' })
    if (p) {
      title = `${p.title} | ${siteName}`
      description = clip(p.short_description, 200) || description
      image = p.thumbnail_url || image
      path = `/projects/${proj[1]}`
    }
  } else if (/^\/journey\/?$/.test(pathname)) {
    title = `My Tech Journey | ${siteName}`
    description = "Notes on what I'm learning, building and figuring out along the way."
    path = '/journey'
  }

  const url = base + path
  const img = absolute(image, base)
  return `<!doctype html>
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
<meta name="twitter:card" content="${img ? 'summary_large_image' : 'summary'}">
<meta name="twitter:title" content="${esc(title)}">
<meta name="twitter:description" content="${esc(description)}">
${img ? `<meta name="twitter:image" content="${esc(img)}">` : ''}
</head><body>
<h1>${esc(title)}</h1><p>${esc(description)}</p><p><a href="${esc(url)}">${esc(url)}</a></p>
</body></html>`
}

export async function sitemapXml(base, query) {
  const [posts, projects] = await Promise.all([
    query('journey_posts', { select: 'slug,updated_at,published_at', status: 'eq.published', order: 'published_at.desc' }),
    query('projects', { select: 'id,updated_at', status: 'eq.published' }),
  ])
  const day = (v) => (v ? new Date(v).toISOString().slice(0, 10) : '')
  const entry = (path, lastmod) => `  <url><loc>${esc(base + path)}</loc>${lastmod ? `<lastmod>${day(lastmod)}</lastmod>` : ''}</url>`
  const urls = [
    entry('/'),
    posts.length ? entry('/journey', posts[0].updated_at || posts[0].published_at) : '',
    ...posts.map((p) => entry(`/journey/${p.slug}`, p.updated_at || p.published_at)),
    ...projects.map((p) => entry(`/projects/${p.id}`, p.updated_at)),
  ].filter(Boolean)
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join('\n')}\n</urlset>\n`
}

export async function rssXml(base, query) {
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
  return `<?xml version="1.0" encoding="UTF-8"?>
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
`
}
