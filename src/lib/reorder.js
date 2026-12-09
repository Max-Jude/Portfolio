import { supabase } from './supabase'

/** Move items[from] to position `to`, then persist sort_order = index. Returns an error or null. */
export async function reorder(table, items, from, to) {
  if (to < 0 || to >= items.length || from === to) return null
  const next = [...items]
  const [moved] = next.splice(from, 1)
  next.splice(to, 0, moved)
  const results = await Promise.all(
    next.map((it, i) => (it.sort_order === i ? null : supabase.from(table).update({ sort_order: i }).eq('id', it.id)))
  )
  return results.find((r) => r?.error)?.error || null
}
