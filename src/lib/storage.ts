import {
  AUDIENCES, FORMATS, LANGUAGES, MUSICS, NARRATORS, PLATFORM_IDS, STYLES, VIDEO_TYPES, VOICES,
  type AppState, type AutoConfig, type Platform, type Character, type LedgerEntry, type Plan, type Project, type Scene, type Theme, type World,
} from './types'
import { START_CREDITS } from './pricing'
import { AUTO_LENGTHS, AUTO_PER_MONTH, PUBLISH_TIMES, monthKey } from './autopilot'

export const STORAGE_KEY = 'sahna-ai:v1'

export const initialState = (): AppState => ({
  version: 2,
  name: '',
  credits: START_CREDITS,
  plan: 'free',
  theme: 'system',
  onboarded: false,
  projects: [],
  worlds: [],
  ledger: [{ id: 'welcome', ts: Date.now(), delta: START_CREDITS, note: 'Xush kelibsiz bonusi' }],
  autopilot: null,
  usage: { month: monthKey(), videos: 0, minutes: 0 },
})

const str = (v: unknown, max: number, fallback = '') => (typeof v === 'string' ? v.slice(0, max) : fallback)
const num = (v: unknown, min: number, max: number, fallback: number) =>
  typeof v === 'number' && Number.isFinite(v) ? Math.min(max, Math.max(min, v)) : fallback
const int = (v: unknown, min: number, max: number, fallback: number) => Math.round(num(v, min, max, fallback))
const oneOf = <T extends string>(v: unknown, list: readonly T[], fallback: T): T =>
  typeof v === 'string' && (list as readonly string[]).includes(v) ? (v as T) : fallback
const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' && !Array.isArray(v) ? (v as Record<string, unknown>) : null)
const arr = <T,>(v: unknown, max: number, fn: (x: unknown, i: number) => T | null): T[] =>
  Array.isArray(v) ? v.slice(0, max).map(fn).filter((x): x is T => x !== null) : []

function sanitizeScene(v: unknown, i: number): Scene | null {
  const s = obj(v)
  const id = s && str(s.id, 64)
  if (!s || !id) return null
  return {
    id,
    place: str(s.place, 120),
    action: str(s.action, 500),
    line: str(s.line, 300),
    look: int(s.look, 0, 10000, i),
    regens: int(s.regens, 0, 100, 0),
  }
}

function sanitizeCharacter(v: unknown): Character | null {
  const c = obj(v)
  const id = c && str(c.id, 64)
  if (!c || !id) return null
  return {
    id,
    name: str(c.name, 40, 'Qahramon') || 'Qahramon',
    desc: str(c.desc, 200),
    voice: oneOf(c.voice, VOICES, 'Bola ovozi'),
    look: int(c.look, 0, 10000, 0),
  }
}

export function sanitizeProject(v: unknown): Project | null {
  const p = obj(v)
  const id = p && str(p.id, 64)
  if (!p || !id) return null
  const scenes = arr(p.scenes, 150, sanitizeScene)
  const animRaw = Array.isArray(p.anim) ? p.anim : []
  const status = oneOf(p.status, ['draft', 'processing', 'ready'] as const, 'draft')
  return {
    id,
    title: str(p.title, 80) || 'Nomsiz loyiha',
    idea: str(p.idea, 1000),
    type: oneOf(p.type, VIDEO_TYPES, 'Multfilm'),
    style: oneOf(p.style, STYLES, '3D multfilm'),
    format: oneOf(p.format, FORMATS.map((f) => f.id), '16:9'),
    duration: int(p.duration, 1, 180, 1),
    audience: oneOf(p.audience, AUDIENCES, 'Bolalar'),
    language: oneOf(p.language, LANGUAGES, "O'zbek"),
    scriptMode: oneOf(p.scriptMode, ['ai', 'own'] as const, 'ai'),
    ownScript: str(p.ownScript, 6000),
    narrator: oneOf(p.narrator, NARRATORS, "Diktor yo'q"),
    music: oneOf(p.music, MUSICS, 'Quvnoq'),
    subtitles: p.subtitles !== false,
    scenes,
    characters: arr(p.characters, 8, sanitizeCharacter),
    anim: scenes.map((_, i) => animRaw[i] === true),
    step: int(p.step, 0, 5, 0),
    status,
    cost: int(p.cost, 0, 100000, 0),
    createdAt: num(p.createdAt, 0, 8.64e15, Date.now()),
    startedAt: status === 'draft' ? undefined : num(p.startedAt, 0, 8.64e15, Date.now()),
    renderMs: status === 'draft' ? undefined : num(p.renderMs, 1000, 600000, 12000),
    worldId: str(p.worldId, 64) || undefined,
    episode: typeof p.episode === 'number' ? int(p.episode, 1, 999, 1) : undefined,
    templateId: str(p.templateId, 64) || undefined,
    auto: p.auto === true || undefined,
    niche: str(p.niche, 40) || undefined,
    platforms: Array.isArray(p.platforms) ? [...new Set(p.platforms.filter((x): x is Platform => PLATFORM_IDS.includes(x as Platform)))] : undefined,
    plannedAt: typeof p.plannedAt === 'number' ? num(p.plannedAt, 0, 8.64e15, Date.now()) : undefined,
    chapters: Array.isArray(p.chapters) ? p.chapters.slice(0, 20).map((c) => str(c, 80)).filter(Boolean) : undefined,
  }
}

