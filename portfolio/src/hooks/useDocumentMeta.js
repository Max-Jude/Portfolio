import { useEffect } from 'react'

function setMeta(name, content, attr = 'name') {
  let el = document.head.querySelector(`meta[${attr}="${name}"]`)
  if (!el) {
    el = document.createElement('meta')
    el.setAttribute(attr, name)
    document.head.appendChild(el)
  }
  el.setAttribute('content', content)
  return el
}

export function useDocumentMeta({ title, description, noindex = false }) {
  useEffect(() => {
    if (title) {
      document.title = title
      setMeta('og:title', title, 'property')
    }
    if (description) {
      setMeta('description', description)
      setMeta('og:description', description, 'property')
    }
    let robots
    if (noindex) robots = setMeta('robots', 'noindex, nofollow')
    return () => robots?.remove()
  }, [title, description, noindex])
}
