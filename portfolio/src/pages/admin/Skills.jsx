import { useEffect, useState } from 'react'
import { Plus, Pencil, Trash2, Wrench } from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { usePortfolio } from '../../context/PortfolioContext'
import { useToast, useConfirm } from '../../context/FeedbackContext'
import { PageHeader, EmptyState, PageSpinner } from '../../components/ui/Bits'
import Modal from '../../components/ui/Modal'
import { TextField, SelectField } from '../../components/ui/Field'
import { SKILL_CATEGORIES } from '../../components/sections/Skills'

const OPTIONS = SKILL_CATEGORIES.map(([value, label]) => ({ value, label }))

export default function AdminSkills() {
  const { refresh } = usePortfolio()
  const toast = useToast()
  const confirm = useConfirm()
  const [skills, setSkills] = useState([])
  const [loading, setLoading] = useState(true)
  const [name, setName] = useState('')
  const [category, setCategory] = useState('frontend')
  const [adding, setAdding] = useState(false)
  const [editing, setEditing] = useState(null)
  const [editForm, setEditForm] = useState({ name: '', category: 'frontend' })

  const load = async () => {
    const { data, error } = await supabase.from('skills').select('*').order('category').order('sort_order')
    if (error) toast.error(`Could not load skills: ${error.message}`)
    setSkills(data || [])
    setLoading(false)
  }
  useEffect(() => {
    load()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  const changed = async () => {
    await load()
    refresh({ silent: true })
  }

  const add = async (e) => {
    e.preventDefault()
    const clean = name.trim()
    if (!clean) return
    if (skills.some((s) => s.name.toLowerCase() === clean.toLowerCase() && s.category === category))
      return toast.error(`“${clean}” is already in that category.`)
    setAdding(true)
    const inCat = skills.filter((s) => s.category === category)
    const { error } = await supabase.from('skills').insert([{ name: clean, category, sort_order: inCat.length }])
    setAdding(false)
    if (error) return toast.error(`Could not add skill: ${error.message}`)
    setName('')
    toast.success(`Added ${clean}.`)
    changed()
  }

  const saveEdit = async (e) => {
    e.preventDefault()
    if (!editForm.name.trim()) return
    const { error } = await supabase.from('skills').update({ name: editForm.name.trim(), category: editForm.category }).eq('id', editing.id)
    if (error) return toast.error(`Could not update skill: ${error.message}`)
    toast.success('Skill updated.')
    setEditing(null)
    changed()
  }

  const remove = async (s) => {
    if (!(await confirm({ title: 'Delete skill?', message: `Remove “${s.name}” from your skills?`, confirmLabel: 'Delete', danger: true }))) return
    const { error } = await supabase.from('skills').delete().eq('id', s.id)
    if (error) return toast.error(`Could not delete skill: ${error.message}`)
    toast.success(`Removed ${s.name}.`)
    changed()
  }

  return (
    <>
      <PageHeader title="Skills" description="Technologies grouped by category on your site." />

      <form onSubmit={add} className="card mb-8 flex flex-wrap items-end gap-3 p-4">
        <TextField className="min-w-[12rem] flex-1" label="Skill" value={name} onChange={setName} placeholder="e.g. TypeScript" maxLength={40} />
        <SelectField className="w-48" label="Category" value={category} onChange={setCategory} options={OPTIONS} />
        <button type="submit" className="btn btn-primary" disabled={adding || !name.trim()}><Plus size={16} /> Add skill</button>
      </form>

      {loading ? (
        <PageSpinner />
      ) : skills.length === 0 ? (
        <EmptyState icon={Wrench} title="No skills yet">Add your first skill above. Until then your site shows sample skills.</EmptyState>
      ) : (
        <div className="space-y-7">
          {OPTIONS.map(({ value, label }) => {
            const items = skills.filter((s) => (s.category || 'other') === value)
            if (!items.length) return null
            return (
              <section key={value} aria-label={label}>
                <h2 className="mb-3 font-display text-base font-semibold text-ink">{label} <span className="ml-1 text-sm font-normal text-ink-3">{items.length}</span></h2>
                <ul className="flex flex-wrap gap-2">
                  {items.map((s) => (
                    <li key={s.id} className="inline-flex items-center rounded-lg border border-line bg-surface pl-3 text-sm text-ink">
                      {s.name}
                      <button className="icon-btn !size-8 ml-1" aria-label={`Edit ${s.name}`} onClick={() => { setEditing(s); setEditForm({ name: s.name, category: s.category || 'other' }) }}><Pencil size={13} /></button>
                      <button className="icon-btn !size-8 hover:!text-danger" aria-label={`Delete ${s.name}`} onClick={() => remove(s)}><Trash2 size={13} /></button>
                    </li>
                  ))}
                </ul>
              </section>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title="Edit skill"
        size="sm"
        footer={<><button className="btn btn-secondary" onClick={() => setEditing(null)}>Cancel</button><button type="submit" form="skill-form" className="btn btn-primary">Save changes</button></>}
      >
        <form id="skill-form" onSubmit={saveEdit} className="space-y-4">
          <TextField label="Skill" value={editForm.name} onChange={(v) => setEditForm((f) => ({ ...f, name: v }))} data-autofocus />
          <SelectField label="Category" value={editForm.category} onChange={(v) => setEditForm((f) => ({ ...f, category: v }))} options={OPTIONS} />
        </form>
      </Modal>
    </>
  )
}