export function sanitizeAuto(v: unknown): AutoConfig | null {
  const a = obj(v)
  if (!a) return null
  const platforms = Array.isArray(a.platforms) ? [...new Set(a.platforms.filter((x): x is Platform => PLATFORM_IDS.includes(x as Platform)))] : []
  const conn = obj(a.connected) ?? {}
  const connected: Partial<Record<Platform, boolean>> = {}
  for (const p of PLATFORM_IDS) if (conn[p] === true) connected[p] = true
  return {
    niche: str(a.niche, 40) || 'ertak',
    customTopic: str(a.customTopic, 120),
    platforms: platforms.length ? platforms : ['youtube'],
    length: AUTO_LENGTHS.includes(a.length as number) ? (a.length as number) : 10,
    perMonth: AUTO_PER_MONTH.includes(a.perMonth as number) ? (a.perMonth as number) : 30,
    language: oneOf(a.language, LANGUAGES, "O'zbek"),
    narrator: oneOf(a.narrator, NARRATORS, 'Erkak diktor'),
    style: oneOf(a.style, STYLES, '3D multfilm'),
    aiLabel: a.aiLabel !== false,
    publishTime: oneOf(a.publishTime, PUBLISH_TIMES, '18:00'),
    running: a.running === true,
    connected,
  }
}

export function sanitizeWorld(v: unknown): World | null {
  const w = obj(v)
  const id = w && str(w.id, 64)
  if (!w || !id) return null
  return {
    id,
    name: str(w.name, 60) || 'Nomsiz olam',
    style: oneOf(w.style, STYLES, '3D multfilm'),
    audience: oneOf(w.audience, AUDIENCES, 'Bolalar'),
    narrator: oneOf(w.narrator, NARRATORS, "Diktor yo'q"),
    music: oneOf(w.music, MUSICS, 'Quvnoq'),
    characters: arr(w.characters, 8, sanitizeCharacter),
    createdAt: num(w.createdAt, 0, 8.64e15, Date.now()),
  }
}

function sanitizeLedger(v: unknown): LedgerEntry | null {
  const e = obj(v)
  const id = e && str(e.id, 64)
  if (!e || !id) return null
  return { id, ts: num(e.ts, 0, 8.64e15, Date.now()), delta: int(e.delta, -1e6, 1e6, 0), note: str(e.note, 120) }
}

export function sanitizeState(v: unknown): AppState {
  const base = initialState()
  const s = obj(v)
  if (!s) return base
  const v1 = s.version !== 2
  return {
    version: 2,
    name: str(s.name, 40),
    credits: int(s.credits, 0, 1_000_000, base.credits),
    plan: oneOf<Plan>(s.plan, ['free', 'creator', 'studio', 'auto', 'automax'], 'free'),
    theme: oneOf<Theme>(s.theme, ['system', 'light', 'dark'], 'system'),
    onboarded: v1 ? true : s.onboarded === true,
    projects: arr(s.projects, 200, sanitizeProject),
    worlds: arr(s.worlds, 100, sanitizeWorld),
    ledger: Array.isArray(s.ledger) ? arr(s.ledger, 200, sanitizeLedger) : base.ledger,
    autopilot: sanitizeAuto(s.autopilot),
    usage: (() => {
      const u = obj(s.usage)
      const month = monthKey()
      if (!u || u.month !== month) return { month, videos: 0, minutes: 0 }
      return { month, videos: int(u.videos, 0, 10000, 0), minutes: int(u.minutes, 0, 1e6, 0) }
    })(),
  }
}

export function loadState(storage: Pick<Storage, 'getItem'> | undefined): AppState {
  try {
    const raw = storage?.getItem(STORAGE_KEY)
    if (!raw || raw.length > 2_000_000) return initialState()
    return sanitizeState(JSON.parse(raw))
  } catch {
    return initialState()
  }
}

export function saveState(storage: Pick<Storage, 'setItem'> | undefined, state: AppState) {
  try {
    storage?.setItem(STORAGE_KEY, JSON.stringify(state))
  } catch {
    /* xotira to'la yoki bloklangan — jim o'tamiz */
  }
}

export function safeStorage(): Storage | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined
  } catch {
    return undefined
  }
}
