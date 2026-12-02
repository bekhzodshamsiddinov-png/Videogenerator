import { hash, uid } from './scriptGen'
import type { AutoConfig, Format, Narrator, Plan, Platform, Project, Scene, VideoStyle } from './types'

/** Avtopilot: mavzu tanlanadi — platforma oyiga N ta videoni o'zi rejalaydi, yozadi, tayyorlaydi */

export type Niche = {
  id: string
  name: string
  desc: string
  style: VideoStyle
  narrator: Narrator
  audience: 'Bolalar' | 'Kattalar'
  subjects: string[]
  frames: ((s: string) => string)[]
  chapters: string[]
  tags: string[]
}

export const NICHES: Niche[] = [
  {
    id: 'ertak',
    name: 'Bolalar ertaklari',
    desc: "Har kuni yangi ertak — YouTube'da eng ko'p ko'riladigan yo'nalish",
    style: '3D multfilm',
    narrator: 'Bobo (ertakchi)',
    audience: 'Bolalar',
    subjects: ['dangasa quyon', 'mehribon fil', 'sehrli olma daraxti', 'jasur chumoli', 'aqlli toshbaqa', 'yolg\'onchi tulki', 'kamtar bulbul', 'saxiy bobo', 'ochko\'z ayiq', 'do\'st kuchukchalar', 'uchar gilam', 'oltin baliq', 'mehnatkash ari', 'qo\'rqoq sher', 'sehrli qalam'],
    frames: [(s) => `${cap(s)} haqida ertak`, (s) => `${cap(s)} va uning do'stlari`, (s) => `${cap(s)}ning sarguzashtlari`, (s) => `${cap(s)}: yaxshilik qaytadi`],
    chapters: ['Bir bor ekan', 'Muammo paydo bo\'ladi', 'Sarguzasht boshlanadi', 'Sinov', 'Do\'stlar yordami', 'Saboq', 'Baxtli yakun'],
    tags: ['#ertak', '#multfilm', '#bolalaruchun', '#uzbekcha'],
  },
  {
    id: 'tarix',
    name: 'Tarixiy hikoyalar',
    desc: 'Buyuk shaxslar, shaharlar va voqealar — uzun videolar uchun ideal',
    style: 'Realistik',
    narrator: 'Erkak diktor',
    audience: 'Kattalar',
    subjects: ['Amir Temur', 'Mirzo Ulug\'bek', 'Buyuk ipak yo\'li', 'Samarqand', 'Buxoro', 'Xiva', 'Al-Xorazmiy', 'Ibn Sino', 'Alisher Navoiy', 'Zahiriddin Bobur', 'Termiz', 'Qo\'qon xonligi', 'Afrosiyob', 'Shahrisabz', 'Beruniy'],
    frames: [(s) => `${s}: to'liq tarix`, (s) => `${s} haqida 10 ta kam ma'lum fakt`, (s) => `${s} — afsona va haqiqat`, (s) => `${s}: buyuklik siri`],
    chapters: ['Kirish', 'Davr manzarasi', 'Boshlanish', 'Yuksalish', 'Muhim voqealar', 'Merosi', 'Xulosa'],
    tags: ['#tarix', '#uzbekiston', '#hikoya', '#bilim'],
  },
  {
    id: 'fan',
    name: 'Ilm-fan va faktlar',
    desc: 'Koinot, tabiat, texnologiya — qiziqarli va tushunarli',
    style: '3D multfilm',
    narrator: 'Ayol diktor',
    audience: 'Kattalar',
    subjects: ['qora tuynuklar', 'okean tubi', 'inson miyasi', 'sun\'iy intellekt', 'dinozavrlar', 'vulqonlar', 'Mars', 'yashin', 'piramidalar', 'kosmik stansiya', 'chumolilar jamiyati', 'quyosh', 'DNK', 'robotlar', 'iqlim'],
    frames: [(s) => `${cap(s)}: hamma bilishi kerak bo'lgan faktlar`, (s) => `${cap(s)} qanday ishlaydi?`, (s) => `${cap(s)} sirlari`, (s) => `${cap(s)} — oddiy tilda`],
    chapters: ['Savol', 'Asosiy tushuncha', 'Qanday ishlaydi', 'Qiziq faktlar', 'Olimlar nima deydi', 'Kelajak', 'Xulosa'],
    tags: ['#ilm', '#faktlar', '#fan', '#qiziqarli'],
  },
  {
    id: 'motiv',
    name: 'Motivatsiya va muvaffaqiyat',
    desc: 'Hayotiy hikoyalar va odatlar — Shorts va Reels uchun kuchli',
    style: 'Realistik',
    narrator: 'Erkak diktor',
    audience: 'Kattalar',
    subjects: ['erta turish', 'intizom', 'kitob o\'qish', 'vaqtni boshqarish', 'qo\'rquvni yengish', 'maqsad qo\'yish', 'yangi ko\'nikma', 'sabr', 'muvaffaqiyatsizlik', 'odatlar', 'jamoa', 'ishonch', 'til o\'rganish', 'sport odati', 'kichik qadamlar'],
    frames: [(s) => `${cap(s)}: hayotingizni o'zgartiradigan 7 qadam`, (s) => `${cap(s)} haqida haqiqat`, (s) => `Nega ${s} muhim?`, (s) => `${cap(s)} — 30 kunlik sinov`],
    chapters: ['Hikoya', 'Muammo', 'Sabablar', 'Yechim', 'Amaliy qadamlar', 'Misollar', 'Xulosa'],
    tags: ['#motivatsiya', '#muvaffaqiyat', '#odatlar', '#rivojlanish'],
  },
  {
    id: 'uyqu',
    name: 'Uyqu oldi hikoyalari',
    desc: "Sokin, uzun (30–90 daqiqa) videolar — ko'rish vaqti yuqori",
    style: '2D rasm',
    narrator: 'Ayol diktor',
    audience: 'Bolalar',
    subjects: ['oy va yulduzlar', 'sokin o\'rmon', 'bulutlar ustida', 'tog\' qishlog\'i', 'dengiz sohili', 'qishki kecha', 'bahor bog\'i', 'kichik kema', 'yulduzli osmon', 'tinch daryo'],
    frames: [(s) => `${cap(s)} — uyqu oldi hikoyasi`, (s) => `Sokin tun: ${s}`, (s) => `${cap(s)} haqida tinchlantiruvchi ertak`],
    chapters: ['Kech kirdi', 'Sayohat boshlanadi', 'Sokin manzara', 'Do\'stlar bilan uchrashuv', 'Yulduzlar ostida', 'Uxlash vaqti'],
    tags: ['#uyquoldi', '#ertak', '#bolalar', '#tinchlik'],
  },
  {
    id: 'biznes',
    name: 'Biznes va pul',
    desc: "Moliyaviy savodxonlik va biznes g'oyalari (maslahat emas, ta'lim)",
    style: '2D rasm',
    narrator: 'Erkak diktor',
    audience: 'Kattalar',
    subjects: ['kichik biznes', 'onlayn savdo', 'jamg\'arma', 'marketing', 'mijozlar', 'franshiza', 'brend', 'Telegram do\'kon', 'xizmat ko\'rsatish', 'eksport', 'startap', 'narx belgilash'],
    frames: [(s) => `${cap(s)}: noldan boshlash`, (s) => `${cap(s)} — 5 ta xato`, (s) => `${cap(s)} qanday ishlaydi: misollar`],
    chapters: ['Kirish', 'Asosiy tushuncha', 'Real misol', 'Qadamlar', 'Xatolar', 'Xulosa'],
    tags: ['#biznes', '#moliya', '#tadbirkorlik', '#uzbekiston'],
  },
  {
    id: 'sayohat',
    name: 'Sayohat va madaniyat',
    desc: "Shaharlar, taomlar, urf-odatlar — turistik kanallar uchun",
    style: 'Realistik',
    narrator: 'Ayol diktor',
    audience: 'Kattalar',
    subjects: ['Farg\'ona vodiysi', 'Chimgan', 'Orol dengizi', 'Nurota', 'Qoraqalpog\'iston', 'Toshkent', 'Namangan', 'Marg\'ilon ipagi', 'Rishton kulolchiligi', 'palov', 'Navro\'z', 'to\'y an\'analari'],
    frames: [(s) => `${s}: to'liq sayohat qo'llanmasi`, (s) => `${s} — ko'rish kerak bo'lgan 10 joy`, (s) => `${s} sirlari`],
    chapters: ['Kirish', 'Tarix', 'Diqqatga sazovor joylar', 'Taomlar', 'Odamlar va an\'analar', 'Maslahatlar', 'Xulosa'],
    tags: ['#sayohat', '#uzbekiston', '#madaniyat', '#travel'],
  },
  {
    id: 'sport',
    name: 'Sport va mashqlar',
    desc: "Sport tarixi, chempionlar va mashq odatlari (tibbiy maslahat emas)",
    style: '3D multfilm',
    narrator: 'Erkak diktor',
    audience: 'Kattalar',
    subjects: ['futbol tarixi', 'kurash', 'boks', 'shaxmat', 'yugurish odati', 'olimpiada', 'chempionlar', 'jamoaviy sport', 'tennis', 'velosiped'],
    frames: [(s) => `${cap(s)}: buyuk lahzalar`, (s) => `${cap(s)} haqida 10 fakt`, (s) => `${cap(s)} — chempionlar siri`],
    chapters: ['Kirish', 'Tarix', 'Qahramonlar', 'Eng yorqin lahzalar', 'Bugungi kun', 'Xulosa'],
    tags: ['#sport', '#chempion', '#tarix', '#motivatsiya'],
  },
]

