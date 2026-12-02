import { useEffect, useState } from 'react'
import { Bot, Check, Coins, ShieldCheck, RefreshCw, XCircle, Eye } from 'lucide-react'
import { useStore } from '../lib/store'
import { fmt } from '../lib/format'
import { navigate } from '../lib/router'
import { haptic } from '../lib/telegram'
import { AUTO_PLANS, MODES, PACKS, PLANS, SOM_PER_CREDIT } from '../lib/pricing'
import { Checkout, type CheckoutItem } from '../components/Checkout'

const PROMISES = [
  { icon: Eye, t: 'Narx oldindan', d: "Har bir video uchun aniq narx render boshlanishidan oldin ko'rsatiladi." },
  { icon: RefreshCw, t: 'Bepul qayta yaratish', d: 'Har sahnada birinchi qayta yaratish bepul. Xato chiqsa, kredit qaytariladi.' },
  { icon: XCircle, t: 'Bir tugmada bekor qilish', d: "Obunani Profil sahifasidan istalgan vaqtda bekor qilasiz — yashirin to'lovlar yo'q." },
  { icon: ShieldCheck, t: 'Kreditlar yonib ketmaydi', d: "Ishlatilmagan kreditlar keyingi oyga o'tadi va 12 oy amal qiladi." },
]

