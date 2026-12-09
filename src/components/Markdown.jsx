import { Fragment, useState } from 'react'
import { Check, Copy } from 'lucide-react'

// A small, dependency-free Markdown renderer. It builds React elements (never raw HTML),
// so content can't inject scripts. Supports headings, paragraphs, emphasis, inline code,
// fenced code, links, images, block quotes, nested lists, tables and rules.

const safeUrl = (u = '') => {
  const v = u.trim()
  return /^(https?:\/\/|mailto:|\/|#)/i.test(v) ? v : '#'
}
const isExternal = (u) => /^https?:\/\//i.test(u)

const INLINE =
  /(`+)([\s\S]*?[^`])\1(?!`)|!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"[^"]*")?\)|\*\*([\s\S]+?)\*\*|__([\s\S]+?)__|~~([\s\S]+?)~~|\*([^\s*][\s\S]*?)\*|(?<!\w)_([^\s_][\s\S]*?)_(?!\w)/

function inline(text, keyBase = 'i') {
  const out = []
  let rest = text
  let n = 0
  while (rest) {
    const m = INLINE.exec(rest)
    if (!m) {
      out.push(rest)
      break
    }
    if (m.index > 0) out.push(rest.slice(0, m.index))
    const key = `${keyBase}-${n++}`
    if (m[2] !== undefined) {
      out.push(<code key={key} className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-[0.88em] text-ink">{m[2].trim()}</code>)
    } else if (m[4] !== undefined) {
      out.push(<img key={key} src={safeUrl(m[4])} alt={m[3]} title={m[5]} loading="lazy" className="inline-block max-w-full rounded-lg" />)
    } else if (m[7] !== undefined) {
      const href = safeUrl(m[7])
      out.push(
        <a key={key} href={href} {...(isExternal(href) ? { target: '_blank', rel: 'noopener noreferrer' } : {})} className="font-medium text-accent-text underline underline-offset-2 hover:no-underline">
          {inline(m[6], key)}
        </a>
      )
    } else if (m[8] !== undefined || m[9] !== undefined) {
      out.push(<strong key={key} className="font-semibold text-ink">{inline(m[8] ?? m[9], key)}</strong>)
    } else if (m[10] !== undefined) {
      out.push(<del key={key}>{inline(m[10], key)}</del>)
    } else {
      out.push(<em key={key}>{inline(m[11] ?? m[12], key)}</em>)
    }
    rest = rest.slice(m.index + m[0].length)
  }
  return out
}

function CodeBlock({ code, lang }) {
  const [copied, setCopied] = useState(false)
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {
      /* clipboard unavailable */
    }
  }
  return (
    <figure className="my-6 overflow-hidden rounded-xl border border-line bg-surface-2">
      <div className="flex items-center justify-between border-b border-line px-4 py-1.5 text-xs text-ink-3">
        <span>{lang || 'code'}</span>
        <button type="button" onClick={copy} className="inline-flex items-center gap-1 rounded px-1.5 py-1 hover:text-ink" aria-label="Copy code">
          {copied ? <Check size={13} /> : <Copy size={13} />} {copied ? 'Copied' : 'Copy'}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13.5px] leading-relaxed text-ink"><code className="font-mono">{code}</code></pre>
    </figure>
  )
}

const indentOf = (l) => l.match(/^\s*/)[0].replace(/\t/g, '  ').length
const LIST_RE = /^(\s*)([-*+]|\d+[.)])\s+(.*)$/
const isTableSep = (l) => /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(l || '')
const splitRow = (l) => l.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim())

function blocks(src, keyBase = 'b') {
  const lines = src.replace(/\r\n?/g, '\n').split('\n')
  const out = []
  let i = 0
  let n = 0
  const key = () => `${keyBase}-${n++}`

  while (i < lines.length) {
    const line = lines[i]
    if (!line.trim()) { i++; continue }

    // fenced code
    const fence = /^\s*(```+|~~~+)\s*([\w+#.-]*)/.exec(line)
    if (fence) {
      const buf = []
      i++
      while (i < lines.length && !lines[i].trim().startsWith(fence[1])) buf.push(lines[i++])
      i++
      out.push(<CodeBlock key={key()} code={buf.join('\n')} lang={fence[2]} />)
      continue
    }

    // heading
    const h = /^(#{1,6})\s+(.*?)\s*#*\s*$/.exec(line)
    if (h) {
      const level = h[1].length
      const k = key()
      if (level <= 2) out.push(<h2 key={k} className="mb-3 mt-12 font-display text-2xl font-semibold tracking-tight text-ink">{inline(h[2], k)}</h2>)
      else if (level === 3) out.push(<h3 key={k} className="mb-2 mt-9 font-display text-xl font-semibold tracking-tight text-ink">{inline(h[2], k)}</h3>)
      else out.push(<h4 key={k} className="mb-2 mt-7 font-display text-lg font-semibold text-ink">{inline(h[2], k)}</h4>)
      i++
      continue
    }

    // rule
    if (/^\s*([-*_])(\s*\1){2,}\s*$/.test(line)) {
      out.push(<hr key={key()} className="my-10 border-line" />)
      i++
      continue
    }

    // blockquote
    if (/^\s*>/.test(line)) {
      const buf = []
      while (i < lines.length && /^\s*>/.test(lines[i])) buf.push(lines[i++].replace(/^\s*>\s?/, ''))
      const k = key()
      out.push(<blockquote key={k} className="my-6 border-l-2 border-accent pl-5 italic text-ink-2">{blocks(buf.join('\n'), k)}</blockquote>)
      continue
    }

    // table
    if (line.includes('|') && isTableSep(lines[i + 1])) {
      const head = splitRow(line)
      const aligns = splitRow(lines[i + 1]).map((c) => (/^:-+:$/.test(c) ? 'center' : /-+:$/.test(c) ? 'right' : 'left'))
      i += 2
      const rows = []
      while (i < lines.length && lines[i].trim() && lines[i].includes('|')) rows.push(splitRow(lines[i++]))
      const k = key()
      out.push(
        <div key={k} className="my-6 overflow-x-auto rounded-xl border border-line">
          <table className="w-full border-collapse text-left text-[15px]">
            <thead className="bg-surface-2 text-ink">
              <tr>{head.map((c, j) => <th key={j} style={{ textAlign: aligns[j] }} className="px-4 py-2.5 font-semibold">{inline(c, `${k}h${j}`)}</th>)}</tr>
            </thead>
            <tbody className="divide-y divide-line text-ink-2">
              {rows.map((r, ri) => (
                <tr key={ri}>{head.map((_, j) => <td key={j} style={{ textAlign: aligns[j] }} className="px-4 py-2.5">{inline(r[j] || '', `${k}r${ri}c${j}`)}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      )
      continue
    }

    // list (nested via indentation)
    const li = LIST_RE.exec(line)
    if (li) {
      const base = indentOf(line)
      const ordered = /\d/.test(li[2])
      const items = []
      while (i < lines.length) {
        const m = LIST_RE.exec(lines[i])
        if (m && indentOf(lines[i]) === base && /\d/.test(m[2]) === ordered) {
          items.push({ text: [m[3]], sub: [] })
          i++
        } else if (items.length && lines[i].trim() && indentOf(lines[i]) > base) {
          const cur = items[items.length - 1]
          if (LIST_RE.test(lines[i]) || cur.sub.length) cur.sub.push(lines[i].slice(Math.min(indentOf(lines[i]), base + 2)))
          else cur.text.push(lines[i].trim())
          i++
        } else break
      }
      const k = key()
      const Tag = ordered ? 'ol' : 'ul'
      out.push(
        <Tag key={k} className={`my-5 space-y-2 pl-6 text-ink-2 ${ordered ? 'list-decimal' : 'list-disc'} marker:text-ink-3`}>
          {items.map((it, j) => (
            <li key={j} className="pl-1">
              {inline(it.text.join(' '), `${k}-${j}`)}
              {it.sub.length > 0 && blocks(it.sub.join('\n'), `${k}-${j}s`)}
            </li>
          ))}
        </Tag>
      )
      continue
    }

    // standalone image -> figure
    const img = /^\s*!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)\s*$/.exec(line)
    if (img) {
      out.push(
        <figure key={key()} className="my-8">
          <img src={safeUrl(img[2])} alt={img[1]} loading="lazy" className="w-full rounded-xl border border-line" />
          {(img[3] || img[1]) && <figcaption className="mt-2 text-center text-sm text-ink-3">{img[3] || img[1]}</figcaption>}
        </figure>
      )
      i++
      continue
    }

    // paragraph
    const buf = [line.trim()]
    i++
    while (
      i < lines.length && lines[i].trim() &&
      !/^\s*(```|~~~|#{1,6}\s|>)/.test(lines[i]) && !LIST_RE.test(lines[i]) &&
      !/^\s*([-*_])(\s*\1){2,}\s*$/.test(lines[i]) && !/^\s*!\[[^\]]*\]\([^)]*\)\s*$/.test(lines[i])
    ) buf.push(lines[i++].trim())
    const k = key()
    out.push(<p key={k} className="my-5 text-ink-2">{inline(buf.join(' '), k)}</p>)
  }
  return out.map((el, j) => <Fragment key={j}>{el}</Fragment>)
}

export default function Markdown({ children, className = '' }) {
  return <div className={`text-[17px] leading-[1.8] ${className}`}>{blocks(String(children || ''))}</div>
}