export const nicheById = (id: string) => NICHES.find((n) => n.id === id)

export const PLATFORMS: { id: Platform; name: string; format: Format; short: boolean; desc: string }[] = [
  { id: 'youtube', name: 'YouTube', format: '16:9', short: false, desc: 'Uzun video (5–120 daqiqa)' },
  { id: 'shorts', name: 'YouTube Shorts', format: '9:16', short: true, desc: 'Har videodan 3 ta qisqa klip' },
  { id: 'instagram', name: 'Instagram Reels', format: '9:16', short: true, desc: 'Qisqa vertikal klip' },
  { id: 'tiktok', name: 'TikTok', format: '9:16', short: true, desc: '1 daqiqadan uzun klip' },
  { id: 'facebook', name: 'Facebook', format: '16:9', short: false, desc: 'Uzun video va Reels' },
]

export const platformName = (p: Platform) => PLATFORMS.find((x) => x.id === p)?.name ?? p

export const AUTO_LENGTHS = [5, 10, 20, 30, 60, 90, 120]
export const AUTO_PER_MONTH = [4, 8, 15, 30, 60]
export const PUBLISH_TIMES = ['09:00', '12:00', '18:00', '20:00']

/** Oylik chegaralar: video soni, bitta video uzunligi va jami daqiqa */
export const AUTO_LIMITS: Record<Plan, { videos: number; maxLen: number; minutes: number }> = {
  free: { videos: 1, maxLen: 5, minutes: 5 },
  creator: { videos: 4, maxLen: 10, minutes: 40 },
  studio: { videos: 10, maxLen: 20, minutes: 200 },
  auto: { videos: 30, maxLen: 30, minutes: 900 },
  automax: { videos: 60, maxLen: 120, minutes: 3000 },
}

