import type { Plan, RenderMode } from './types'

/**
 * Halol narx modeli (bozor tahlilidan): 1 kredit = 1 000 so'm.
 * To'liq animatsiya ≈ 84 000 so'm/daqiqa, rasm + harakat ≈ 18 000 so'm/daqiqa.
 */
export const SOM_PER_CREDIT = 1000
export const ANIM_PER_SEC = 1.4
export const IMAGE_PER_SEC = 0.3
/** Storyboard'da rasmni qayta yaratish: birinchisi bepul, keyingilari */
export const REGEN_COST = 1

export const START_CREDITS = 30

export function sceneCost(duration: number, scenes: number, animated: boolean) {
  const secs = (duration * 60) / Math.max(1, scenes)
  return Math.max(1, Math.round(secs * (animated ? ANIM_PER_SEC : IMAGE_PER_SEC)))
}

export function totalCost(duration: number, anim: boolean[]) {
  return anim.reduce((s, a) => s + sceneCost(duration, anim.length, a), 0)
}

export function animFor(mode: RenderMode, n: number): boolean[] {
  return Array.from({ length: n }, (_, i) => (mode === 'full' ? true : mode === 'hybrid' ? false : i === 0 || i === n - 1 || i % 2 === 0))
}

export function modeOf(anim: boolean[]): RenderMode | 'custom' {
  if (!anim.length) return 'mixed'
  if (anim.every(Boolean)) return 'full'
  if (anim.every((a) => !a)) return 'hybrid'
  const mixed = animFor('mixed', anim.length)
  return anim.every((a, i) => a === mixed[i]) ? 'mixed' : 'custom'
}

export const MODES: { id: RenderMode; name: string; desc: string; perMin: number }[] = [
  { id: 'hybrid', name: 'Tejamkor', desc: 'Rasm + kamera harakati, ovoz va musiqa', perMin: Math.round(60 * IMAGE_PER_SEC) },
  { id: 'mixed', name: 'Aralash', desc: "Muhim sahnalar video, qolgani rasm + harakat", perMin: Math.round(60 * (ANIM_PER_SEC + IMAGE_PER_SEC) / 2) },
  { id: 'full', name: "To'liq animatsiya", desc: 'Har bir sahna to\'liq harakatli video', perMin: Math.round(60 * ANIM_PER_SEC) },
]

export type PlanInfo = { id: Plan; name: string; price: number; credits: number; maxDuration: number; desc: string; perks: string[]; popular?: boolean }

export const PLANS: PlanInfo[] = [
  {
    id: 'free',
    name: "Boshlang'ich",
    price: 0,
    credits: 0,
    maxDuration: 1,
    desc: "Sinab ko'rish uchun",
    perks: [`${START_CREDITS} ta bepul kredit (bir marta)`, '1 daqiqagacha video', '720p sifat', 'Suv belgisi bilan'],
  },
  {
    id: 'creator',
    name: 'Ijodkor',
    price: 99000,
    credits: 110,
    maxDuration: 5,
    desc: "O'qituvchi, ota-ona va blogerlar uchun",
    perks: ['Oyiga 110 kredit (+10% bonus)', '5 daqiqagacha video', '1080p, suv belgisisiz', '3 ta olam (seriya)', 'Kreditlar keyingi oyga o\'tadi'],
    popular: true,
  },
  {
    id: 'studio',
    name: 'Studiya',
    price: 299000,
    credits: 350,
    maxDuration: 15,
    desc: 'Biznes, agentlik va kanallar uchun',
    perks: ['Oyiga 350 kredit (+17% bonus)', '15 daqiqagacha video', '4K eksport, tijorat huquqi', 'Cheksiz olamlar', 'Ustuvor navbat'],
  },
]

/** Avtopilot tariflari — kanal egalari uchun: oyiga N ta tayyor video (Tejamkor rejimda) */
export const AUTO_PLANS: PlanInfo[] = [
  {
    id: 'auto',
    name: 'Avtopilot',
    price: 1290000,
    credits: 150,
    maxDuration: 15,
    desc: "Kanal egalari uchun (≈ 100 $)",
    perks: ['Oyiga 30 ta video, jami 900 daqiqagacha (masalan, 30 × 30 daq)', 'Har videodan 3 ta Shorts/Reels klip', 'YouTube, Instagram, TikTok, Facebook matnlari', 'Avtomatik kontent rejasi va jadval', "+150 kredit qo'lda yaratish uchun"],
    popular: true,
  },
  {
    id: 'automax',
    name: 'Avtopilot Max',
    price: 2990000,
    credits: 400,
    maxDuration: 15,
    desc: 'Bir nechta kanal va uzun videolar (≈ 230 $)',
    perks: ['Oyiga 60 tagacha video, jami 3 000 daqiqagacha (masalan, 30 × 90 daq)', 'Har videodan 3 ta Shorts/Reels klip', 'Cheksiz olamlar, ustuvor navbat', 'Tijorat huquqi', "+400 kredit qo'lda yaratish uchun"],
  },
]

export const PACKS = [
  { credits: 50, price: 50000 },
  { credits: 150, price: 140000, tag: '−7%' },
  { credits: 500, price: 440000, tag: '−12%' },
]

export const planInfo = (p: Plan) => [...PLANS, ...AUTO_PLANS].find((x) => x.id === p) ?? PLANS[0]
export const maxWorlds = (p: Plan) => (p === 'studio' || p === 'automax' ? Infinity : p === 'creator' || p === 'auto' ? 3 : 1)
