import { useState } from 'react'
import { Globe2, Plus, Sparkles, Trash2, PenLine, Film, Users } from 'lucide-react'
import { useStore } from '../lib/store'
import { navigate } from '../lib/router'
import { haptic } from '../lib/telegram'
import { maxWorlds, planInfo } from '../lib/pricing'
import { generateCharacters, uid } from '../lib/scriptGen'
import { AUDIENCES, STYLES, gradient, type Audience, type VideoStyle, type World } from '../lib/types'
import { Button, Chip, ConfirmDialog, Modal } from '../components/ui'
import { SceneArt } from '../components/SceneArt'

export function Worlds() {
  const { state, upsertWorld, removeWorld, toast } = useStore()
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState('')
  const [hero, setHero] = useState('')
  const [style, setStyle] = useState<VideoStyle>('3D multfilm')
  const [audience, setAudience] = useState<Audience>('Bolalar')
  const [renaming, setRenaming] = useState<World | null>(null)
  const [newName, setNewName] = useState('')
  const [deleting, setDeleting] = useState<World | null>(null)
  const limit = maxWorlds(state.plan)

  function startCreate() {
    haptic('tap')
    if (state.worlds.length >= limit) {
      toast(`«${planInfo(state.plan).name}» tarifida ${limit} ta olam. Ko'proq uchun tarifni oshiring.`, 'error')
      return
    }
    setName('')
    setHero('')
    setCreating(true)
  }

  function create() {
    const n = name.trim()
    if (!n) return
    const idea = hero.trim() ? `${hero.trim()} ismli qahramon haqida ${n}` : n
    const w: World = {
      id: uid(),
      name: n.slice(0, 60),
      style,
      audience,
      narrator: audience === 'Bolalar' ? 'Bobo (ertakchi)' : 'Erkak diktor',
      music: 'Sarguzasht',
      characters: generateCharacters(idea, audience).map((c, i) => (i === 0 && hero.trim() ? { ...c, name: hero.trim().slice(0, 40) } : c)),
      createdAt: Date.now(),
    }
    upsertWorld(w)
    setCreating(false)
    toast(`«${w.name}» olami yaratildi`, 'success')
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Olamlar</h1>
          <p className="text-muted mt-1 max-w-xl">
            Olam — personajlar, uslub va ovozlar bir marta saqlanadigan seriya. Har yangi epizodda qahramonlar bir xil ko'rinadi.
          </p>
        </div>
        <Button onClick={startCreate}>
          <Plus size={17} aria-hidden /> Yangi olam
        </Button>
      </div>
      <p className="mt-3 text-xs text-muted">
        {state.worlds.length} / {limit === Infinity ? '∞' : limit} olam · «{planInfo(state.plan).name}» tarifi
      </p>

      {state.worlds.length === 0 ? (
        <div className="mt-8 rounded-3xl border-2 border-dashed border-line p-8 sm:p-14 text-center">
          <span className="mx-auto w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center">
            <Globe2 aria-hidden />
          </span>
          <h2 className="mt-4 text-xl font-bold">Birinchi olamingizni yarating</h2>
          <p className="text-muted mt-1 text-sm max-w-md mx-auto">
            Masalan: «Mushukcha Momiqning sarguzashtlari» — keyin har hafta yangi epizodni bir tugma bilan chiqarasiz.
          </p>
          <Button className="mt-5" onClick={startCreate}>
            <Sparkles size={17} aria-hidden /> Olam yaratish
          </Button>
        </div>
      ) : (
        <div className="mt-6 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {state.worlds.map((w, i) => {
            const episodes = state.projects.filter((p) => p.worldId === w.id)
            return (
              <div key={w.id} className="rounded-2xl bg-surface border border-line overflow-hidden" data-testid="world-card">
                <div className="relative">
                  <SceneArt seed={i * 3 + 4} initials={w.characters.map((c) => c.name.charAt(0))} className="aspect-[16/9]" />
                </div>
                <div className="p-4">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="font-semibold truncate">{w.name}</p>
                      <p className="text-xs text-muted mt-0.5">
                        {w.style} · {w.audience} · {episodes.length} ta epizod
                      </p>
                    </div>
                    <div className="flex shrink-0 -mr-1">
                      <button
                        type="button"
                        className="w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-ink hover:bg-sunken"
                        aria-label={`${w.name} nomini o'zgartirish`}
                        onClick={() => {
                          setRenaming(w)
                          setNewName(w.name)
                        }}
                      >
                        <PenLine size={15} />
                      </button>
                      <button type="button" className="w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-rose-600 hover:bg-sunken" aria-label={`${w.name}ni o'chirish`} onClick={() => setDeleting(w)}>
                        <Trash2 size={15} />
                      </button>
                    </div>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {w.characters.map((c) => (
                      <span key={c.id} className="inline-flex items-center gap-1.5 text-xs bg-sunken rounded-full pl-1 pr-2.5 py-1">
                        <span className={`w-5 h-5 rounded-full bg-gradient-to-br ${gradient(c.look)} grid place-items-center text-[10px] font-bold text-stone-700`}>{c.name.charAt(0)}</span>
                        {c.name}
                      </span>
                    ))}
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-2">
                    <Button size="sm" onClick={() => navigate(`/create?world=${encodeURIComponent(w.id)}`)}>
                      <Film size={14} aria-hidden /> Yangi epizod
                    </Button>
                    <Button size="sm" variant="secondary" onClick={() => navigate('/videos')} disabled={!episodes.length}>
                      <Users size={14} aria-hidden /> Epizodlar
                    </Button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      <Modal open={creating} onClose={() => setCreating(false)} title="Yangi olam">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            create()
          }}
          className="space-y-4"
        >
          <div>
            <label htmlFor="world-new-name" className="text-sm font-semibold">
              Olam (seriya) nomi
            </label>
            <input
              id="world-new-name"
              autoFocus
              value={name}
              maxLength={60}
              onChange={(e) => setName(e.target.value)}
              placeholder="Momiqning sarguzashtlari"
              className="mt-1.5 w-full rounded-xl border border-line bg-bg px-4 py-3 outline-none focus:border-brand-600"
            />
          </div>
          <div>
            <label htmlFor="world-hero" className="text-sm font-semibold">
              Bosh qahramon ismi <span className="font-normal text-muted">(ixtiyoriy)</span>
            </label>
            <input id="world-hero" value={hero} maxLength={40} onChange={(e) => setHero(e.target.value)} placeholder="Momiq" className="mt-1.5 w-full rounded-xl border border-line bg-bg px-4 py-3 outline-none focus:border-brand-600" />
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Uslub</p>
            <div className="flex flex-wrap gap-2">
              {STYLES.map((s) => (
                <Chip key={s} active={style === s} onClick={() => setStyle(s)}>
                  {s}
                </Chip>
              ))}
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold mb-2">Tomoshabin</p>
            <div className="flex gap-2">
              {AUDIENCES.map((a) => (
                <Chip key={a} active={audience === a} onClick={() => setAudience(a)}>
                  {a}
                </Chip>
              ))}
            </div>
          </div>
          <div className="grid grid-cols-2 gap-2 pt-1">
            <Button variant="secondary" onClick={() => setCreating(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={!name.trim()}>
              <Sparkles size={15} aria-hidden /> Yaratish
            </Button>
          </div>
        </form>
      </Modal>

      <Modal open={!!renaming} onClose={() => setRenaming(null)} title="Olam nomini o'zgartirish">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            if (!renaming || !newName.trim()) return
            upsertWorld({ ...renaming, name: newName.trim().slice(0, 60) })
            setRenaming(null)
            toast('Nomi yangilandi', 'success')
          }}
        >
          <input autoFocus aria-label="Yangi nom" value={newName} maxLength={60} onChange={(e) => setNewName(e.target.value)} className="w-full rounded-xl border border-line bg-bg px-4 py-3 outline-none focus:border-brand-600" />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setRenaming(null)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={!newName.trim()}>
              Saqlash
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Olamni o'chirish"
        text={`«${deleting?.name ?? ''}» olami o'chiriladi. Tayyor epizodlar «Mening videolarim»da qoladi.`}
        confirmText="O'chirish"
        danger
        onConfirm={() => {
          if (deleting) {
            removeWorld(deleting.id)
            toast("Olam o'chirildi", 'success')
          }
        }}
        onClose={() => setDeleting(null)}
      />
    </div>
  )
}