export const defaultAutoConfig = (): AutoConfig => ({
  niche: 'ertak',
  customTopic: '',
  platforms: ['youtube', 'shorts'],
  length: 10,
  perMonth: 30,
  language: "O'zbek",
  narrator: 'Bobo (ertakchi)',
  style: '3D multfilm',
  aiLabel: true,
  publishTime: '18:00',
  running: false,
  connected: {},
})

function cap(s: string) {
  return s.charAt(0).toUpperCase() + s.slice(1)
}

function rng(seed: number) {
  let s = seed >>> 0 || 1
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 2 ** 32
  }
}

/** Kontent rejasi: N ta takrorlanmaydigan sarlavha */
export function planTitles(cfg: Pick<AutoConfig, 'niche' | 'customTopic'>, count: number, seed = 0): string[] {
  const niche = nicheById(cfg.niche) ?? NICHES[0]
  const r = rng(hash(cfg.niche + cfg.customTopic) + seed * 7919)
  const custom = cfg.customTopic.trim()
  const subjects = custom ? [custom, ...niche.subjects.map((s) => `${custom}: ${s}`)] : [...niche.subjects]
  const out: string[] = []
  const seen = new Set<string>()
  let guard = 0
  while (out.length < count && guard++ < count * 20) {
    const s = subjects[Math.floor(r() * subjects.length)]
    const f = niche.frames[Math.floor(r() * niche.frames.length)]
    const t = f(s).slice(0, 80)
    if (seen.has(t)) continue
    seen.add(t)
    out.push(t)
  }
  let n = 2
  while (out.length < count) out.push(`${out[out.length % Math.max(1, seen.size)] ?? niche.name} — ${n++}-qism`)
  return out
}

/** Uzun video uchun sahnalar soni: taxminan har daqiqaga bitta kadr, ko'pi bilan 120 */
export const autoSceneCount = (minutes: number) => Math.max(6, Math.min(120, Math.round(minutes * 1.2)))

