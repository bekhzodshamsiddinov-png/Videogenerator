import { useMemo, useState } from 'react'
import {
  Sparkles, Play, PenLine, Users, Layers, Download, GraduationCap, Heart, Briefcase, Video, ChevronDown, Send, ShieldCheck, Globe2, Eye,
  RefreshCw, Wand2, Captions, Smartphone, Check, X, ArrowRight, Bot, CalendarDays, TrendingUp,
} from 'lucide-react'
import { EXAMPLES, exampleScenes, type Example } from '../lib/examples'
import { TEMPLATES } from '../lib/templates'
import { navigate } from '../lib/router'
import { haptic, openExternal, BOT_URL, BOT_USERNAME } from '../lib/telegram'
import { START_CREDITS } from '../lib/pricing'
import { Button, Modal, SectionTitle } from '../components/ui'
import { VideoPreview } from '../components/VideoPreview'
import { SceneArt } from '../components/SceneArt'

const steps = [
  { icon: PenLine, t: "G'oya yoki shablon", d: "Bir gap yozing, o'z ssenariyingizni qo'ying yoki tayyor shablonni tanlang." },
  { icon: Users, t: 'Ssenariy va personajlar', d: 'AI sahnalarni yozadi, qahramonlarni chizadi va ovoz beradi.' },
  { icon: Layers, t: 'Storyboard — narx bilan', d: "Kadrlarni ko'rasiz, rejimni tanlaysiz, aniq narxni bilasiz." },
  { icon: Download, t: 'Tayyor video', d: "O'zbekcha ovoz, musiqa va subtitr bilan — Telegram'ga bir tugmada." },
]

const features = [
  { icon: Globe2, t: 'Olamlar (seriyalar)', d: "Personajlar va uslub bir marta saqlanadi — har epizodda qahramon bir xil ko'rinadi." },
  { icon: Eye, t: 'Narx oldindan', d: "Render boshlanishidan oldin aniq narx so'mda. Kutilmagan yechimlar yo'q." },
  { icon: RefreshCw, t: 'Bepul qayta yaratish', d: 'Har sahnada birinchi qayta yaratish bepul. Xato chiqsa — kredit qaytadi.' },
  { icon: Wand2, t: 'AI bilan tuzatish', d: "«Bu yerda Ali kulsin» deb yozing — sahna qayta yoziladi." },
  { icon: Captions, t: "O'zbekcha ovoz va subtitr", d: "Diktor, personaj ovozlari va subtitrlar o'zbek, rus, ingliz tillarida." },
  { icon: Smartphone, t: "Telegram va telefon", d: "Telegram ichida, iPhone va Android'da ilova sifatida ishlaydi." },
]

const uses = [
  { icon: GraduationCap, t: "O'qituvchilar", d: 'Darslarni qiziqarli multfilmga aylantiring', idea: "Boshlang'ich sinf o'quvchilari uchun kasrlar haqida qiziqarli dars" },
  { icon: Heart, t: 'Ota-onalar', d: 'Farzandingiz ismi bilan ertaklar', idea: 'Zarina ismli qiz va uning kuchukchasi haqida ertak' },
  { icon: Briefcase, t: 'Biznes', d: 'Arzon va tez reklama roliklari', idea: 'Oilaviy kafemiz haqida reklama' },
  { icon: Video, t: 'Blogerlar', d: 'YouTube va Telegram uchun seriyalar', idea: 'Samarqand afsonalari haqida qiziqarli hikoya' },
]

const compare: [string, boolean, boolean][] = [
  ['Aniq narx render oldidan', true, false],
  ['Xato sahna uchun pul olinmaydi', true, false],
  ['Bir tugmada obunani bekor qilish', true, false],
  ["Tabiiy o'zbekcha ovoz va o'zbek ertaklari", true, false],
  ['Telegram ichida ishlash, Click/Payme', true, false],
  ['Seriya uchun saqlanadigan personajlar', true, true],
]