export function Pricing() {
  const { state } = useStore()
  const [yearly, setYearly] = useState(false)
  const [item, setItem] = useState<CheckoutItem | null>(null)

  useEffect(() => {
    if (window.location.hash === '#avtopilot') document.getElementById('avtopilot')?.scrollIntoView({ block: 'start' })
  }, [])

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-14">
      <div className="text-center">
        <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">Halol va tushunarli narxlar</h1>
        <p className="mt-2 text-muted">1 kredit = {fmt(SOM_PER_CREDIT)} so'm. Qancha ishlatsangiz, shuncha to'laysiz.</p>
        <div className="mt-6 inline-flex bg-surface border border-line rounded-full p-1 text-sm font-medium" role="radiogroup" aria-label="To'lov davri">
          <button
            type="button"
            role="radio"
            aria-checked={!yearly}
            onClick={() => {
              haptic('select')
              setYearly(false)
            }}
            className={`px-4 py-1.5 rounded-full ${!yearly ? 'bg-ink text-bg' : 'text-muted'}`}
          >
            Oylik
          </button>
          <button
            type="button"
            role="radio"
            aria-checked={yearly}
            onClick={() => {
              haptic('select')
              setYearly(true)
            }}
            className={`px-4 py-1.5 rounded-full flex items-center gap-1.5 ${yearly ? 'bg-ink text-bg' : 'text-muted'}`}
          >
            Yillik <span className="text-xs bg-emerald-100 text-emerald-700 px-1.5 rounded-full">-20%</span>
          </button>
        </div>
      </div>

      <div className="mt-10 grid md:grid-cols-3 gap-4 items-start">
        {PLANS.map((p) => {
          const price = yearly ? Math.round((p.price * 0.8) / 1000) * 1000 : p.price
          const current = state.plan === p.id
          return (
            <div
              key={p.id}
              className={`rounded-2xl bg-surface p-6 sm:p-7 ${p.popular ? 'border-2 border-brand-600 shadow-lg shadow-brand-600/10 md:-mt-3' : 'border border-line'}`}
              data-testid={`plan-${p.id}`}
            >
              <div className="flex items-center gap-2 h-6">
                {p.popular && <span className="text-xs font-semibold bg-brand-600 text-white px-2.5 py-1 rounded-full">Eng ommabop</span>}
                {current && <span className="text-xs font-semibold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">Joriy tarif</span>}
              </div>
              <p className="mt-3 font-semibold text-lg">{p.name}</p>
              <p className="text-sm text-muted">{p.desc}</p>
              <p className="mt-5">
                <span className="text-4xl font-extrabold">{price === 0 ? 'Bepul' : fmt(price)}</span>
                {price > 0 && <span className="text-muted text-sm"> so'm/oy</span>}
              </p>
              {yearly && price > 0 && <p className="text-xs text-muted mt-1">Yiliga {fmt(price * 12)} so'm</p>}
              <button
                type="button"
                disabled={current}
                onClick={() => {
                  haptic('tap')
                  if (p.id === 'free') {
                    navigate(`/create?new=${Date.now()}`)
                    return
                  }
                  setItem({ kind: 'plan', plan: p.id, name: `${p.name} tarifi`, price, credits: yearly ? p.credits * 12 : p.credits, yearly })
                }}
                className={`mt-6 w-full py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-60 disabled:cursor-default ${
                  p.popular ? 'bg-brand-600 hover:opacity-90 text-white' : 'border border-line hover:bg-sunken'
                }`}
              >
                {current ? 'Faol' : p.id === 'free' ? 'Bepul boshlash' : 'Tanlash'}
              </button>
              <ul className="mt-6 space-y-2.5 text-sm">
                {p.perks.map((x) => (
                  <li key={x} className="flex items-start gap-2">
                    <Check size={16} className="text-emerald-600 mt-0.5 shrink-0" aria-hidden />
                    {x}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>

      <section id="avtopilot" className="mt-16 scroll-mt-24" data-testid="auto-plans">
        <div className="text-center">
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full">
            <Bot size={14} aria-hidden /> Kanal egalari uchun
          </p>
          <h2 className="mt-2 text-2xl font-bold">Avtopilot: oyiga 30–60 ta tayyor video</h2>
          <p className="mt-1 text-sm text-muted max-w-2xl mx-auto">
            Mavzuni tanlaysiz — ssenariy, ovoz, kadrlar va YouTube, Instagram, TikTok, Facebook uchun matnlar avtomatik tayyorlanadi. Tejamkor rejimda (rasm + harakat + ovoz) ishlaydi.
          </p>
        </div>
        <div className="mt-6 grid md:grid-cols-2 gap-4 max-w-4xl mx-auto">
          {AUTO_PLANS.map((p) => {
            const price = yearly ? Math.round((p.price * 0.8) / 1000) * 1000 : p.price
            const current = state.plan === p.id
            return (
              <div key={p.id} className={`rounded-2xl bg-surface p-6 ${p.popular ? 'border-2 border-brand-600' : 'border border-line'}`} data-testid={`plan-${p.id}`}>
                <div className="flex items-center gap-2 h-6">
                  {current && <span className="text-xs font-semibold bg-emerald-100 text-emerald-700 px-2.5 py-1 rounded-full">Joriy tarif</span>}
                </div>
                <p className="mt-2 font-semibold text-lg">{p.name}</p>
                <p className="text-sm text-muted">{p.desc}</p>
                <p className="mt-4">
                  <span className="text-3xl font-extrabold">{fmt(price)}</span>
                  <span className="text-muted text-sm"> so'm/oy</span>
                </p>
                <button
                  type="button"
                  disabled={current}
                  onClick={() => {
                    haptic('tap')
                    setItem({ kind: 'plan', plan: p.id, name: `${p.name} tarifi`, price, credits: yearly ? p.credits * 12 : p.credits, yearly })
                  }}
                  className={`mt-5 w-full py-2.5 rounded-xl font-semibold text-sm transition disabled:opacity-60 ${p.popular ? 'bg-brand-600 hover:opacity-90 text-white' : 'border border-line hover:bg-sunken'}`}
                >
                  {current ? 'Faol' : 'Tanlash'}
                </button>
                <ul className="mt-5 space-y-2.5 text-sm">
                  {p.perks.map((x) => (
                    <li key={x} className="flex items-start gap-2">
                      <Check size={16} className="text-emerald-600 mt-0.5 shrink-0" aria-hidden />
                      {x}
                    </li>
                  ))}
                </ul>
              </div>
            )
          })}
        </div>
        <p className="mt-4 text-center text-xs text-muted max-w-2xl mx-auto">
          To'liq animatsiyali (har kadr harakatli) uzun videolar ancha qimmat — 1 daqiqasi ≈ {fmt(MODES[2].perMin * SOM_PER_CREDIT)} so'm. Shuning uchun Avtopilot tejamkor rejimda ishlaydi. Daromad kafolatlanmaydi — u kanal sifati va platforma qoidalariga bog'liq.
        </p>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-bold text-center">1 daqiqa video qancha turadi?</h2>
        <p className="text-center text-sm text-muted mt-1">Rejimni har bir video uchun o'zingiz tanlaysiz</p>
        <div className="mt-6 grid sm:grid-cols-3 gap-3 max-w-4xl mx-auto" data-testid="mode-prices">
          {MODES.map((m) => (
            <div key={m.id} className="rounded-2xl bg-surface border border-line p-5">
              <p className="font-semibold">{m.name}</p>
              <p className="text-sm text-muted mt-1 min-h-[40px]">{m.desc}</p>
              <p className="mt-3 text-2xl font-extrabold tabular-nums">
                {m.perMin} <span className="text-base font-semibold text-muted">kredit</span>
              </p>
              <p className="text-sm text-muted">≈ {fmt(m.perMin * SOM_PER_CREDIT)} so'm / daqiqa</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14">
        <h2 className="text-xl font-bold text-center">Bir martalik kredit paketlari</h2>
        <p className="text-center text-sm text-muted mt-1">Obunasiz, kerak bo'lganda sotib oling. Kreditlar 12 oy amal qiladi.</p>
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 gap-4 max-w-3xl mx-auto">
          {PACKS.map((k) => (
            <div key={k.credits} className="relative rounded-2xl bg-surface border border-line p-5 text-center" data-testid="credit-pack">
              {k.tag && <span className="absolute -top-2.5 left-1/2 -translate-x-1/2 text-xs font-semibold bg-amber-400 text-amber-950 px-2.5 py-0.5 rounded-full">{k.tag}</span>}
              <p className="flex items-center justify-center gap-1.5 text-2xl font-extrabold">
                <Coins size={20} className="text-amber-500" aria-hidden /> {k.credits}
              </p>
              <p className="text-sm text-muted">kredit</p>
              <p className="mt-3 font-semibold">{fmt(k.price)} so'm</p>
              <button
                type="button"
                onClick={() => {
                  haptic('tap')
                  setItem({ kind: 'pack', name: `${k.credits} kredit`, price: k.price, credits: k.credits })
                }}
                className="mt-4 w-full py-2 rounded-xl border border-line text-sm font-medium hover:bg-sunken"
              >
                Sotib olish
              </button>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-14 grid sm:grid-cols-2 lg:grid-cols-4 gap-3" aria-label="Kafolatlar">
        {PROMISES.map((x) => (
          <div key={x.t} className="rounded-2xl bg-emerald-500/5 border border-emerald-500/20 p-5">
            <x.icon size={20} className="text-emerald-600" aria-hidden />
            <p className="mt-3 font-semibold text-sm">{x.t}</p>
            <p className="mt-1 text-sm text-muted">{x.d}</p>
          </div>
        ))}
      </section>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-2 text-sm">
        <span className="text-muted mr-1">To'lov:</span>
        {['Click', 'Payme', 'Uzum', 'Humo', 'Visa'].map((x) => (
          <span key={x} className="px-3 py-1.5 rounded-lg bg-surface border border-line font-semibold">
            {x}
          </span>
        ))}
      </div>

      <Checkout item={item} onClose={() => setItem(null)} />
    </div>
  )
}
