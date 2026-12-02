export type Scene = {
  id: string
  place: string
  action: string
  line: string
  /** rasm varianti (storyboard'da "qayta yaratish" uni o'zgartiradi) */
  look: number
  /** shu sahnada ishlatilgan qayta yaratishlar soni (birinchisi bepul) */
  regens: number
}

export type Voice = 'Bola ovozi' | 'Ayol ovozi' | 'Erkak ovozi' | 'Qariya ovozi'

export type Character = {
  id: string
  name: string
  desc: string
  voice: Voice
  look: number
}

export type VideoType = 'Multfilm' | 'Kino uslubi' | "Ta'limiy" | 'Reklama'
export type VideoStyle = '3D multfilm' | '2D rasm' | 'Anime' | 'Realistik' | 'Plastilin' | 'Kitob rasmi'
export type Audience = 'Bolalar' | 'Kattalar'
export type Language = "O'zbek" | 'Rus' | 'Ingliz'
export type Format = '16:9' | '9:16' | '1:1'
export type Music = 'Quvnoq' | 'Sokin' | 'Sarguzasht' | 'Milliy' | "Yo'q"
export type Narrator = 'Diktor yo\'q' | 'Ayol diktor' | 'Erkak diktor' | 'Bobo (ertakchi)'
export type RenderMode = 'hybrid' | 'mixed' | 'full'
export type Status = 'draft' | 'processing' | 'ready'
export type Plan = 'free' | 'creator' | 'studio' | 'auto' | 'automax'
export type Platform = 'youtube' | 'shorts' | 'instagram' | 'tiktok' | 'facebook'
export type Theme = 'system' | 'light' | 'dark'

export type Project = {
  id: string
  title: string
  idea: string
  type: VideoType
  style: VideoStyle
  format: Format
  duration: number
  audience: Audience
  language: Language
  scriptMode: 'ai' | 'own'
  ownScript: string
  narrator: Narrator
  music: Music
  subtitles: boolean
  scenes: Scene[]
  characters: Character[]
  /** true = to'liq animatsiya, false = rasm + harakat */
  anim: boolean[]
  step: number
  status: Status
  cost: number
  createdAt: number
  startedAt?: number
  renderMs?: number
  worldId?: string
  episode?: number
  templateId?: string
  /** Avtopilot videosi */
  auto?: boolean
  niche?: string
  platforms?: Platform[]
  plannedAt?: number
  chapters?: string[]
}

export type AutoConfig = {
  niche: string
  customTopic: string
  platforms: Platform[]
  length: number
  perMonth: number
  language: Language
  narrator: Narrator
  style: VideoStyle
  aiLabel: boolean
  publishTime: string
  running: boolean
  connected: Partial<Record<Platform, boolean>>
}

/** "Olam" — bir marta saqlanadigan personajlar, uslub va ovozlar; seriyalar shundan yaratiladi */
export type World = {
  id: string
  name: string
  style: VideoStyle
  audience: Audience
  narrator: Narrator
  music: Music
  characters: Character[]
  createdAt: number
}

export type LedgerEntry = { id: string; ts: number; delta: number; note: string }

export type AppState = {
  version: 2
  name: string
  credits: number
  plan: Plan
  theme: Theme
  onboarded: boolean
  projects: Project[]
  worlds: World[]
  ledger: LedgerEntry[]
  autopilot: AutoConfig | null
  usage: { month: string; videos: number; minutes: number }
}

export const VIDEO_TYPES: VideoType[] = ['Multfilm', 'Kino uslubi', "Ta'limiy", 'Reklama']
export const STYLES: VideoStyle[] = ['3D multfilm', '2D rasm', 'Anime', 'Realistik', 'Plastilin', 'Kitob rasmi']
export const AUDIENCES: Audience[] = ['Bolalar', 'Kattalar']
export const LANGUAGES: Language[] = ["O'zbek", 'Rus', 'Ingliz']
export const FORMATS: { id: Format; label: string; sub: string; w: number; h: number }[] = [
  { id: '16:9', label: '16:9', sub: 'YouTube', w: 32, h: 18 },
  { id: '9:16', label: '9:16', sub: 'Reels, Shorts', w: 16, h: 28 },
  { id: '1:1', label: '1:1', sub: 'Lenta', w: 24, h: 24 },
]
export const VOICES: Voice[] = ['Bola ovozi', 'Ayol ovozi', 'Erkak ovozi', 'Qariya ovozi']
export const MUSICS: Music[] = ['Quvnoq', 'Sokin', 'Sarguzasht', 'Milliy', "Yo'q"]
export const NARRATORS: Narrator[] = ["Diktor yo'q", 'Ayol diktor', 'Erkak diktor', 'Bobo (ertakchi)']
export const DURATIONS = [1, 3, 5, 10, 15]
export const PLATFORM_IDS: Platform[] = ['youtube', 'shorts', 'instagram', 'tiktok', 'facebook']

export const GRADIENTS = [
  'from-amber-200 via-orange-200 to-rose-300',
  'from-sky-200 via-indigo-200 to-violet-300',
  'from-emerald-200 via-teal-200 to-cyan-300',
  'from-rose-200 via-pink-200 to-fuchsia-300',
  'from-lime-200 via-green-200 to-emerald-300',
  'from-violet-200 via-purple-200 to-indigo-300',
]

export const gradient = (i: number) => GRADIENTS[((i % GRADIENTS.length) + GRADIENTS.length) % GRADIENTS.length]

export const aspectClass = (f: Format) => (f === '9:16' ? 'aspect-[9/16]' : f === '1:1' ? 'aspect-square' : 'aspect-video')