const faqs = [
  { q: 'Video tayyorlash qancha vaqt oladi?', a: "Qisqa videolar 5–15 daqiqada, 10 daqiqalik multfilm taxminan 1 soatda tayyor bo'ladi. Tayyor bo'lganda Telegram orqali xabar beramiz." },
  { q: 'Narx qanday hisoblanadi?', a: "1 kredit = 1 000 so'm. Storyboard bosqichida har sahna narxini ko'rasiz va rejimni tanlaysiz: «Tejamkor» ≈ 18 000 so'm/daqiqa, «To'liq animatsiya» ≈ 84 000 so'm/daqiqa." },
  { q: 'Natija yoqmasa nima bo\'ladi?', a: "Har sahnada birinchi qayta yaratish bepul. Texnik xato bo'lsa, kredit to'liq qaytariladi." },
  { q: "Videoni sotsam yoki reklamada ishlatsam bo'ladimi?", a: '«Studiya» tarifida tijorat maqsadida ishlatish huquqi beriladi.' },
  { q: "Qanday to'layman va qanday bekor qilaman?", a: "Click, Payme, Uzum yoki Humo/Visa orqali. Obunani Profil sahifasida bir tugma bilan bekor qilasiz." },
  { q: 'Avtopilot nima va qancha turadi?', a: "Mavzuni tanlaysiz — platforma oyiga 30 tagacha videoni (har biri 5 daqiqadan 30 daqiqagacha, Max tarifida 2 soatgacha) o'zi yozadi va tayyorlaydi. «Avtopilot» tarifi oyiga 1 290 000 so'm (≈ 100 $), «Avtopilot Max» — 2 990 000 so'm." },
  { q: 'Bu videolar bilan pul ishlasa bo\'ladimi?', a: "Ha, lekin kafolat yo'q. YouTube hamkorlik dasturi uchun obunachi va ko'rish soati talablari bor, bir xil shablon AI videolar monetizatsiyadan chiqariladi, AI kontentni belgilash shart. Avtopilot sahifasida har bir platforma qoidalari bo'yicha yo'riqnoma bor." },
  { q: 'Telefonda ishlaydimi?', a: "Ha. Sahna AI Telegram ichida, iPhone va Android'da ishlaydi — Profil sahifasidan bosh ekranga o'rnatib olishingiz mumkin." },
]

export function startWithIdea(idea: string) {
  const q = idea.trim() ? `?idea=${encodeURIComponent(idea.trim().slice(0, 500))}` : `?new=${Date.now()}`
  navigate(`/create${q}`)
}

