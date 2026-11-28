import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import {
  Check, ChevronLeft, ChevronRight, Coins, RefreshCw, PenLine, Volume2, Image as ImageIcon, Film, Download, Send, Share2, Sparkles,
  Info, Clock, Lock, ArrowUp, ArrowDown, Loader2, X, Save, Plus, FolderOpen, Trash2, Wand2, Globe2, LayoutGrid, Copy, ShieldCheck,
  Captions, Music2, Mic, FileText, UserPlus,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { navigate } from '../lib/router'
import { generateCharacters, generateScript, newScene, parseScript, reviseScene, sceneCount, titleFrom, uid } from '../lib/scriptGen'
import { MODES, REGEN_COST, SOM_PER_CREDIT, animFor, maxWorlds, modeOf, planInfo, sceneCost, totalCost } from '../lib/pricing'
import {
  AUDIENCES, DURATIONS, FORMATS, LANGUAGES, MUSICS, NARRATORS, STYLES, VIDEO_TYPES, VOICES, gradient,
  type Character, type Narrator, type Project, type Scene, type Voice, type World,
} from '../lib/types'
import { templateById } from '../lib/templates'
import { fmt } from '../lib/format'
import { haptic, isTelegram } from '../lib/telegram'
import { copyText, exportScript, postText, shareProject, shareToTelegram, speakSample } from '../lib/share'
import { useBackOverride, useMainButton } from '../lib/useTelegramUi'
import { Button, Chip, Modal } from '../components/ui'
import { VideoPreview } from '../components/VideoPreview'
import { SceneArt } from '../components/SceneArt'

const STEP_NAMES = ["G'oya", 'Ssenariy', 'Personajlar', 'Ovoz va musiqa', 'Storyboard', 'Natija']
const LAST = STEP_NAMES.length - 1
const MIN_IDEA = 8
const MAX_SCENES = 12

function blankProject(idea: string): Project {
  return {
    id: uid(),
    title: 'Yangi loyiha',
    idea,
    type: 'Multfilm',
    style: '3D multfilm',
    format: '16:9',
    duration: 1,
    audience: 'Bolalar',
    language: "O'zbek",
    scriptMode: 'ai',
    ownScript: '',
    narrator: "Diktor yo'q",
    music: 'Quvnoq',
    subtitles: true,
    scenes: [],
    characters: [],
    anim: [],
    step: 0,
    status: 'draft',
    cost: 0,
    createdAt: Date.now(),
  }
}

const sig = (p: Pick<Project, 'idea' | 'type' | 'duration' | 'audience' | 'scriptMode' | 'ownScript' | 'worldId'>) =>
  `${p.scriptMode}|${p.scriptMode === 'own' ? p.ownScript.trim() : p.idea.trim()}|${p.type}|${p.duration}|${p.audience}|${p.worldId ?? ''}`

function Label({ children, htmlFor, hint }: { children: ReactNode; htmlFor?: string; hint?: string }) {
  return (
    <div className="mb-2.5 flex items-baseline justify-between gap-2">
      <label htmlFor={htmlFor} className="block text-sm font-semibold">
        {children}
      </label>
      {hint && <span className="text-xs text-muted">{hint}</span>}
    </div>
  )
}

const NARRATOR_VOICE: Record<Narrator, Voice> = {
  "Diktor yo'q": 'Erkak ovozi',
  'Ayol diktor': 'Ayol ovozi',
  'Erkak diktor': 'Erkak ovozi',
  'Bobo (ertakchi)': 'Qariya ovozi',
}

export function Wizard({ search }: { search: string }) {
  const { state, upsertProject, upsertWorld, startRender, spend, progressOf, statusOf, toast } = useStore()
  const params = useMemo(() => new URLSearchParams(search), [search])
  const loadId = params.get('id')
  const worldParam = params.get('world')
  const templateParam = params.get('template')
  const ideaParam = (params.get('idea') || '').slice(0, 500)

  const [p, setP] = useState<Project>(() => {
    const existing = loadId ? state.projects.find((x) => x.id === loadId) : undefined
    if (existing) return { ...existing }
    const base = blankProject(ideaParam)
    const t = templateById(templateParam)
    if (t)
      Object.assign(base, {
        idea: t.idea,
        type: t.type,
        style: t.style,
        format: t.format,
        // shablon tarifdan uzun bo'lsa — tarif chegarasiga moslanadi
        duration: Math.min(t.duration, planInfo(state.plan).maxDuration),
        audience: t.audience,
        narrator: t.narrator,
        music: t.music,
        templateId: t.id,
      })
    const w = worldParam ? state.worlds.find((x) => x.id === worldParam) : undefined
    if (w) {
      const episode = state.projects.filter((x) => x.worldId === w.id).length + 1
      Object.assign(base, {
        worldId: w.id,
        episode,
        style: w.style,
        audience: w.audience,
        narrator: w.narrator,
        music: w.music,
        characters: w.characters.map((c) => ({ ...c })),
        title: `${w.name} — ${episode}-qism`,
      })
    }
    return base
  })
  const saved = state.projects.find((x) => x.id === p.id)
  const world = p.worldId ? state.worlds.find((w) => w.id === p.worldId) : undefined
  const genSig = useRef<string | null>(p.scenes.length ? sig(p) : null)
  const [busy, setBusy] = useState<null | 'script' | 'chars'>(null)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState<string | null>(null)
  const [draft, setDraft] = useState<Scene | null>(null)
  const [fixing, setFixing] = useState<string | null>(null)
  const [fixText, setFixText] = useState('')
  const [lockModal, setLockModal] = useState(false)
  const [lowCredits, setLowCredits] = useState(false)
  const [worldModal, setWorldModal] = useState(false)
  const [worldName, setWorldName] = useState('')
  const [postSeed, setPostSeed] = useState(0)
  const [quality, setQuality] = useState<'720p' | '1080p' | '4K'>('1080p')
  const seed = useRef(0)
  const tg = isTelegram()
  const plan = planInfo(state.plan)

  useEffect(() => {
    if (loadId && !state.projects.some((x) => x.id === loadId)) toast('Loyiha topilmadi — yangisi ochildi', 'error')
    if (worldParam && !state.worlds.some((w) => w.id === worldParam)) toast('Olam topilmadi', 'error')
    // faqat birinchi ochilishda
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Saqlangan loyihadagi holat o'zgarishlari (render tugashi)
  useEffect(() => {
    if (saved && saved.status !== 'draft' && (saved.status !== p.status || saved.step !== p.step))
      setP((cur) => ({ ...cur, status: saved.status, step: saved.step, cost: saved.cost, startedAt: saved.startedAt, renderMs: saved.renderMs }))
  }, [saved, p.status, p.step])

  // Qoralamani avtomatik saqlash (ssenariy yaratilgandan keyin)
  useEffect(() => {
    if (p.status === 'draft' && p.scenes.length > 0) upsertProject(p)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p])

  const update = (patch: Partial<Project>) => setP((cur) => ({ ...cur, ...patch }))
  const step = p.step
  const cost = totalCost(p.duration, p.anim)
  const live = saved ?? p
  const progress = progressOf(live)
  const status = statusOf(live)
  const initials = p.characters.map((c) => c.name.charAt(0).toUpperCase()).filter(Boolean)
  const estN = p.scenes.length || sceneCount(p.duration)

  async function generate(kind: 'all' | 'script' | 'chars') {
    setBusy(kind === 'chars' ? 'chars' : 'script')
    await new Promise((r) => setTimeout(r, 700))
    seed.current += 1
    const s = seed.current
    setP((cur) => {
      const keepChars = !!cur.worldId || (kind === 'script' && cur.characters.length > 0)
      const fresh = generateCharacters(cur.idea || cur.ownScript, cur.audience, s)
      const characters =
        kind === 'chars'
          ? cur.characters.map((c, i) => ({ ...c, look: c.look + 1 + i, desc: cur.worldId ? c.desc : (fresh[i]?.desc ?? c.desc) }))
          : keepChars
            ? cur.characters
            : fresh
      if (kind === 'chars') return { ...cur, characters }
      const scenes =
        cur.scriptMode === 'own' ? parseScript(cur.ownScript, MAX_SCENES) : generateScript(cur.idea, cur.type, cur.duration, characters, s)
      // bepul tarifda standart — tejamkor rejim (30 kreditga sig'adi)
      const anim = animFor(state.plan === 'free' ? 'hybrid' : 'mixed', scenes.length)
      const title =
        cur.worldId && cur.episode
          ? cur.title
          : kind === 'all' || cur.title === 'Yangi loyiha'
            ? titleFrom(cur.scriptMode === 'own' ? cur.ownScript : cur.idea, characters[0]?.name ?? 'Ali', cur.type)
            : cur.title
      return { ...cur, characters, scenes, anim, title: title.slice(0, 80) }
    })
    if (kind !== 'chars') genSig.current = sig(p)
    setBusy(null)
    haptic('success')
  }

  async function next() {
    setError('')
    if (step === 0) {
      if (p.scriptMode === 'ai' && p.idea.trim().length < MIN_IDEA) {
        setError(`G'oyani batafsilroq yozing (kamida ${MIN_IDEA} ta belgi).`)
        haptic('error')
        return
      }
      if (p.scriptMode === 'own' && parseScript(p.ownScript).length < 2) {
        setError("Ssenariyda kamida 2 ta sahna bo'lsin (sahnalarni bo'sh qator bilan ajrating).")
        haptic('error')
        return
      }
      if (p.duration > plan.maxDuration) {
        setLockModal(true)
        return
      }
      if (genSig.current !== sig(p) || !p.scenes.length) await generate('all')
      update({ step: 1 })
      return
    }
    if (step === 1) {
      if (editing || fixing) {
        setError('Avval tahrirlanayotgan sahnani saqlang yoki bekor qiling.')
        return
      }
      if (p.scenes.length < 2) {
        setError("Kamida 2 ta sahna bo'lishi kerak.")
        return
      }
    }
    if (step === 2 && !p.characters.length) {
      setError("Kamida bitta personaj qo'shing.")
      return
    }
    if (step === 4) {
      if (state.credits < cost) {
        setLowCredits(true)
        haptic('warning')
        return
      }
      upsertProject({ ...p, step: 4 })
      if (!startRender(p.id, cost, p.title)) {
        setLowCredits(true)
        return
      }
      update({ step: 5, status: 'processing', cost, startedAt: Date.now() })
      haptic('success')
      window.scrollTo({ top: 0 })
      return
    }
    update({ step: Math.min(LAST, step + 1) })
    window.scrollTo({ top: 0 })
  }

  function back() {
    setError('')
    if (step > 0 && step < LAST) {
      update({ step: step - 1 })
      window.scrollTo({ top: 0 })
      return true
    }
    return false
  }
  useBackOverride(back, step > 0 && step < LAST)

  const primaryText = busy ? 'Tayyorlanmoqda...' : step === 4 ? `Videoni yaratish · ${cost} kredit` : step === 0 ? 'Ssenariy yaratish' : 'Davom etish'
  useMainButton({ text: primaryText, onClick: () => void next(), visible: tg && step < LAST, enabled: !busy })

  function moveScene(i: number, d: number) {
    const j = i + d
    if (j < 0 || j >= p.scenes.length) return
    haptic('select')
    const scenes = [...p.scenes]
    const anim = [...p.anim]
    ;[scenes[i], scenes[j]] = [scenes[j], scenes[i]]
    ;[anim[i], anim[j]] = [anim[j], anim[i]]
    update({ scenes, anim })
  }

  function removeScene(i: number) {
    if (p.scenes.length <= 2) {
      toast("Kamida 2 ta sahna qolishi kerak", 'error')
      return
    }
    update({ scenes: p.scenes.filter((_, k) => k !== i), anim: p.anim.filter((_, k) => k !== i) })
    toast("Sahna o'chirildi", 'success')
  }

  function addScene() {
    if (p.scenes.length >= MAX_SCENES) {
      toast(`Ko'pi bilan ${MAX_SCENES} ta sahna`, 'error')
      return
    }
    const s = newScene(p.scenes.length)
    update({ scenes: [...p.scenes, s], anim: [...p.anim, false] })
    setEditing(s.id)
    setDraft({ ...s, action: '' })
  }

  function saveScene() {
    if (!draft) return
    if (!draft.action.trim()) {
      setError("Sahna tavsifi bo'sh bo'lmasin.")
      return
    }
    update({ scenes: p.scenes.map((s) => (s.id === draft.id ? { ...draft, place: draft.place.trim() || s.place, action: draft.action.trim(), line: draft.line.trim() } : s)) })
    setEditing(null)
    setDraft(null)
    setError('')
    toast('Sahna saqlandi', 'success')
  }

  function applyFix(id: string) {
    if (!fixText.trim()) {
      setError('Nimani o\'zgartirish kerakligini yozing.')
      return
    }
    update({ scenes: p.scenes.map((s) => (s.id === id ? reviseScene(s, fixText) : s)) })
    setFixing(null)
    setFixText('')
    setError('')
    toast('AI sahnani yangiladi', 'success')
  }

  function regenImage(i: number) {
    const s = p.scenes[i]
    const free = s.regens === 0
    if (!free && !spend(REGEN_COST, `Sahna rasmi qayta yaratildi: ${p.title}`)) {
      setLowCredits(true)
      return
    }
    haptic('tap')
    update({ scenes: p.scenes.map((x, k) => (k === i ? { ...x, look: x.look + 7, regens: x.regens + 1 } : x)) })
    toast(free ? 'Rasm bepul qayta yaratildi' : `Rasm qayta yaratildi (−${REGEN_COST} kredit)`, 'success')
  }

  function setMode(mode: 'hybrid' | 'mixed' | 'full') {
    haptic('select')
    update({ anim: animFor(mode, p.scenes.length) })
  }

  function updateChar(id: string, patch: Partial<Character>) {
    update({ characters: p.characters.map((c) => (c.id === id ? { ...c, ...patch } : c)) })
  }

  function saveWorld() {
    const name = worldName.trim()
    if (!name) return
    const w: World = {
      id: world?.id ?? uid(),
      name: name.slice(0, 60),
      style: p.style,
      audience: p.audience,
      narrator: p.narrator,
      music: p.music,
      characters: p.characters.map((c) => ({ ...c })),
      createdAt: world?.createdAt ?? Date.now(),
    }
    upsertWorld(w)
    update({ worldId: w.id, episode: p.episode ?? 1 })
    setWorldModal(false)
    toast(world ? 'Olam yangilandi' : `«${w.name}» olami saqlandi — keyingi epizodlar shundan`, 'success')
  }

  const mode = modeOf(p.anim)

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-8">
      <div className="flex items-start justify-between gap-4 mb-5">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight truncate">{step === 0 ? 'Yangi video' : p.title}</h1>
          <p className="text-muted text-sm mt-1">
            {step === LAST ? (status === 'ready' ? 'Videongiz tayyor' : 'Videongiz tayyorlanmoqda') : "Har bir qadamda natijani ko'rib, o'zgartirishingiz mumkin"}
          </p>
        </div>
        {p.status === 'draft' && p.scenes.length > 0 && (
          <span className="shrink-0 hidden sm:inline-flex items-center gap-1.5 text-xs text-muted bg-sunken px-2.5 py-1 rounded-full">
            <Save size={13} aria-hidden /> Avtomatik saqlandi
          </span>
        )}
      </div>

      {/* Qadamlar */}
      <ol className="flex items-center gap-2 mb-6 overflow-x-auto no-scrollbar pb-1" aria-label="Qadamlar">
        {STEP_NAMES.map((n, i) => (
          <li key={n} className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => i < step && step < LAST && update({ step: i })}
              disabled={!(i < step && step < LAST)}
              className="flex items-center gap-2 disabled:cursor-default"
              aria-label={`${i + 1}-qadam: ${n}`}
              aria-current={i === step ? 'step' : undefined}
            >
              <span
                className={`w-8 h-8 rounded-full grid place-items-center text-sm font-semibold transition ${
                  i < step ? 'bg-emerald-500 text-white' : i === step ? 'bg-brand-600 text-white ring-4 ring-brand-100' : 'bg-sunken text-faint'
                }`}
              >
                {i < step ? <Check size={16} aria-hidden /> : i + 1}
              </span>
              <span className={`text-sm font-medium ${i === step ? 'inline' : 'hidden xl:inline text-muted'}`}>{n}</span>
            </button>
            {i < LAST && <span className={`w-4 sm:w-8 h-0.5 rounded ${i < step ? 'bg-emerald-400' : 'bg-line'}`} aria-hidden />}
          </li>
        ))}
      </ol>

      <div className="bg-surface border border-line rounded-2xl p-4 sm:p-7 shadow-sm">
        {/* 1 — G'oya */}
        {step === 0 && (
          <div className="grid lg:grid-cols-[1fr_300px] gap-7">
            <div className="space-y-7">
              {(world || p.templateId) && (
                <div className="flex flex-wrap gap-2">
                  {world && (
                    <span className="inline-flex items-center gap-2 text-sm bg-brand-50 text-brand-700 border border-brand-100 rounded-xl px-3 py-2" data-testid="world-banner">
                      <Globe2 size={16} aria-hidden /> Olam: <b>{world.name}</b> · {p.episode}-qism
                      <button type="button" className="ml-1 opacity-70 hover:opacity-100" aria-label="Olamdan chiqish" onClick={() => update({ worldId: undefined, episode: undefined, characters: [], title: 'Yangi loyiha' })}>
                        <X size={14} />
                      </button>
                    </span>
                  )}
                  {p.templateId && (
                    <span className="inline-flex items-center gap-2 text-sm bg-amber-500/10 border border-amber-500/30 rounded-xl px-3 py-2">
                      <LayoutGrid size={16} aria-hidden /> Shablon: <b>{templateById(p.templateId)?.title}</b>
                    </span>
                  )}
                </div>
              )}

              <div>
                <div className="grid grid-cols-2 gap-1 bg-sunken rounded-xl p-1 text-sm font-semibold mb-4" role="radiogroup" aria-label="Ssenariy manbasi">
                  {[
                    { id: 'ai', label: "G'oyadan", icon: Sparkles },
                    { id: 'own', label: "O'z ssenariyim", icon: FileText },
                  ].map((m) => (
                    <button
                      type="button"
                      role="radio"
                      key={m.id}
                      aria-checked={p.scriptMode === m.id}
                      onClick={() => {
                        haptic('select')
                        update({ scriptMode: m.id as 'ai' | 'own' })
                      }}
                      className={`py-2.5 rounded-lg flex items-center justify-center gap-1.5 ${p.scriptMode === m.id ? 'bg-surface shadow-sm text-brand-700' : 'text-muted'}`}
                    >
                      <m.icon size={15} aria-hidden /> {m.label}
                    </button>
                  ))}
                </div>
                {p.scriptMode === 'ai' ? (
                  <>
                    <Label htmlFor="idea">Video nima haqida bo'lsin?</Label>
                    <textarea
                      id="idea"
                      value={p.idea}
                      maxLength={1000}
                      onChange={(e) => update({ idea: e.target.value })}
                      rows={4}
                      placeholder="Masalan: Ali ismli bola va uning mushukchasi haqida halol mehnat haqida ertak"
                      className="w-full rounded-xl border border-line bg-bg p-4 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-50 resize-none"
                    />
                    <div className="mt-1.5 flex items-center justify-between text-xs text-muted gap-2">
                      <button
                        type="button"
                        className="text-brand-600 font-semibold inline-flex items-center gap-1.5 text-sm"
                        onClick={() => {
                          haptic('tap')
                          const base = p.idea.trim() || "do'stlik haqida ertak"
                          if (/sarguzasht/i.test(base)) {
                            toast("G'oya allaqachon boyitilgan", 'info')
                            return
                          }
                          update({ idea: `${base.replace(/[.!]+$/, '')}. Qiziqarli sarguzasht, kulgili lahzalar va oxirida foydali saboq bilan.`.slice(0, 1000) })
                          toast("G'oya boyitildi", 'success')
                        }}
                      >
                        <Sparkles size={14} aria-hidden /> G'oyani AI bilan boyitish
                      </button>
                      <button type="button" className="text-muted hover:text-ink inline-flex items-center gap-1 text-sm" onClick={() => navigate('/templates')}>
                        <LayoutGrid size={14} aria-hidden /> Shablondan tanlash
                      </button>
                      <span>{p.idea.length}/1000</span>
                    </div>
                  </>
                ) : (
                  <>
                    <Label htmlFor="own-script" hint="Sahnalarni bo'sh qator bilan ajrating">
                      Ssenariyingiz
                    </Label>
                    <textarea
                      id="own-script"
                      value={p.ownScript}
                      maxLength={6000}
                      onChange={(e) => update({ ownScript: e.target.value })}
                      rows={8}
                      placeholder={'SAHNA 1. Hovli, tong\nAli uyg\'onib, buvisiga yordam beradi.\nAli: Buvijon, men yordam beraymi?\n\nSAHNA 2. Bog\'\nAli va mushukcha olma terishadi.'}
                      className="w-full rounded-xl border border-line bg-bg p-4 outline-none focus:border-brand-600 focus:ring-4 focus:ring-brand-50 resize-y font-mono text-sm"
                    />
                    <p className="mt-1.5 text-xs text-muted">{parseScript(p.ownScript).length} ta sahna aniqlandi · {p.ownScript.length}/6000</p>
                  </>
                )}
              </div>

              <div>
                <Label>Video turi</Label>
                <div className="flex flex-wrap gap-2">
                  {VIDEO_TYPES.map((t) => (
                    <Chip key={t} active={p.type === t} onClick={() => update({ type: t })}>
                      {t}
                    </Chip>
                  ))}
                </div>
              </div>

              <div>
                <Label hint={world ? 'Olam uslubi' : undefined}>Uslub</Label>
                <div className="grid grid-cols-3 sm:grid-cols-6 gap-2.5" role="radiogroup" aria-label="Uslub">
                  {STYLES.map((s, i) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={p.style === s}
                      key={s}
                      onClick={() => {
                        haptic('select')
                        update({ style: s })
                      }}
                      className={`rounded-xl overflow-hidden border-2 text-left transition ${p.style === s ? 'border-brand-600' : 'border-transparent hover:border-line'}`}
                    >
                      <div className="relative">
                        <SceneArt seed={i * 2 + 1} className="aspect-[4/3]" />
                        {p.style === s && (
                          <span className="absolute top-1.5 right-1.5 w-5 h-5 rounded-full bg-brand-600 text-white grid place-items-center">
                            <Check size={12} aria-hidden />
                          </span>
                        )}
                      </div>
                      <p className="text-xs font-medium px-2 py-1.5 bg-sunken truncate">{s}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <Label>Format</Label>
                <div className="grid grid-cols-3 gap-2.5" role="radiogroup" aria-label="Format">
                  {FORMATS.map((f) => (
                    <button
                      type="button"
                      role="radio"
                      aria-checked={p.format === f.id}
                      key={f.id}
                      onClick={() => {
                        haptic('select')
                        update({ format: f.id })
                      }}
                      className={`h-24 rounded-xl border flex flex-col items-center justify-center gap-1.5 transition ${
                        p.format === f.id ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-line hover:bg-sunken'
                      }`}
                    >
                      <span className={`rounded-[4px] border-2 ${p.format === f.id ? 'border-brand-600' : 'border-faint'}`} style={{ width: f.w, height: f.h }} />
                      <span className="text-sm font-bold">{f.label}</span>
                      <span className="text-[11px] text-muted">{f.sub}</span>
                    </button>
                  ))}
                </div>
              </div>

              <div className="grid sm:grid-cols-3 gap-6">
                <div className="sm:col-span-3">
                  <Label hint={`Tarifingizda: ${plan.maxDuration} daqiqagacha`}>Davomiyligi</Label>
                  <div className="flex flex-wrap gap-2">
                    {DURATIONS.map((d) => {
                      const locked = d > plan.maxDuration
                      return (
                        <Chip key={d} active={p.duration === d} title={locked ? 'Yuqori tarifda' : undefined} onClick={() => (locked ? setLockModal(true) : update({ duration: d }))}>
                          {locked && <Lock size={12} aria-label="Yopiq" />}
                          {d} daq
                        </Chip>
                      )
                    })}
                  </div>
                </div>
                <div>
                  <Label>Tomoshabin</Label>
                  <div className="flex flex-wrap gap-2">
                    {AUDIENCES.map((a) => (
                      <Chip key={a} active={p.audience === a} onClick={() => update({ audience: a })}>
                        {a}
                      </Chip>
                    ))}
                  </div>
                </div>
                <div className="sm:col-span-2">
                  <Label>Til</Label>
                  <div className="flex flex-wrap gap-2">
                    {LANGUAGES.map((l) => (
                      <Chip key={l} active={p.language === l} onClick={() => update({ language: l })}>
                        {l}
                      </Chip>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <aside className="lg:sticky lg:top-24 h-fit rounded-2xl bg-amber-500/10 border border-amber-500/30 p-5" data-testid="estimate-box">
              <p className="text-sm font-semibold text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <Coins size={16} aria-hidden /> Aniq narx — oldindan
              </p>
              <ul className="mt-3 space-y-2">
                {MODES.map((m) => {
                  const c = totalCost(p.duration, animFor(m.id, estN))
                  return (
                    <li key={m.id} className="flex items-baseline justify-between gap-2 text-sm">
                      <span>{m.name}</span>
                      <span className="font-bold tabular-nums" data-testid={`estimate-${m.id}`}>
                        {c} kr <span className="font-normal text-muted">· {fmt(c * SOM_PER_CREDIT)} so'm</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
              <div className="mt-4 pt-4 border-t border-amber-500/30 text-sm text-muted space-y-1.5">
                <p className="flex items-center gap-2">
                  <Clock size={14} aria-hidden /> Tayyorlanish: ~{p.duration * 6} daqiqa
                </p>
                <p className="flex items-center gap-2">
                  <Coins size={14} aria-hidden /> Balansingiz: {state.credits} kredit
                </p>
                <p className="flex items-start gap-2">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-600" aria-hidden /> Pul faqat storyboard tasdiqlangach yechiladi
                </p>
              </div>
            </aside>
          </div>
        )}

        {/* 2 — Ssenariy */}
        {step === 1 && (
          <div>
            <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
              <div className="flex-1 min-w-[220px]">
                <Label htmlFor="title">Video nomi</Label>
                <input
                  id="title"
                  value={p.title}
                  maxLength={80}
                  onChange={(e) => update({ title: e.target.value })}
                  onBlur={() => !p.title.trim() && update({ title: 'Nomsiz loyiha' })}
                  className="w-full rounded-xl border border-line bg-bg px-4 py-2.5 font-semibold outline-none focus:border-brand-600"
                />
                <p className="text-sm text-muted mt-1.5">
                  {p.scenes.length} ta sahna · ~{p.duration} daqiqa · {p.language} tilida
                </p>
              </div>
              <div className="flex gap-2">
                {p.scriptMode === 'ai' && (
                  <Button variant="secondary" size="sm" disabled={!!busy || !!editing} onClick={() => void generate('script')}>
                    {busy === 'script' ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <RefreshCw size={15} aria-hidden />} Qayta yozish
                  </Button>
                )}
                <Button variant="secondary" size="sm" disabled={!!editing} onClick={addScene}>
                  <Plus size={15} aria-hidden /> Sahna qo'shish
                </Button>
              </div>
            </div>
            <div className="space-y-3">
              {p.scenes.map((s, i) => (
                <div key={s.id} className="rounded-xl border border-line p-4 sm:p-5" data-testid="scene-card">
                  {editing === s.id && draft ? (
                    <div className="space-y-2.5">
                      <p className="text-xs font-bold uppercase tracking-wide text-brand-600">Sahna {i + 1} — tahrirlash</p>
                      <input aria-label="Joy va vaqt" value={draft.place} maxLength={120} onChange={(e) => setDraft({ ...draft, place: e.target.value })} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-brand-600" />
                      <textarea aria-label="Sahna tavsifi" value={draft.action} maxLength={500} rows={2} onChange={(e) => setDraft({ ...draft, action: e.target.value })} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-brand-600 resize-none" />
                      <input aria-label="Dialog" placeholder="Ism: gap" value={draft.line} maxLength={300} onChange={(e) => setDraft({ ...draft, line: e.target.value })} className="w-full rounded-lg border border-line bg-bg px-3 py-2 text-sm outline-none focus:border-brand-600" />
                      <div className="flex gap-2 justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            if (s.action === 'Sahna tavsifini yozing.' && !draft.action.trim()) update({ scenes: p.scenes.filter((x) => x.id !== s.id), anim: p.anim.filter((_, k) => k !== i) })
                            setEditing(null)
                            setDraft(null)
                            setError('')
                          }}
                        >
                          <X size={15} aria-hidden /> Bekor
                        </Button>
                        <Button size="sm" onClick={saveScene}>
                          <Check size={15} aria-hidden /> Saqlash
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <>
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold uppercase tracking-wide text-brand-600 min-w-0 truncate">
                          Sahna {i + 1} · <span className="text-muted normal-case font-medium tracking-normal">{s.place}</span>
                        </p>
                        <div className="flex items-center shrink-0 -mr-1">
                          <button type="button" disabled={i === 0} onClick={() => moveScene(i, -1)} className="w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-ink hover:bg-sunken disabled:opacity-30" aria-label={`Sahna ${i + 1}ni yuqoriga`}>
                            <ArrowUp size={15} />
                          </button>
                          <button type="button" disabled={i === p.scenes.length - 1} onClick={() => moveScene(i, 1)} className="w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-ink hover:bg-sunken disabled:opacity-30" aria-label={`Sahna ${i + 1}ni pastga`}>
                            <ArrowDown size={15} />
                          </button>
                          <button
                            type="button"
                            className="w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-brand-600 hover:bg-sunken"
                            aria-label={`Sahna ${i + 1}ni AI bilan tuzatish`}
                            onClick={() => {
                              haptic('tap')
                              setFixing(fixing === s.id ? null : s.id)
                              setFixText('')
                            }}
                          >
                            <Wand2 size={15} />
                          </button>
                          <button
                            type="button"
                            className="w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-ink hover:bg-sunken"
                            aria-label={`Sahna ${i + 1}ni tahrirlash`}
                            onClick={() => {
                              haptic('tap')
                              setEditing(s.id)
                              setDraft({ ...s })
                            }}
                          >
                            <PenLine size={15} />
                          </button>
                          <button type="button" onClick={() => removeScene(i)} className="w-8 h-8 grid place-items-center rounded-lg text-faint hover:text-rose-600 hover:bg-sunken" aria-label={`Sahna ${i + 1}ni o'chirish`}>
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                      <p className="mt-1.5">{s.action}</p>
                      {s.line && <p className="mt-2 text-sm bg-sunken rounded-lg px-3 py-2 text-muted italic">{s.line}</p>}
                      {fixing === s.id && (
                        <form
                          className="mt-3 flex gap-2"
                          onSubmit={(e) => {
                            e.preventDefault()
                            applyFix(s.id)
                          }}
                        >
                          <input
                            autoFocus
                            aria-label="AI uchun ko'rsatma"
                            value={fixText}
                            maxLength={200}
                            onChange={(e) => setFixText(e.target.value)}
                            placeholder="Masalan: Ali kulib, mushukchani quchoqlasin"
                            className="flex-1 min-w-0 rounded-lg border border-brand-200 bg-brand-50/40 px-3 py-2 text-sm outline-none focus:border-brand-600"
                          />
                          <Button type="submit" size="sm">
                            <Wand2 size={14} aria-hidden /> Tuzatish
                          </Button>
                        </form>
                      )}
                    </>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 3 — Personajlar */}
        {step === 2 && (
          <div>
            <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">Personajlar</h2>
                <p className="text-sm text-muted flex items-center gap-1.5 mt-1">
                  <Info size={14} aria-hidden /> Personaj butun video — va olamdagi barcha epizodlar davomida bir xil ko'rinadi
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                <Button variant="secondary" size="sm" disabled={!!busy} onClick={() => void generate('chars')}>
                  {busy === 'chars' ? <Loader2 size={15} className="animate-spin" aria-hidden /> : <RefreshCw size={15} aria-hidden />} Ko'rinishlarni yangilash
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  disabled={p.characters.length >= 5}
                  onClick={() =>
                    update({ characters: [...p.characters, { id: uid(), name: `Qahramon ${p.characters.length + 1}`, desc: 'Yangi personaj', voice: 'Erkak ovozi', look: p.characters.length * 3 }] })
                  }
                >
                  <UserPlus size={15} aria-hidden /> Personaj qo'shish
                </Button>
                <Button
                  size="sm"
                  onClick={() => {
                    if (!world && state.worlds.length >= maxWorlds(state.plan)) {
                      toast(`Tarifingizda ${maxWorlds(state.plan)} ta olam. Yuqori tarifga o'ting.`, 'error')
                      return
                    }
                    setWorldName(world?.name ?? p.title)
                    setWorldModal(true)
                  }}
                >
                  <Globe2 size={15} aria-hidden /> {world ? 'Olamni yangilash' : 'Olam sifatida saqlash'}
                </Button>
              </div>
            </div>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {p.characters.map((c, idx) => (
                <div key={c.id} className="rounded-2xl border border-line overflow-hidden" data-testid="character-card">
                  <div className={`relative aspect-[16/9] sm:aspect-[4/3] bg-gradient-to-br ${gradient(c.look)} grid place-items-center transition-colors`}>
                    <span className="w-20 h-20 rounded-full bg-white/75 grid place-items-center text-4xl font-extrabold text-stone-700">{c.name.charAt(0) || '?'}</span>
                    {p.characters.length > 1 && (
                      <button
                        type="button"
                        onClick={() => update({ characters: p.characters.filter((x) => x.id !== c.id) })}
                        className="absolute top-2 right-2 w-8 h-8 rounded-full bg-white/85 text-stone-600 grid place-items-center hover:text-rose-600"
                        aria-label={`${c.name}ni olib tashlash`}
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                  <div className="p-4">
                    <input
                      aria-label="Personaj ismi"
                      value={c.name}
                      maxLength={40}
                      onChange={(e) => updateChar(c.id, { name: e.target.value })}
                      onBlur={() => !c.name.trim() && updateChar(c.id, { name: `Qahramon ${idx + 1}` })}
                      className="w-full font-semibold bg-transparent outline-none border-b border-transparent focus:border-brand-600"
                    />
                    <input
                      aria-label="Personaj tavsifi"
                      value={c.desc}
                      maxLength={200}
                      onChange={(e) => updateChar(c.id, { desc: e.target.value })}
                      className="w-full text-sm text-muted mt-0.5 bg-transparent outline-none border-b border-transparent focus:border-brand-600"
                    />
                    <div className="mt-3 flex items-center gap-2">
                      <select
                        aria-label={`${c.name} ovozi`}
                        value={c.voice}
                        onChange={(e) => updateChar(c.id, { voice: e.target.value as Voice })}
                        className="flex-1 min-w-0 text-sm border border-line rounded-lg px-2.5 py-2 bg-surface"
                      >
                        {VOICES.map((v) => (
                          <option key={v}>{v}</option>
                        ))}
                      </select>
                      <button
                        type="button"
                        className="w-9 h-9 rounded-lg bg-brand-50 text-brand-600 grid place-items-center shrink-0"
                        aria-label={`${c.name} ovozini eshitish`}
                        onClick={() => {
                          haptic('tap')
                          const line = p.scenes.find((s) => s.line.startsWith(c.name))?.line.split(':').slice(1).join(':').trim() || `Assalomu alaykum! Men ${c.name}.`
                          if (!speakSample(c.voice, line)) toast('Bu qurilmada ovoz namunasi mavjud emas', 'error')
                          else toast(`${c.voice}: namuna ijro etilmoqda`, 'info')
                        }}
                      >
                        <Volume2 size={16} />
                      </button>
                    </div>
                    <button
                      type="button"
                      className="mt-3 w-full text-sm font-medium border border-line rounded-lg py-2 flex items-center justify-center gap-1.5 hover:bg-sunken"
                      onClick={() => {
                        haptic('tap')
                        updateChar(c.id, { look: c.look + 1 })
                      }}
                    >
                      <RefreshCw size={14} aria-hidden /> Ko'rinishini o'zgartirish
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4 — Ovoz va musiqa */}
        {step === 3 && (
          <div className="grid lg:grid-cols-2 gap-8">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Mic size={20} aria-hidden /> Diktor
              </h2>
              <p className="text-sm text-muted mt-1">Sahnalar orasida hikoyani o'qiydigan ovoz</p>
              <div className="mt-4 grid grid-cols-2 gap-2.5" role="radiogroup" aria-label="Diktor">
                {NARRATORS.map((n) => (
                  <div key={n} className={`rounded-xl border flex items-center gap-2 pr-2 ${p.narrator === n ? 'border-brand-600 bg-brand-50' : 'border-line'}`}>
                    <button
                      type="button"
                      role="radio"
                      aria-checked={p.narrator === n}
                      onClick={() => {
                        haptic('select')
                        update({ narrator: n })
                      }}
                      className={`flex-1 text-left px-3.5 py-3 text-sm font-semibold ${p.narrator === n ? 'text-brand-700' : ''}`}
                    >
                      {n}
                    </button>
                    {n !== "Diktor yo'q" && (
                      <button
                        type="button"
                        aria-label={`${n} namunasini eshitish`}
                        className="w-8 h-8 rounded-lg text-brand-600 grid place-items-center hover:bg-surface shrink-0"
                        onClick={() => {
                          if (!speakSample(NARRATOR_VOICE[n], 'Bir bor ekan, bir yo\'q ekan...')) toast('Bu qurilmada ovoz namunasi mavjud emas', 'error')
                        }}
                      >
                        <Volume2 size={15} />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className="mt-6 flex items-center justify-between rounded-xl border border-line p-4">
                <div className="flex items-center gap-3">
                  <Captions size={20} className="text-brand-600" aria-hidden />
                  <div>
                    <p className="font-semibold text-sm">Subtitrlar</p>
                    <p className="text-xs text-muted">Dialoglar ekranda yoziladi ({p.language})</p>
                  </div>
                </div>
                <button
                  type="button"
                  role="switch"
                  aria-checked={p.subtitles}
                  aria-label="Subtitrlar"
                  onClick={() => {
                    haptic('select')
                    update({ subtitles: !p.subtitles })
                  }}
                  className={`w-12 h-7 rounded-full p-1 transition ${p.subtitles ? 'bg-brand-600' : 'bg-line'}`}
                >
                  <span className={`block w-5 h-5 rounded-full bg-white shadow transition ${p.subtitles ? 'translate-x-5' : ''}`} />
                </button>
              </div>
            </div>
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <Music2 size={20} aria-hidden /> Fon musiqasi
              </h2>
              <p className="text-sm text-muted mt-1">Mualliflik huquqidan xoli, tijoratda ishlatish mumkin</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {MUSICS.map((m) => (
                  <Chip key={m} active={p.music === m} onClick={() => update({ music: m })}>
                    {m}
                  </Chip>
                ))}
              </div>
              <div className="mt-6 rounded-xl bg-sunken p-4 text-sm text-muted space-y-1.5">
                <p className="flex items-center gap-2">
                  <Check size={15} className="text-emerald-600" aria-hidden /> Personaj ovozlari: {p.characters.map((c) => `${c.name} (${c.voice})`).join(', ')}
                </p>
                <p className="flex items-center gap-2">
                  <Check size={15} className="text-emerald-600" aria-hidden /> Ovoz effektlari avtomatik qo'shiladi
                </p>
              </div>
            </div>
          </div>
        )}

        {/* 5 — Storyboard */}
        {step === 4 && (
          <div>
            <div className="mb-5">
              <h2 className="text-xl font-bold">Storyboard</h2>
              <p className="text-sm text-muted mt-1">Kadrlarni ko'rib chiqing. Yoqmagan rasmni qayta yarating — har sahnada birinchisi bepul.</p>
            </div>
            <div className="grid sm:grid-cols-3 gap-2.5 mb-5" role="radiogroup" aria-label="Render rejimi">
              {MODES.map((m) => {
                const c = totalCost(p.duration, animFor(m.id, p.scenes.length))
                return (
                  <button
                    type="button"
                    role="radio"
                    aria-checked={mode === m.id}
                    key={m.id}
                    onClick={() => setMode(m.id)}
                    className={`text-left rounded-xl border p-3.5 transition ${mode === m.id ? 'border-brand-600 bg-brand-50' : 'border-line hover:bg-sunken'}`}
                  >
                    <p className={`font-semibold text-sm ${mode === m.id ? 'text-brand-700' : ''}`}>{m.name}</p>
                    <p className="text-xs text-muted mt-0.5">{m.desc}</p>
                    <p className="text-sm font-bold mt-2 tabular-nums">{c} kredit</p>
                  </button>
                )
              })}
            </div>
            <div className="grid sm:grid-cols-2 gap-3 sm:gap-4">
              {p.scenes.map((s, i) => (
                <div key={s.id} className="rounded-2xl border border-line overflow-hidden flex" data-testid="storyboard-card">
                  <div className="relative w-28 sm:w-36 shrink-0">
                    <SceneArt seed={s.look} className="absolute inset-0" />
                    <span className="absolute top-2 left-2 text-xs font-bold bg-white/85 text-stone-800 rounded-md px-1.5 py-0.5">{i + 1}</span>
                    <button
                      type="button"
                      onClick={() => regenImage(i)}
                      className="absolute bottom-2 left-2 right-2 text-[11px] font-semibold bg-white/90 text-stone-800 rounded-md py-1 flex items-center justify-center gap-1 hover:bg-white"
                      aria-label={`Sahna ${i + 1} rasmini qayta yaratish`}
                    >
                      <RefreshCw size={11} aria-hidden /> {s.regens === 0 ? 'Bepul' : `${REGEN_COST} kr`}
                    </button>
                  </div>
                  <div className="p-3 flex-1 min-w-0">
                    <p className="text-sm font-medium line-clamp-2">{s.action}</p>
                    <div className="mt-2 grid grid-cols-2 gap-1 bg-sunken rounded-lg p-1 text-xs font-medium" role="radiogroup" aria-label={`Sahna ${i + 1} turi`}>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={p.anim[i]}
                        onClick={() => {
                          haptic('select')
                          update({ anim: p.anim.map((v, k) => (k === i ? true : v)) })
                        }}
                        className={`py-1.5 rounded-md flex items-center justify-center gap-1 ${p.anim[i] ? 'bg-surface shadow-sm text-brand-700' : 'text-muted'}`}
                      >
                        <Film size={13} aria-hidden /> Video
                      </button>
                      <button
                        type="button"
                        role="radio"
                        aria-checked={!p.anim[i]}
                        onClick={() => {
                          haptic('select')
                          update({ anim: p.anim.map((v, k) => (k === i ? false : v)) })
                        }}
                        className={`py-1.5 rounded-md flex items-center justify-center gap-1 ${!p.anim[i] ? 'bg-surface shadow-sm text-emerald-600' : 'text-muted'}`}
                      >
                        <ImageIcon size={13} aria-hidden /> Rasm+harakat
                      </button>
                    </div>
                    <p className="mt-1.5 text-[11px] text-muted">{sceneCost(p.duration, p.scenes.length, p.anim[i])} kredit</p>
                  </div>
                </div>
              ))}
            </div>
            <div className={`mt-5 rounded-xl border px-4 py-3 text-sm ${state.credits >= cost ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-rose-500/10 border-rose-500/30'}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="flex items-center gap-2" data-testid="total-cost">
                  <Coins size={16} aria-hidden /> Jami: <b>{cost} kredit</b> ({fmt(cost * SOM_PER_CREDIT)} so'm) · balans: {state.credits}
                </span>
                <span className="flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400 font-medium">
                  <ShieldCheck size={15} aria-hidden /> Xato chiqqan sahna bepul qayta yaratiladi
                </span>
              </div>
            </div>
          </div>
        )}

        {/* 6 — Natija */}
        {step === LAST &&
          (status !== 'ready' ? (
            <div className="max-w-xl mx-auto text-center py-6" data-testid="render-progress">
              <span className="mx-auto w-14 h-14 rounded-2xl bg-brand-50 text-brand-600 grid place-items-center">
                <Sparkles className="animate-pulse" aria-hidden />
              </span>
              <h2 className="mt-4 text-xl font-bold">Videongiz tayyorlanmoqda</h2>
              <p className="text-sm text-muted mt-1">Sahifani yopsangiz ham bo'ladi — tayyor bo'lganda «Mening videolarim»da paydo bo'ladi</p>
              <div className="mt-6 h-3 rounded-full bg-sunken overflow-hidden" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
                <div className="h-full bg-brand-600 rounded-full transition-all" style={{ width: `${progress}%` }} />
              </div>
              <p className="mt-2 text-sm font-semibold">{progress}%</p>
              <ul className="mt-6 grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm text-left">
                {['Ssenariy', 'Personajlar', 'Kadrlar', 'Ovoz', 'Musiqa', 'Montaj'].map((s, i, arr) => {
                  const done = progress >= ((i + 1) / arr.length) * 100
                  const active = !done && progress >= (i / arr.length) * 100
                  return (
                    <li key={s} className={`flex items-center gap-2 rounded-lg border px-3 py-2 ${done ? 'border-emerald-500/30 bg-emerald-500/10' : active ? 'border-brand-200 bg-brand-50 text-brand-700' : 'border-line text-faint'}`}>
                      {done ? <Check size={15} className="text-emerald-600" aria-hidden /> : <span className={`w-2 h-2 rounded-full ${active ? 'bg-brand-600 animate-pulse' : 'bg-line'}`} />}
                      {s}
                    </li>
                  )
                })}
              </ul>
              <Button variant="secondary" className="mt-6" onClick={() => navigate('/videos')}>
                <FolderOpen size={16} aria-hidden /> Mening videolarimga o'tish
              </Button>
            </div>
          ) : (
            <div data-testid="render-done" className="grid lg:grid-cols-[1fr_340px] gap-6">
              <div>
                <VideoPreview scenes={p.scenes} title={p.title} format={p.format} initials={initials} watermark={state.plan === 'free'} />
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <p className="text-lg font-bold mr-auto flex items-center gap-2">
                    {p.title}
                    <span className="text-xs font-semibold bg-emerald-500/15 text-emerald-600 px-2 py-0.5 rounded-full">Tayyor</span>
                  </p>
                  <span className="text-sm text-muted">
                    {p.duration} daq · {p.format} · {p.style} · {p.cost} kredit
                  </span>
                </div>
              </div>
              <aside className="space-y-4">
                <div className="rounded-xl border border-line p-4">
                  <p className="text-sm font-semibold">Sifat</p>
                  <div className="mt-2 grid grid-cols-3 gap-1 bg-sunken rounded-lg p-1" role="radiogroup" aria-label="Sifat">
                    {(['720p', '1080p', '4K'] as const).map((q) => {
                      const locked = (q === '4K' && state.plan !== 'studio') || (q === '1080p' && state.plan === 'free')
                      return (
                        <button
                          type="button"
                          role="radio"
                          aria-checked={quality === q}
                          key={q}
                          onClick={() => (locked ? toast(`${q} — yuqori tarifda`, 'info') : setQuality(q))}
                          className={`py-1.5 rounded-md text-sm font-semibold flex items-center justify-center gap-1 ${quality === q && !locked ? 'bg-surface shadow-sm text-brand-700' : 'text-muted'}`}
                        >
                          {locked && <Lock size={11} aria-hidden />}
                          {q}
                        </button>
                      )
                    })}
                  </div>
                  <div className="mt-3 grid grid-cols-2 gap-2">
                    <Button
                      onClick={async () => {
                        const r = await exportScript(p)
                        toast(r === 'downloaded' ? 'Ssenariy yuklab olindi' : r === 'copied' ? 'Ssenariy nusxalandi' : "Yuklab bo'lmadi", r === 'failed' ? 'error' : 'success')
                      }}
                    >
                      <Download size={16} aria-hidden /> Ssenariy
                    </Button>
                    <Button variant="secondary" onClick={() => toast("MP4 yuklash AI render ulanganda ishlaydi (demo)", 'info')}>
                      <Film size={16} aria-hidden /> MP4
                    </Button>
                    <Button variant="secondary" onClick={() => shareToTelegram(p)}>
                      <Send size={16} aria-hidden /> Telegram
                    </Button>
                    <Button
                      variant="secondary"
                      onClick={async () => {
                        const r = await shareProject(p)
                        if (r === 'copied') toast('Havola nusxalandi', 'success')
                        if (r === 'failed') toast("Ulashib bo'lmadi", 'error')
                      }}
                    >
                      <Share2 size={16} aria-hidden /> Ulashish
                    </Button>
                  </div>
                </div>
                <div className="rounded-xl border border-line p-4" data-testid="post-text">
                  <div className="flex items-center justify-between">
                    <p className="text-sm font-semibold">Post matni (AI)</p>
                    <button type="button" className="text-xs font-semibold text-brand-600 inline-flex items-center gap-1" onClick={() => setPostSeed((s) => s + 1)}>
                      <RefreshCw size={12} aria-hidden /> Boshqasi
                    </button>
                  </div>
                  <p className="mt-2 text-sm leading-relaxed whitespace-pre-line">{postText(p, postSeed)}</p>
                  <Button
                    variant="secondary"
                    size="sm"
                    className="mt-3 w-full"
                    onClick={async () => toast((await copyText(postText(p, postSeed))) ? 'Matn nusxalandi' : "Nusxalab bo'lmadi", 'success')}
                  >
                    <Copy size={14} aria-hidden /> Matnni nusxalash
                  </Button>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {world && (
                    <Button onClick={() => navigate(`/create?world=${encodeURIComponent(world.id)}&n=${Date.now()}`)}>
                      <Globe2 size={16} aria-hidden /> Keyingi epizod
                    </Button>
                  )}
                  <Button variant="secondary" onClick={() => navigate('/videos')}>
                    <FolderOpen size={16} aria-hidden /> Mening videolarim
                  </Button>
                  <Button variant="secondary" onClick={() => navigate(`/create?new=${Date.now()}`)}>
                    <Plus size={16} aria-hidden /> Yangi video
                  </Button>
                </div>
              </aside>
            </div>
          ))}

        {error && (
          <p className="mt-5 text-sm text-rose-600 font-medium" role="alert">
            {error}
          </p>
        )}
      </div>

      {/* Pastki tugmalar */}
      {step < LAST && (
        <div className="sticky bottom-[calc(4rem+var(--safe-bottom))] md:bottom-0 z-20 mt-4 -mx-4 sm:mx-0 px-4 sm:px-0 py-3 bg-bg/95 backdrop-blur md:bg-transparent md:backdrop-blur-none flex items-center justify-between gap-3">
          <Button variant="secondary" disabled={step === 0 || !!busy} onClick={back}>
            <ChevronLeft size={16} aria-hidden /> Orqaga
          </Button>
          {!tg && (
            <Button disabled={!!busy} onClick={() => void next()} data-testid="wizard-next">
              {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : null}
              {primaryText}
              {!busy && <ChevronRight size={16} aria-hidden />}
            </Button>
          )}
        </div>
      )}

      <Modal open={lockModal} onClose={() => setLockModal(false)} title="Uzunroq videolar — yuqori tarifda">
        <p className="text-sm text-muted leading-relaxed">
          «{plan.name}» tarifida video {plan.maxDuration} daqiqagacha. «Ijodkor» — 5 daqiqagacha, «Studiya» — 15 daqiqagacha.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              update({ duration: Math.min(p.duration, plan.maxDuration) })
              setLockModal(false)
            }}
          >
            {plan.maxDuration} daqiqa qoldirish
          </Button>
          <Button
            onClick={() => {
              setLockModal(false)
              navigate('/pricing')
            }}
          >
            Tariflarni ko'rish
          </Button>
        </div>
      </Modal>

      <Modal open={lowCredits} onClose={() => setLowCredits(false)} title="Kredit yetarli emas">
        <p className="text-sm text-muted leading-relaxed">
          Kerak: <b className="text-ink">{step === 4 ? cost : REGEN_COST} kredit</b>, balansingizda <b className="text-ink">{state.credits}</b>. Kredit sotib oling yoki «Tejamkor» rejimga o'tib narxni kamaytiring.
        </p>
        <div className="mt-5 grid grid-cols-2 gap-2">
          <Button
            variant="secondary"
            onClick={() => {
              update({ anim: animFor('hybrid', p.scenes.length) })
              setLowCredits(false)
              toast("«Tejamkor» rejimga o'tkazildi", 'success')
            }}
          >
            Tejamkor rejim
          </Button>
          <Button
            onClick={() => {
              setLowCredits(false)
              upsertProject(p)
              navigate('/pricing')
            }}
          >
            Kredit olish
          </Button>
        </div>
      </Modal>

      <Modal open={worldModal} onClose={() => setWorldModal(false)} title={world ? 'Olamni yangilash' : 'Olam sifatida saqlash'}>
        <p className="text-sm text-muted">Personajlar, uslub, diktor va musiqa saqlanadi. Keyingi epizodlarni bir tugma bilan yaratasiz.</p>
        <form
          className="mt-4"
          onSubmit={(e) => {
            e.preventDefault()
            saveWorld()
          }}
        >
          <label htmlFor="world-name" className="text-sm font-semibold">
            Olam nomi
          </label>
          <input
            id="world-name"
            autoFocus
            value={worldName}
            maxLength={60}
            onChange={(e) => setWorldName(e.target.value)}
            className="mt-1.5 w-full rounded-xl border border-line bg-bg px-4 py-3 outline-none focus:border-brand-600"
          />
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Button variant="secondary" onClick={() => setWorldModal(false)}>
              Bekor qilish
            </Button>
            <Button type="submit" disabled={!worldName.trim()}>
              <Save size={15} aria-hidden /> Saqlash
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  )
}