/** Uzun video ssenariysi: boblar va sahnalar (demo; haqiqiy AI ulanganda almashtiriladi) */
export function longScript(title: string, nicheId: string, minutes: number, seed = 0): { scenes: Scene[]; chapters: string[] } {
  const niche = nicheById(nicheId) ?? NICHES[0]
  const n = autoSceneCount(minutes)
  const chapters = niche.chapters
  const scenes: Scene[] = []
  const counter: Record<string, number> = {}
  for (let i = 0; i < n; i++) {
    const ch = chapters[Math.min(chapters.length - 1, Math.floor((i / n) * chapters.length))]
    const part = (counter[ch] = (counter[ch] ?? 0) + 1)
    scenes.push({
      id: uid(),
      place: `${ch} · ${part}-kadr`,
      action: `${ch}: «${title}» mavzusidagi ${part}-lavha — diktor voqeani davom ettiradi, kadrda mos tasvir va yengil harakat.`,
      line: i % 3 === 0 ? `Diktor: ${ch.toLowerCase()} haqida qisqa va qiziqarli izoh.` : '',
      look: i + seed,
      regens: 0,
    })
  }
  return { scenes, chapters }
}

export type PlatformText = { title: string; description: string; tags: string }

/** Har bir platforma uchun sarlavha, tavsif va heshteglar */
export function platformText(p: Pick<Project, 'title' | 'duration'>, nicheId: string, platform: Platform, aiLabel: boolean): PlatformText {
  const niche = nicheById(nicheId) ?? NICHES[0]
  const ai = aiLabel ? '\n\nℹ️ Ushbu video sun\'iy intellekt yordamida yaratilgan.' : ''
  const tags = [...niche.tags, '#sahnaai'].join(' ')
  if (platform === 'youtube' || platform === 'facebook') {
    return {
      title: p.title.slice(0, 100),
      description: `${p.title}. ${niche.desc}.\n\nVideo ${p.duration} daqiqa. Yangi videolar har kuni — obuna bo'ling!${ai}`,
      tags,
    }
  }
  return {
    title: `${p.title.slice(0, 60)} 🎬`,
    description: `${p.title} — davomini kanalimizda ko'ring!${ai}`,
    tags: `${tags} #shorts #reels`,
  }
}

/** Rejalashtirilgan sana: birinchisi hozir, keyingilari har kuni (yoki oyiga N ta bo'yicha teng taqsimlab) belgilangan soatda */
export function scheduleDates(count: number, perMonth: number, time: string, start = Date.now()): number[] {
  const [hh, mm] = time.split(':').map(Number)
  const step = Math.max(1, Math.round(30 / Math.max(1, perMonth)))
  return Array.from({ length: count }, (_, i) => {
    if (i === 0) return start
    const d = new Date(start)
    d.setDate(d.getDate() + i * step)
    d.setHours(hh || 18, mm || 0, 0, 0)
    return d.getTime()
  })
}

export const monthKey = (ts = Date.now()) => {
  const d = new Date(ts)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`
}

/** Monetizatsiya bo'yicha qisqa yo'riqnoma (rasmiy qoidalar o'zgarishi mumkin) */
export const MONETIZATION: { platform: string; points: string[]; link: string }[] = [
  {
    platform: 'YouTube',
    points: [
      "YouTube hamkorlik dasturi (YPP): 1 000 obunachi va 12 oyda 4 000 soat ko'rish yoki 90 kunda 10 mln Shorts ko'rish.",
      "2027-yil 1-fevraldan yangi kanallar uchun: 8 000 soat yoki 20 mln Shorts ko'rish (obunachi talabi olib tashlanadi).",
      "Shablon asosidagi, bir-biriga o'xshash ommaviy AI videolar monetizatsiyadan chiqariladi — har videoga o'z fikringiz va qiymatingizni qo'shing.",
      "AI personaj o'zini shifokor, yurist yoki moliyachi qilib ko'rsatib maslahat bermasin.",
      'Realistik sintetik kontentni yuklashda «o\'zgartirilgan/sintetik kontent» belgisini qo\'ying.',
    ],
    link: 'https://support.google.com/youtube/answer/1311392',
  },
  {
    platform: 'TikTok',
    points: [
      "Creator Rewards: 18 yosh, 10 000 obunachi, 30 kunda 100 000 ko'rish, 1 daqiqadan uzun video.",
      "Dastur faqat ayrim mamlakatlarda ishlaydi — O'zbekiston ro'yxatda bo'lmasligi mumkin, avval tekshiring.",
      "Realistik AI kontentga «AI-generated» belgisini qo'ying, aks holda video o'chirilishi mumkin.",
    ],
    link: 'https://www.tiktok.com/creators/creator-portal/',
  },
  {
    platform: 'Instagram va Facebook',
    points: [
      "Meta monetizatsiya dasturlari mamlakatga bog'liq — Professional dashboard'da mavjudligini tekshiring.",
      "Qayta yuklangan (boshqa platforma belgisi bor) videolar kam tarqatiladi.",
      'Muqobil daromad: brend reklamalari, hamkorlik havolalari, o\'z mahsulotingiz yoki xizmatingiz.',
    ],
    link: 'https://www.facebook.com/business/help',
  },
]
