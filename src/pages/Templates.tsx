import { useMemo, useState } from 'react'
import { Flame, Search, Sparkles, Clock, Users, Mic, Music2 } from 'lucide-react'
import { TEMPLATES, TEMPLATE_CATS, templateById, type TemplateCat } from '../lib/templates'
import { navigate } from '../lib/router'
import { haptic } from '../lib/telegram'
import { exampleScenes } from '../lib/examples'
import { Button, Modal } from '../components/ui'
import { SceneArt } from '../components/SceneArt'
import { VideoPreview } from '../components/VideoPreview'

export function Templates() {
  const [cat, setCat] = useState<TemplateCat | 'Hammasi'>('Hammasi')
  const [q, setQ] = useState('')
  const [open, setOpen] = useState<string | null>(null)
  const list = useMemo(
    () =>
      TEMPLATES.filter(
        (t) => (cat === 'Hammasi' || t.cat === cat) && `${t.title} ${t.desc} ${t.cat}`.toLowerCase().includes(q.trim().toLowerCase()),
      ).sort((a, b) => Number(!!b.trend) - Number(!!a.trend) || b.uses - a.uses),
    [cat, q],
  )
  const t = templateById(open)
  const scenes = useMemo(() => (t ? exampleScenes({ idea: t.idea, type: t.type, minutes: Math.min(t.duration, 3), title: t.title, sub: '', dur: '' }) : []), [t])

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">Shablonlar</h1>
      <p className="text-muted mt-1">Tayyor g'oyani tanlang — uslub, format, diktor va musiqa o'zi sozlanadi</p>

      <div className="mt-5 flex flex-col sm:flex-row gap-3 sm:items-center">
        <label className="flex items-center gap-2 bg-surface border border-line rounded-xl px-3 py-2.5 sm:w-72">
          <Search size={16} className="text-faint" aria-hidden />
          <input value={q} maxLength={60} onChange={(e) => setQ(e.target.value)} placeholder="Masalan: ertak, reklama, Navro'z" className="outline-none text-sm flex-1 bg-transparent min-w-0" aria-label="Shablon qidirish" />
        </label>
        <div className="flex gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0" role="tablist" aria-label="Turkumlar">
          {TEMPLATE_CATS.map((c) => (
            <button
              type="button"
              role="tab"
              aria-selected={cat === c}
              key={c}
              onClick={() => {
                haptic('select')
                setCat(c)
              }}
              className={`shrink-0 px-3.5 py-1.5 rounded-full text-sm font-medium border ${cat === c ? 'bg-brand-600 text-white border-transparent' : 'bg-surface border-line text-muted'}`}
            >
              {c}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4">
        {list.map((x) => (
          <button
            type="button"
            key={x.id}
            onClick={() => {
              haptic('tap')
              setOpen(x.id)
            }}
            className="text-left rounded-2xl bg-surface border border-line overflow-hidden hover:shadow-md transition group"
            data-testid="template-card"
          >
            <div className="relative">
              <SceneArt seed={x.g * 5 + 2} className="aspect-[4/3]" />
              {x.trend && (
                <span className="absolute top-2 left-2 inline-flex items-center gap-1 text-[11px] font-bold bg-brand-600 text-white rounded-md px-1.5 py-0.5">
                  <Flame size={11} aria-hidden /> Trend
                </span>
              )}
              <span className="absolute bottom-2 right-2 text-[11px] font-semibold bg-black/55 text-white rounded-md px-1.5 py-0.5">
                {x.format} · {x.duration} daq
              </span>
            </div>
            <div className="p-3">
              <p className="font-semibold text-sm leading-tight">{x.title}</p>
              <p className="text-xs text-muted mt-1 line-clamp-2">{x.desc}</p>
              <p className="text-[11px] text-faint mt-1.5">
                {x.cat} · {x.uses.toLocaleString('ru-RU').replace(/ /g, ' ')} marta
              </p>
            </div>
          </button>
        ))}
        {list.length === 0 && <p className="col-span-full text-center text-muted py-10">Hech narsa topilmadi — boshqa so'z bilan qidiring.</p>}
      </div>

      <Modal open={!!t} onClose={() => setOpen(null)} title={t?.title} wide>
        {t && (
          <>
            <VideoPreview scenes={scenes} title={t.title} format={t.format} seed={t.g} autoPlay />
            <p className="mt-3 text-sm text-muted">{t.desc}</p>
            <ul className="mt-3 grid grid-cols-2 gap-2 text-sm">
              <li className="flex items-center gap-2"><Clock size={15} className="text-brand-600" aria-hidden /> {t.duration} daqiqa · {t.format}</li>
              <li className="flex items-center gap-2"><Users size={15} className="text-brand-600" aria-hidden /> {t.audience} · {t.style}</li>
              <li className="flex items-center gap-2"><Mic size={15} className="text-brand-600" aria-hidden /> {t.narrator}</li>
              <li className="flex items-center gap-2"><Music2 size={15} className="text-brand-600" aria-hidden /> Musiqa: {t.music}</li>
            </ul>
            <Button
              className="w-full mt-5"
              size="lg"
              onClick={() => {
                const id = t.id
                setOpen(null)
                navigate(`/create?template=${encodeURIComponent(id)}`)
              }}
            >
              <Sparkles size={17} aria-hidden /> Shu shablon bilan yaratish
            </Button>
          </>
        )}
      </Modal>
    </div>
  )
}
