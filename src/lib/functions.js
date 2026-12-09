import { supabase } from './supabase'

/** Call a Supabase Edge Function and return a readable error message on failure. */
export async function invokeFn(name, body = {}) {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) {
    let msg = error.message || 'Request failed'
    try {
      const j = await error.context.json()
      msg = j?.error || j?.message || msg
    } catch {
      /* not JSON */
    }
    if (/not found|failed to send/i.test(msg))
      msg = `The "${name}" function is not deployed yet. Follow supabase/functions/README.md.`
    throw new Error(msg)
  }
  if (data?.error) throw new Error(data.error)
  return data
}
