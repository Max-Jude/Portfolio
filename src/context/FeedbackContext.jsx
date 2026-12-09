import { createContext, useContext, useState, useCallback, useMemo, useRef } from 'react'
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react'
import Modal from '../components/ui/Modal'

const FeedbackContext = createContext(null)

const ICONS = {
  success: <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-success" />,
  error: <AlertCircle size={18} className="mt-0.5 shrink-0 text-danger" />,
  info: <Info size={18} className="mt-0.5 shrink-0 text-accent-text" />,
}

export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([])
  const [dialog, setDialog] = useState(null)
  const counter = useRef(0)

  const dismiss = useCallback((id) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const push = useCallback(
    (type, message) => {
      const id = ++counter.current
      setToasts((t) => [...t.slice(-3), { id, type, message }])
      setTimeout(() => dismiss(id), type === 'error' ? 7000 : 3800)
    },
    [dismiss]
  )

  const api = useMemo(
    () => ({
      toast: {
        success: (m) => push('success', m),
        error: (m) => push('error', m),
        info: (m) => push('info', m),
      },
      /** await confirm({ title, message, confirmLabel, danger }) -> boolean */
      confirm: (opts) => new Promise((resolve) => setDialog({ ...opts, resolve })),
    }),
    [push]
  )

  const answer = (value) => {
    dialog?.resolve(value)
    setDialog(null)
  }

  return (
    <FeedbackContext.Provider value={api}>
      {children}

      <div
        className="pointer-events-none fixed inset-x-0 bottom-0 z-[100] flex flex-col items-center gap-2 p-4 sm:items-end"
        aria-live="polite"
        role="status"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto flex w-full max-w-sm items-start gap-3 rounded-xl border border-line bg-surface p-3.5 pr-2 text-sm text-ink shadow-lg"
          >
            {ICONS[t.type]}
            <p className="flex-1 leading-snug">{t.message}</p>
            <button className="icon-btn !size-7" onClick={() => dismiss(t.id)} aria-label="Dismiss notification">
              <X size={14} />
            </button>
          </div>
        ))}
      </div>

      <Modal
        open={Boolean(dialog)}
        onClose={() => answer(false)}
        title={dialog?.title || 'Are you sure?'}
        size="sm"
        footer={
          <>
            <button className="btn btn-secondary" onClick={() => answer(false)}>
              Cancel
            </button>
            <button
              className={`btn ${dialog?.danger ? 'btn-danger' : 'btn-primary'}`}
              onClick={() => answer(true)}
              autoFocus
            >
              {dialog?.confirmLabel || 'Confirm'}
            </button>
          </>
        }
      >
        <p className="text-sm leading-relaxed text-ink-2">{dialog?.message}</p>
      </Modal>
    </FeedbackContext.Provider>
  )
}

export function useFeedback() {
  const ctx = useContext(FeedbackContext)
  if (!ctx) throw new Error('useFeedback must be used within FeedbackProvider')
  return ctx
}
export const useToast = () => useFeedback().toast
export const useConfirm = () => useFeedback().confirm