export function Landing() {
  const [idea, setIdea] = useState('')
  const [faq, setFaq] = useState<number | null>(0)
  const [preview, setPreview] = useState<{ ex: Example; seed: number } | null>(null)
  const [info, setInfo] = useState<'privacy' | 'contact' | null>(null)
  const previewScenes = useMemo(() => (preview ? exampleScenes(preview.ex) : []), [preview])
  const heroScenes = useMemo(() => exampleScenes(EXAMPLES[0]), [])

  return (
    <div>
      {/* Hero */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-16 pb-12 grid lg:grid-cols-[1.05fr_1fr] gap-10 items-center overflow-x-clip">
        <div className="text-center lg:text-left">
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 border border-brand-100 px-3 py-1 rounded-full">
            <Sparkles size={13} aria-hidden /> O'zbek tilidagi AI multfilm studiyasi
          </span>
          <h1 className="mt-5 text-[2.1rem] leading-[1.08] sm:text-5xl lg:text-[3.4rem] font-extrabold tracking-tight">
            G'oyangizni <span className="text-brand-600">multfilmga</span> aylantiring
          </h1>
          <p className="mt-4 text-base sm:text-lg text-muted max-w-xl mx-auto lg:mx-0">
            Ssenariy, personajlar, ovoz va montaj — hammasini sun'iy intellekt bajaradi. Narxni oldindan bilasiz.
          </p>
          <form
            onSubmit={(e) => {
              e.preventDefault()
              haptic('tap')
              startWithIdea(idea)
            }}
            className="mt-7 max-w-xl mx-auto lg:mx-0 bg-surface border border-line shadow-sm rounded-2xl p-2 flex flex-col sm:flex-row gap-2"
          >
            <label htmlFor="hero-idea" className="sr-only">
              Qanday video yaratmoqchisiz?
            </label>
            <input
              id="hero-idea"
              value={idea}
              maxLength={500}
              onChange={(e) => setIdea(e.target.value)}
              placeholder="Masalan: halol mehnat haqida ertak"
              className="flex-1 min-w-0 px-4 py-3 rounded-xl outline-none text-[15px] bg-transparent placeholder:text-faint"
            />
            <button type="submit" className="bg-brand-600 hover:opacity-90 text-white font-semibold px-6 py-3 rounded-xl flex items-center justify-center gap-2 transition">
              <Sparkles size={17} aria-hidden /> Bepul boshlash
            </button>
          </form>
          <div className="mt-3 flex flex-wrap items-center justify-center lg:justify-start gap-x-4 gap-y-1 text-sm text-muted">
            <span className="flex items-center gap-1.5">
              <ShieldCheck size={15} className="text-emerald-600" aria-hidden /> {START_CREDITS} ta bepul kredit
            </span>
            <span className="flex items-center gap-1.5">
              <Check size={15} className="text-emerald-600" aria-hidden /> Karta kerak emas
            </span>
            <button type="button" onClick={() => navigate('/templates')} className="flex items-center gap-1 text-brand-600 font-semibold">
              Shablonlarni ko'rish <ArrowRight size={14} aria-hidden />
            </button>
          </div>
        </div>
        <div className="relative">
          <div className="absolute -inset-6 bg-brand-600/10 blur-3xl rounded-full" aria-hidden />
          <div className="relative" data-testid="hero-player">
            <VideoPreview scenes={heroScenes} title="Ali va halol mehnat · namuna" initials={['A', 'M', 'B']} />
          </div>
        </div>
      </section>

      {/* Avtopilot */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 pb-12" data-testid="landing-autopilot">
        <div className="rounded-3xl bg-ink text-bg p-6 sm:p-10 grid lg:grid-cols-[1.2fr_1fr] gap-8 items-center">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-white/10 px-3 py-1 rounded-full">
              <Bot size={13} aria-hidden /> Yangi: Avtopilot
            </span>
            <h2 className="mt-4 text-2xl sm:text-3xl font-extrabold tracking-tight">Kanal yuriting — videolarni platforma tayyorlaydi</h2>
            <p className="mt-3 opacity-80 max-w-xl">
              Video yaratishni bilish shart emas. Mavzuni tanlang: oyiga 30 tagacha video — 5 daqiqadan 2 soatgacha — ssenariy, ovoz, kadrlar, YouTube, Instagram, TikTok va Facebook uchun sarlavha va heshteglar bilan avtomatik tayyorlanadi.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <Button size="lg" onClick={() => navigate('/autopilot')} data-testid="landing-autopilot-cta">
                <Bot size={18} aria-hidden /> Avtopilotni sozlash
              </Button>
              <button type="button" onClick={() => navigate('/pricing#avtopilot')} className="px-5 py-3 rounded-xl border border-white/20 font-semibold hover:bg-white/10">
                Narxlar
              </button>
            </div>
          </div>
          <ol className="space-y-3">
            {[
              { icon: Wand2, t: 'Mavzu va platformalarni tanlaysiz', d: 'Ertak, tarix, fan, motivatsiya, uyqu hikoyalari va boshqalar' },
              { icon: CalendarDays, t: 'Oylik kontent reja tuziladi', d: 'Sarlavhalarni tahrirlaysiz yoki tasdiqlaysiz' },
              { icon: Video, t: 'Videolar navbat bilan tayyorlanadi', d: 'Boblar, subtitr, 3 ta Shorts/Reels klip' },
              { icon: TrendingUp, t: 'Joylaysiz va kanal o\'sadi', d: 'Har platforma uchun tayyor matnlar va monetizatsiya yo\'riqnomasi' },
            ].map((x, i) => (
              <li key={x.t} className="flex gap-3 rounded-2xl bg-white/5 border border-white/10 p-3">
                <span className="w-9 h-9 rounded-xl bg-white/10 grid place-items-center shrink-0"><x.icon size={18} aria-hidden /></span>
                <span>
                  <span className="font-semibold block">{i + 1}. {x.t}</span>
                  <span className="text-sm opacity-70">{x.d}</span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* How it works */}
      <section className="bg-surface border-y border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <SectionTitle title="Qanday ishlaydi" sub="To'rt oddiy qadam. Hech qanday tajriba kerak emas." />
          <div className="mt-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {steps.map((s, i) => (
              <div key={s.t} className="rounded-2xl border border-line p-5 bg-bg">
                <div className="flex items-center justify-between">
                  <span className="w-11 h-11 rounded-xl bg-brand-50 text-brand-600 grid place-items-center">
                    <s.icon size={20} aria-hidden />
                  </span>
                  <span className="text-3xl font-extrabold text-line">{i + 1}</span>
                </div>
                <h3 className="mt-4 font-semibold">{s.t}</h3>
                <p className="mt-1.5 text-sm text-muted leading-relaxed">{s.d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <SectionTitle title="Dunyodagi eng yaxshi g'oyalar — o'zbekcha" sub="Xalqaro platformalardagi eng kuchli imkoniyatlar va foydalanuvchilar shikoyat qilgan kamchiliklarsiz" />
        <div className="mt-9 grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {features.map((f) => (
            <div key={f.t} className="rounded-2xl bg-surface border border-line p-5">
              <span className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 grid place-items-center">
                <f.icon size={19} aria-hidden />
              </span>
              <p className="mt-3 font-semibold">{f.t}</p>
              <p className="mt-1 text-sm text-muted leading-relaxed">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Templates strip */}
      <section className="bg-surface border-y border-line">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-tight">Tayyor shablonlar</h2>
              <p className="text-muted mt-1">Ertaklar, darslar, reklama, bayramlar va tarix</p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigate('/templates')}>
              Hammasi <ArrowRight size={14} aria-hidden />
            </Button>
          </div>
          <div className="mt-6 flex gap-3 overflow-x-auto no-scrollbar -mx-4 px-4 sm:mx-0 sm:px-0 pb-1">
            {TEMPLATES.slice(0, 8).map((t) => (
              <button
                type="button"
                key={t.id}
                onClick={() => navigate(`/create?template=${encodeURIComponent(t.id)}`)}
                className="shrink-0 w-44 text-left rounded-2xl border border-line overflow-hidden bg-bg hover:shadow-md transition"
                data-testid="landing-template"
              >
                <SceneArt seed={t.g * 5 + 2} className="aspect-[4/3]" />
                <div className="p-3">
                  <p className="text-sm font-semibold leading-tight line-clamp-2">{t.title}</p>
                  <p className="text-xs text-muted mt-1">
                    {t.cat} · {t.duration} daq
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <SectionTitle title="Namunalar" sub="Bosing — ko'ring va shunga o'xshashini yarating" />
        <div className="mt-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {EXAMPLES.map((e, i) => (
            <button
              type="button"
              key={e.title}
              onClick={() => setPreview({ ex: e, seed: i })}
              className="group text-left rounded-2xl bg-surface border border-line overflow-hidden hover:shadow-md transition"
              data-testid="example-card"
            >
              <div className="relative aspect-video grid place-items-center">
                <SceneArt seed={i * 4 + 1} className="absolute inset-0" />
                <span className="relative w-12 h-12 rounded-full bg-white/85 grid place-items-center group-hover:scale-110 transition">
                  <Play size={20} className="text-stone-800 ml-0.5" fill="currentColor" aria-hidden />
                </span>
                <span className="absolute bottom-2.5 right-2.5 text-xs font-semibold bg-black/55 text-white px-2 py-0.5 rounded-md">{e.dur}</span>
              </div>
              <div className="p-4">
                <p className="font-semibold">{e.title}</p>
                <p className="text-sm text-muted">{e.sub}</p>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* Compare */}
      <section className="bg-surface border-y border-line">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
          <SectionTitle title="Nega Sahna AI?" sub="Xalqaro platformalar foydalanuvchilarining eng ko'p shikoyatlari asosida" />
          <div className="mt-8 rounded-2xl border border-line overflow-hidden" role="table" aria-label="Taqqoslash">
            <div className="grid grid-cols-[1fr_88px_88px] sm:grid-cols-[1fr_120px_120px] bg-sunken text-xs sm:text-sm font-semibold" role="row">
              <span className="p-3" role="columnheader">Imkoniyat</span>
              <span className="p-3 text-center text-brand-700" role="columnheader">Sahna AI</span>
              <span className="p-3 text-center text-muted" role="columnheader">Odatiy platformalar</span>
            </div>
            {compare.map(([t, a, b]) => (
              <div key={t} className="grid grid-cols-[1fr_88px_88px] sm:grid-cols-[1fr_120px_120px] border-t border-line text-sm" role="row">
                <span className="p-3" role="cell">{t}</span>
                <span className="p-3 grid place-items-center" role="cell">{a ? <Check className="text-emerald-600" size={18} aria-label="Bor" /> : <X className="text-faint" size={18} aria-label="Yo'q" />}</span>
                <span className="p-3 grid place-items-center" role="cell">{b ? <Check className="text-emerald-600" size={18} aria-label="Bor" /> : <X className="text-faint" size={18} aria-label="Yo'q" />}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Use cases */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <SectionTitle title="Kimlar uchun?" sub="O'zingizga mosini tanlang — g'oya tayyor holda ochiladi" />
        <div className="mt-9 grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {uses.map((u) => (
            <button
              type="button"
              key={u.t}
              onClick={() => {
                haptic('tap')
                startWithIdea(u.idea)
              }}
              className="text-center rounded-2xl p-4 sm:p-6 border border-line bg-surface hover:border-brand-200 hover:bg-brand-50/40 transition"
            >
              <span className="mx-auto w-12 h-12 rounded-2xl bg-amber-500/10 text-amber-600 grid place-items-center">
                <u.icon size={22} aria-hidden />
              </span>
              <p className="mt-3 font-semibold">{u.t}</p>
              <p className="mt-1 text-xs sm:text-sm text-muted">{u.d}</p>
            </button>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="bg-surface border-y border-line">
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-14">
          <SectionTitle title="Ko'p beriladigan savollar" />
          <div className="mt-8 space-y-3">
            {faqs.map((f, i) => (
              <div key={f.q} className="rounded-xl border border-line overflow-hidden">
                <button
                  type="button"
                  aria-expanded={faq === i}
                  onClick={() => {
                    haptic('select')
                    setFaq(faq === i ? null : i)
                  }}
                  className="w-full flex items-center justify-between text-left px-5 py-4 font-medium hover:bg-sunken"
                >
                  {f.q}
                  <ChevronDown size={18} className={`shrink-0 ml-3 transition ${faq === i ? 'rotate-180' : ''}`} aria-hidden />
                </button>
                {faq === i && <p className="px-5 pb-4 text-muted text-sm leading-relaxed">{f.a}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA */}
      <section className="max-w-6xl mx-auto px-4 sm:px-6 py-14">
        <div className="rounded-3xl bg-brand-600 text-white p-8 sm:p-12 text-center">
          <h2 className="text-2xl sm:text-3xl font-bold">Birinchi multfilmingizni bugun yarating</h2>
          <p className="mt-2 text-white/80">{START_CREDITS} ta bepul kredit. Bir necha daqiqada. O'zbek tilida.</p>
          <button
            type="button"
            onClick={() => startWithIdea('')}
            className="mt-6 bg-white text-indigo-700 font-semibold px-6 py-3 rounded-xl hover:bg-indigo-50 transition inline-flex items-center gap-2"
          >
            <Sparkles size={17} aria-hidden /> Boshlash
          </button>
        </div>
      </section>

      <footer className="border-t border-line bg-surface">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 flex flex-col sm:flex-row items-center justify-between gap-3 text-sm text-muted">
          <p>© {new Date().getFullYear()} Sahna AI · United IT Clubs</p>
          <div className="flex items-center gap-5">
            <button type="button" className="flex items-center gap-1.5 hover:text-brand-600" onClick={() => openExternal(BOT_URL)}>
              <Send size={15} aria-hidden /> @{BOT_USERNAME}
            </button>
            <button type="button" className="hover:text-brand-600" onClick={() => setInfo('privacy')}>
              Maxfiylik
            </button>
            <button type="button" className="hover:text-brand-600" onClick={() => setInfo('contact')}>
              Aloqa
            </button>
          </div>
        </div>
      </footer>

      <Modal open={!!preview} onClose={() => setPreview(null)} title={preview?.ex.title} wide>
        {preview && (
          <>
            <VideoPreview scenes={previewScenes} title={preview.ex.sub} seed={preview.seed} autoPlay />
            <div className="mt-4 flex flex-col sm:flex-row gap-2">
              <Button
                className="flex-1"
                onClick={() => {
                  const ex = preview.ex
                  setPreview(null)
                  startWithIdea(ex.idea)
                }}
              >
                <Sparkles size={16} aria-hidden /> Shunga o'xshash yaratish
              </Button>
              <Button variant="secondary" onClick={() => setPreview(null)}>
                Yopish
              </Button>
            </div>
          </>
        )}
      </Modal>

      <Modal open={info === 'privacy'} onClose={() => setInfo(null)} title="Maxfiylik siyosati">
        <div className="space-y-3 text-sm text-muted leading-relaxed">
          <p>Sahna AI siz kiritgan g'oya va ssenariylarni faqat video tayyorlash uchun ishlatadi.</p>
          <p>Demo rejimida barcha loyihalaringiz faqat shu qurilmada (brauzer xotirasida) saqlanadi va serverga yuborilmaydi.</p>
          <p>Telegram orqali kirganingizda faqat ismingiz va Telegram ID raqamingiz hisobingizni aniqlash uchun ishlatiladi. Ma'lumotlaringiz uchinchi shaxslarga sotilmaydi.</p>
        </div>
      </Modal>
      <Modal open={info === 'contact'} onClose={() => setInfo(null)} title="Aloqa">
        <p className="text-sm text-muted">Savol va takliflaringiz bo'lsa, Telegram orqali yozing — o'zbek tilida jonli javob beramiz.</p>
        <Button className="w-full mt-4" onClick={() => openExternal(BOT_URL)}>
          <Send size={16} aria-hidden /> Telegram'da yozish
        </Button>
      </Modal>
    </div>
  )
}
