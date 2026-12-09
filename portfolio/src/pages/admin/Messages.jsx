import { useEffect, useMemo, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Inbox, MailOpen, Mail, Reply, Trash2, ChevronDown } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, EmptyState, PageSpinner } from '../../components/ui/Bits'
import { formatDateTime, timeAgo, cn } from '../../lib/format'

export default function AdminMessages() {
  const { refreshUnread } = useOutletContext()
  const toast = useToast()
  const confirm = useConfirm()
  const [messages, setMessages] = useState([])
  const [loading, setLoading] = useState(true)
  const [filter, setFilter] = useState('all')
  const [openId, setOpenId] = useState(null)

  useEffect(() => {
    supabase.from('contact_messages').select('*').order('created_at', { ascending: false }).then(({ data, error }) => {
      if (error) toast.error(`Could not load messages: ${error.message}`)
      setMessages(data || [])
      setLoading(false)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const unreadCount = messages.filter((m) => !m.read).length
  const shown = useMemo(() => (filter === 'unread' ? messages.filter((m) => !m.read) : messages), [messages, filter])

  const setRead = async (m, read) => {
    setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read } : x)))
    const { error } = await supabase.from('contact_messages').update({ read }).eq('id', m.id)
    if (error) {
      setMessages((prev) => prev.map((x) => (x.id === m.id ? { ...x, read: m.read } : x)))
      return toast.error(`Could not update message: ${error.message}`)
    }
    refreshUnread()
  }

  const toggleOpen = (m) => {
    const opening = openId !== m.id
    setOpenId(opening ? m.id : null)
    if (opening && !m.read) setRead(m, true)
  }

  const remove = async (m) => {
    if (!(await confirm({ title: 'Delete message?', message: `Delete the message from ${m.name}? This cannot be undone.`, confirmLabel: 'Delete message', danger: true }))) return
    const { error } = await supabase.from('contact_messages').delete().eq('id', m.id)
    if (error) return toast.error(`Could not delete message: ${error.message}`)
    setMessages((prev) => prev.filter((x) => x.id !== m.id))
    toast.success('Message deleted.')
    refreshUnread()
  }

  const replyHref = (m) =>
    `mailto:${m.email}?subject=${encodeURIComponent(`Re: ${m.subject || 'Your message'}`)}&body=${encodeURIComponent(`\n\n— On ${formatDateTime(m.created_at)}, ${m.name} wrote:\n> ${m.message.replace(/\n/g, '\n> ')}`)}`

  return (
    <>
      <PageHeader title="Messages" description="Submissions from your contact form." />

      {loading ? (
        <PageSpinner />
      ) : messages.length === 0 ? (
        <EmptyState icon={Inbox} title="No messages yet">When someone uses your contact form, their message shows up here.</EmptyState>
      ) : (
        <>
          <div className="mb-4 inline-flex rounded-lg border border-line bg-surface p-0.5" role="tablist" aria-label="Filter messages">
            {[['all', `All (${messages.length})`], ['unread', `Unread (${unreadCount})`]].map(([k, label]) => (
              <button key={k} role="tab" aria-selected={filter === k} onClick={() => setFilter(k)} className={cn('rounded-md px-3.5 py-1.5 text-sm font-medium transition-colors', filter === k ? 'bg-accent text-on-accent' : 'text-ink-2 hover:text-ink')}>
                {label}
              </button>
            ))}
          </div>

          {shown.length === 0 ? (
            <p className="py-10 text-center text-ink-2">You're all caught up. No unread messages.</p>
          ) : (
            <ul className="space-y-3">
              {shown.map((m) => {
                const open = openId === m.id
                return (
                  <li key={m.id} className={cn('card overflow-hidden', !m.read && 'border-accent/50')}>
                    <button className="flex w-full items-center gap-3 p-4 text-left" onClick={() => toggleOpen(m)} aria-expanded={open}>
                      <span className={cn('size-2.5 shrink-0 rounded-full', m.read ? 'bg-transparent' : 'bg-accent')} aria-label={m.read ? 'Read' : 'Unread'} />
                      <span className="min-w-0 flex-1">
                        <span className={cn('block truncate text-ink', !m.read && 'font-semibold')}>{m.name} <span className="font-normal text-ink-3">· {m.subject || 'No subject'}</span></span>
                        {!open && <span className="block truncate text-sm text-ink-2">{m.message}</span>}
                      </span>
                      <span className="shrink-0 text-xs text-ink-3">{timeAgo(m.created_at)}</span>
                      <ChevronDown size={16} className={cn('shrink-0 text-ink-3 transition-transform', open && 'rotate-180')} />
                    </button>
                    {open && (
                      <div className="border-t border-line px-4 pb-4 pt-4">
                        <p className="text-sm text-ink-3">{m.email} · {formatDateTime(m.created_at)}</p>
                        <p className="mt-3 whitespace-pre-wrap text-[15px] leading-relaxed text-ink">{m.message}</p>
                        <div className="mt-5 flex flex-wrap gap-2">
                          <a href={replyHref(m)} className="btn btn-primary btn-sm"><Reply size={14} /> Reply by email</a>
                          <button className="btn btn-secondary btn-sm" onClick={() => setRead(m, !m.read)}>{m.read ? <><Mail size={14} /> Mark as unread</> : <><MailOpen size={14} /> Mark as read</>}</button>
                          <button className="btn btn-ghost btn-sm hover:!text-danger" onClick={() => remove(m)}><Trash2 size={14} /> Delete</button>
                        </div>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </>
      )}
    </>
  )
}
