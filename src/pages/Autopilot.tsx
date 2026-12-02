import { useMemo, useState } from 'react'
import {
  Bot, Check, ChevronDown, Clock, Copy, Download, Film, Lock, Pause, Play, PenLine, Plus, RefreshCw, Rocket, Settings2,
  ShieldCheck, Sparkles, Trash2, TrendingUp, Wand2, AlertTriangle, Link2, Calendar,
} from 'lucide-react'
import { useStore } from '../lib/store'
import { navigate } from '../lib/router'
import { haptic } from '../lib/telegram'
import { fmt, fmtDate, downloadText, scriptToText } from '../lib/format'
import { copyText } from '../lib/share'
import { generateCharacters, uid } from '../lib/scriptGen'
import { planInfo } from '../lib/pricing'
import {
  AUTO_LENGTHS, AUTO_LIMITS, AUTO_PER_MONTH, MONETIZATION, NICHES, PLATFORMS, PUBLISH_TIMES,
  defaultAutoConfig, longScript, monthKey, nicheById, planTitles, platformName, platformText, scheduleDates,
} from '../lib/autopilot'
import { NARRATORS, STYLES, LANGUAGES, type AutoConfig, type Platform, type Project } from '../lib/types'
import { Button, Chip, ConfirmDialog, Modal } from '../components/ui'
import { SceneArt } from '../components/SceneArt'
import { VideoPreview } from '../components/VideoPreview'

/** localStorage'ni tejash uchun har bir videoda ko'rib chiqish uchun shuncha sahna saqlanadi; to'liq ssenariy so'ralganda qayta tuziladi */
const PREVIEW_SCENES = 24

const lenLabel = (m: number) => (m >= 60 ? `${m / 60 === Math.floor(m / 60) ? m / 60 : (m / 60).toFixed(1)} soat` : `${m} daq`)
const tc = (sec: number) => {
  const h = Math.floor(sec / 3600)
  const m = Math.floor((sec % 3600) / 60)
  const s = Math.floor(sec % 60)
  const mm = String(m).padStart(2, '0')
  const ss = String(s).padStart(2, '0')
  return h ? `${h}:${mm}:${ss}` : `${mm}:${ss}`
}

/** YouTube boblari: 00:00 dan boshlanadi */
export function chapterLines(chapters: string[], minutes: number) {
  const total = minutes * 60
  return chapters.map((c, i) => `${tc(Math.floor((i / chapters.length) * total))} ${c}`)
}

export function Autopilot() {
  const { state, statusOf, progressOf, setAutopilot, launchAutopilot, pauseAutopilot, resumeAutopilot, removeProject, toast } = useStore()
  const autoProjects = useMemo(
    () => state.projects.filter((p) => p.auto).sort((a, b) => (a.plannedAt ?? a.createdAt) - (b.plannedAt ?? b.createdAt)),
    [state.projects],
  )
  const [editing, setEditing] = useState(() => !state.autopilot || !state.projects.some((p) => p.auto))
  const [cfg, setCfg] = useState<AutoConfig>(() => {
    const c = state.autopilot ?? defaultAutoConfig()
    const max = AUTO_LIMITS[state.plan].maxLen
    return c.length > max ? { ...c, length: AUTO_LENGTHS.filter((m) => m <= max).pop() ?? 5 } : c
  })
  const [titles, setTitles] = useState<string[] | null>(null)
  const [seed, setSeed] = useState(0)
  const [upsell, setUpsell] = useState<string | null>(null)
  const [viewing, setViewing] = useState<string | null>(null)
  const [connecting, setConnecting] = useState<Platform | null>(null)
  const [deleting, setDeleting] = useState<Project | null>(null)

  const limits = AUTO_LIMITS[state.plan]
  const usage = state.usage.month === monthKey() ? state.usage : { videos: 0, minutes: 0 }
  const leftVideos = Math.max(0, limits.videos - usage.videos)
  const leftMinutes = Math.max(0, limits.minutes - usage.minutes)
  const niche = nicheById(cfg.niche) ?? NICHES[0]
  const plan = planInfo(state.plan)
  const isAutoPlan = state.plan === 'auto' || state.plan === 'automax'

  const update = (patch: Partial<AutoConfig>) => {
    setCfg((c) => ({ ...c, ...patch }))
    setTitles(null)
  }

  function pickNiche(id: string) {
    const n = nicheById(id)
    if (!n) return
    update({ niche: id, style: n.style, narrator: n.narrator })
  }

  function togglePlatform(p: Platform) {
    const has = cfg.platforms.includes(p)
    if (has && cfg.platforms.length === 1) {
      toast('Kamida bitta platforma tanlang', 'error')
      return
    }
    update({ platforms: has ? cfg.platforms.filter((x) => x !== p) : [...cfg.platforms, p] })
  }

  function makePlan() {
    if (cfg.length > limits.maxLen) {
      setUpsell(`Joriy tarifda bitta video ko'pi bilan ${lenLabel(limits.maxLen)}. ${lenLabel(cfg.length)}lik videolar uchun Avtopilot Max tarifini tanlang.`)
      return
    }
    const count = Math.max(1, Math.min(cfg.perMonth, leftVideos || cfg.perMonth))
    setTitles(planTitles(cfg, count, seed))
    setSeed((s) => s + 1)
    haptic('success')
  }

  function regenOne(i: number) {
    if (!titles) return
    const pool = planTitles(cfg, titles.length + 12, seed + 13 + i).filter((t) => !titles.includes(t))
    if (!pool.length) return
    setTitles(titles.map((t, k) => (k === i ? pool[0] : t)))
    setSeed((s) => s + 1)
  }

  function launch() {
    if (!titles?.length) return
    const list = titles.map((t) => t.trim()).filter(Boolean)
    if (!list.length) {
      toast('Kontent rejasi bo\'sh', 'error')
      return
    }
    const minutes = list.length * cfg.length
    if (list.length > leftVideos || minutes > leftMinutes) {
      setUpsell(
        `Bu oy uchun limit: ${leftVideos} ta video va ${fmt(leftMinutes)} daqiqa qoldi. Rejada ${list.length} ta video (${fmt(minutes)} daqiqa). ` +
          `Videolar sonini kamaytiring yoki kattaroq tarifni tanlang.`,
      )
      return
    }
    const dates = scheduleDates(list.length, cfg.perMonth, cfg.publishTime)
    const main = cfg.platforms.find((p) => !PLATFORMS.find((x) => x.id === p)?.short) ?? cfg.platforms[0]
    const format = PLATFORMS.find((x) => x.id === main)?.format ?? '16:9'
    const items: Project[] = list.map((title, i) => {
      const { scenes, chapters } = longScript(title, cfg.niche, cfg.length, i + seed * 31)
      return {
        id: uid(),
        title: title.slice(0, 80),
        idea: cfg.customTopic || niche.name,
        type: niche.audience === 'Bolalar' ? 'Multfilm' : "Ta'limiy",
        style: cfg.style,
        format,
        duration: cfg.length,
        audience: niche.audience,
        language: cfg.language,
        scriptMode: 'ai',
        ownScript: '',
        narrator: cfg.narrator,
        music: niche.audience === 'Bolalar' ? 'Quvnoq' : 'Sokin',
        subtitles: true,
        scenes: scenes.slice(0, PREVIEW_SCENES),
        characters: generateCharacters(title, niche.audience, i).slice(0, 3),
        anim: scenes.slice(0, PREVIEW_SCENES).map(() => false),
        step: 5,
        status: 'processing',
        cost: 0,
        createdAt: Date.now() + i,
        auto: true,
        niche: cfg.niche,
        platforms: [...cfg.platforms],
        plannedAt: dates[i],
        chapters,
      }
    })
    setAutopilot({ ...cfg, running: true })
    launchAutopilot(items)
    setTitles(null)
    setEditing(false)
    haptic('success')
    toast(`Avtopilot ishga tushdi: ${items.length} ta video navbatda`, 'success')
    window.scrollTo({ top: 0 })
  }

  const counts = useMemo(() => {
    let ready = 0
    let working = 0
    let queued = 0
    let paused = 0
    for (const p of autoProjects) {
      const st = statusOf(p)
      if (st === 'ready') ready++
      else if (st === 'processing') (progressOf(p) > 0 ? working++ : queued++)
      else paused++
    }
    return { ready, working, queued, paused }
  }, [autoProjects, statusOf, progressOf])

  const viewed = autoProjects.find((p) => p.id === viewing) ?? null

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-10">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-brand-700 bg-brand-50 px-2.5 py-1 rounded-full">
            <Bot size={14} aria-hidden /> Avtopilot
          </p>
          <h1 className="mt-2 text-2xl sm:text-3xl font-extrabold tracking-tight">Kanalingiz uchun video zavodi</h1>
          <p className="mt-1 text-muted max-w-2xl">
            Mavzuni tanlang — platforma oyiga {cfg.perMonth} ta videoning ssenariysini o'zi yozadi, ovoz beradi, tayyorlaydi va har bir ijtimoiy tarmoq uchun sarlavha, tavsif va heshteglarni tayyorlab beradi.
          </p>
        </div>
        {!editing && (
          <div className="flex flex-wrap gap-2">
            {state.autopilot?.running ? (
              <Button variant="secondary" onClick={() => { pauseAutopilot(); toast('Avtopilot to\'xtatildi', 'info') }} data-testid="auto-pause">
                <Pause size={16} /> To'xtatish
              </Button>
            ) : (
              <Button variant="secondary" onClick={() => { resumeAutopilot(); toast('Avtopilot davom etmoqda', 'success') }} data-testid="auto-resume">
                <Play size={16} /> Davom ettirish
              </Button>
            )}
            <Button onClick={() => { setEditing(true); setTitles(null) }} data-testid="auto-new-plan">
              <Plus size={16} /> Yangi reja
            </Button>
          </div>
        )}
      </div>

      {/* Oylik limit */}
      <div className="mt-6 grid grid-cols-2 lg:grid-cols-4 gap-3" data-testid="auto-quota">
        <Stat label="Bu oy videolar" value={`${usage.videos} / ${limits.videos}`} bar={usage.videos / Math.max(1, limits.videos)} />
        <Stat label="Bu oy daqiqalar" value={`${fmt(usage.minutes)} / ${fmt(limits.minutes)}`} bar={usage.minutes / Math.max(1, limits.minutes)} />
        <Stat label="Bitta video uzunligi" value={`${lenLabel(limits.maxLen)} gacha`} />
        <Stat label="Tarif" value={plan.name} action={!isAutoPlan ? { label: 'Oshirish', onClick: () => navigate('/pricing#avtopilot') } : undefined} />
      </div>

      {editing ? (
        <div className="mt-8 grid lg:grid-cols-[1fr_340px] gap-6 items-start">
          <div className="space-y-6">
            <Section n={1} title="Mavzu (yo'nalish)" sub="Kanalingiz nima haqida bo'ladi?">
              <div className="grid sm:grid-cols-2 gap-3" role="radiogroup" aria-label="Yo'nalish">
                {NICHES.map((n, i) => (
                  <button
                    type="button"
                    key={n.id}
                    role="radio"
                    aria-checked={cfg.niche === n.id}
                    onClick={() => { haptic('select'); pickNiche(n.id) }}
                    className={`text-left rounded-2xl border p-3 flex gap-3 transition ${cfg.niche === n.id ? 'border-brand-600 ring-2 ring-brand-600/20 bg-brand-50/40' : 'border-line bg-surface hover:border-faint'}`}
                    data-testid={`niche-${n.id}`}
                  >
                    <SceneArt seed={i * 5 + 2} className="w-16 h-16 rounded-xl shrink-0" />
                    <span>
                      <span className="font-semibold block">{n.name}</span>
                      <span className="text-xs text-muted block mt-0.5">{n.desc}</span>
                    </span>
                  </button>
                ))}
              </div>
              <label className="block mt-4 text-sm font-medium" htmlFor="auto-topic">
                Aniq mavzu <span className="text-muted font-normal">(ixtiyoriy)</span>
              </label>
              <input
                id="auto-topic"
                value={cfg.customTopic}
                maxLength={120}
                onChange={(e) => update({ customTopic: e.target.value })}
                placeholder="Masalan: Samarqand afsonalari yoki 5 yoshli bolalar uchun hayvonlar"
                className="mt-1.5 w-full rounded-xl border border-line bg-surface px-4 py-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20"
              />
            </Section>

            <Section n={2} title="Qayerga joylaysiz?" sub="Har biri uchun format va matnlar avtomatik tayyorlanadi">
              <div className="flex flex-wrap gap-2" aria-label="Platformalar">
                {PLATFORMS.map((p) => (
                  <Chip key={p.id} active={cfg.platforms.includes(p.id)} onClick={() => togglePlatform(p.id)} title={p.desc}>
                    {cfg.platforms.includes(p.id) && <Check size={14} aria-hidden />} {p.name}
                  </Chip>
                ))}
              </div>
            </Section>

            <Section n={3} title="Uzunlik va soni" sub="Uzun videolar YouTube'da ko'proq ko'rish soati beradi">
              <p className="text-sm font-medium">Har bir video</p>
              <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Video uzunligi">
                {AUTO_LENGTHS.map((m) => {
                  const locked = m > limits.maxLen
                  return (
                    <Chip key={m} active={cfg.length === m} onClick={() => (locked ? setUpsell(`${lenLabel(m)}lik videolar ${m > AUTO_LIMITS.auto.maxLen ? 'Avtopilot Max' : 'Avtopilot'} tarifida mavjud.`) : update({ length: m }))} title={locked ? 'Kattaroq tarifda' : undefined}>
                      {locked && <Lock size={12} aria-hidden />} {lenLabel(m)}
                    </Chip>
                  )
                })}
              </div>
              <p className="mt-4 text-sm font-medium">Oyiga</p>
              <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Oyiga videolar soni">
                {AUTO_PER_MONTH.map((n) => (
                  <Chip key={n} active={cfg.perMonth === n} onClick={() => update({ perMonth: n })}>
                    {n} ta video
                  </Chip>
                ))}
              </div>
            </Section>

            <Section n={4} title="Ovoz, uslub va joylash vaqti">
              <div className="grid sm:grid-cols-3 gap-3">
                <Select label="Til" value={cfg.language} options={LANGUAGES} onChange={(v) => update({ language: v })} />
                <Select label="Diktor" value={cfg.narrator} options={NARRATORS.filter((n) => n !== "Diktor yo'q")} onChange={(v) => update({ narrator: v })} />
                <Select label="Uslub" value={cfg.style} options={STYLES} onChange={(v) => update({ style: v })} />
              </div>
              <p className="mt-4 text-sm font-medium">Har kuni joylash vaqti</p>
              <div className="mt-2 flex flex-wrap gap-2" role="radiogroup" aria-label="Joylash vaqti">
                {PUBLISH_TIMES.map((t) => (
                  <Chip key={t} active={cfg.publishTime === t} onClick={() => update({ publishTime: t })}>
                    <Clock size={13} aria-hidden /> {t}
                  </Chip>
                ))}
              </div>
              <label className="mt-4 flex items-start gap-3 rounded-xl bg-sunken p-3 cursor-pointer">
                <input type="checkbox" checked={cfg.aiLabel} onChange={(e) => update({ aiLabel: e.target.checked })} className="mt-1 w-4 h-4 accent-brand-600" data-testid="ai-label" />
                <span className="text-sm">
                  <span className="font-semibold">«AI yordamida yaratilgan» belgisini qo'shish</span>
                  <span className="block text-muted">YouTube va TikTok qoidalari realistik AI kontentni belgilashni talab qiladi — o'chirib qo'ysangiz, kanal bloklanish xavfi oshadi.</span>
                </span>
              </label>
            </Section>

            {titles && (
              <Section n={5} title={`Kontent rejasi: ${titles.length} ta video`} sub="Sarlavhalarni tahrirlang yoki almashtiring — keyin ishga tushiring">
                <ol className="space-y-2" data-testid="content-plan">
                  {titles.map((t, i) => (
                    <li key={i} className="flex items-center gap-2">
                      <span className="w-7 text-right text-sm text-muted tabular-nums">{i + 1}.</span>
                      <input
                        value={t}
                        maxLength={80}
                        aria-label={`${i + 1}-video sarlavhasi`}
                        onChange={(e) => setTitles(titles.map((x, k) => (k === i ? e.target.value : x)))}
                        className="flex-1 min-w-0 rounded-lg border border-line bg-surface px-3 py-2 text-sm outline-none focus:border-brand-600"
                      />
                      <button type="button" onClick={() => regenOne(i)} className="p-2 rounded-lg text-muted hover:bg-sunken hover:text-ink" aria-label="Boshqa sarlavha">
                        <RefreshCw size={16} />
                      </button>
                      <button
                        type="button"
                        onClick={() => setTitles(titles.length > 1 ? titles.filter((_, k) => k !== i) : titles)}
                        disabled={titles.length <= 1}
                        className="p-2 rounded-lg text-muted hover:bg-sunken hover:text-rose-600 disabled:opacity-40"
                        aria-label="Rejadan olib tashlash"
                      >
                        <Trash2 size={16} />
                      </button>
                    </li>
                  ))}
                </ol>
              </Section>
            )}
          </div>

          {/* Xulosa */}
          <aside className="lg:sticky lg:top-24 rounded-2xl border border-line bg-surface p-5" data-testid="auto-summary">
            <p className="font-semibold">Xulosa</p>
            <dl className="mt-3 space-y-2 text-sm">
              <Row k="Yo'nalish" v={cfg.customTopic ? `${niche.name} · ${cfg.customTopic}` : niche.name} />
              <Row k="Platformalar" v={cfg.platforms.map(platformName).join(', ')} />
              <Row k="Har bir video" v={lenLabel(cfg.length)} />
              <Row k="Oyiga" v={`${cfg.perMonth} ta · jami ${fmt(cfg.perMonth * cfg.length)} daqiqa`} />
              <Row k="Har kuni" v={cfg.publishTime} />
              <Row k="Rejim" v="Tejamkor (rasm + harakat + ovoz)" />
            </dl>
            {cfg.platforms.some((p) => PLATFORMS.find((x) => x.id === p)?.short) && (
              <p className="mt-3 text-xs text-muted">+ har bir videodan 3 ta vertikal klip (Shorts, Reels, TikTok)</p>
            )}
            <div className="mt-4 rounded-xl bg-sunken p-3 text-sm">
              <p className="font-medium">Tarifingiz bo'yicha bu oy qoldi</p>
              <p className="text-muted">{leftVideos} ta video · {fmt(leftMinutes)} daqiqa</p>
              {cfg.perMonth * cfg.length > leftMinutes && (
                <p className="mt-2 text-amber-700 dark:text-amber-400 text-xs flex gap-1.5">
                  <AlertTriangle size={14} className="shrink-0 mt-0.5" aria-hidden /> Rejangiz limitdan katta — kamroq video tanlang yoki tarifni oshiring.
                </p>
              )}
            </div>
            {titles ? (
              <Button size="lg" className="mt-4 w-full" onClick={launch} data-testid="auto-launch">
                <Rocket size={18} /> Avtopilotni ishga tushirish
              </Button>
            ) : (
              <Button size="lg" className="mt-4 w-full" onClick={makePlan} data-testid="auto-make-plan">
                <Wand2 size={18} /> Kontent rejasini tuzish
              </Button>
            )}
            {titles && (
              <Button variant="ghost" className="mt-2 w-full" onClick={makePlan}>
                <RefreshCw size={16} /> Rejani qayta tuzish
              </Button>
            )}
            {autoProjects.length > 0 && (
              <Button variant="ghost" className="mt-1 w-full" onClick={() => { setEditing(false); setTitles(null) }}>
                Bekor qilish
              </Button>
            )}
            <p className="mt-3 text-xs text-muted flex gap-1.5">
              <ShieldCheck size={14} className="shrink-0 mt-0.5" aria-hidden /> Tarif ichida — kredit sarflanmaydi. Har bir videoni joylashdan oldin ko'rib, tahrirlashingiz mumkin.
            </p>
          </aside>
        </div>
      ) : (
        <div className="mt-8 grid lg:grid-cols-[1fr_340px] gap-6 items-start">
          <section aria-label="Video navbati">
            <div className="flex flex-wrap gap-2 text-sm">
              <Pill tone="emerald">Tayyor: {counts.ready}</Pill>
              <Pill tone="amber">Tayyorlanmoqda: {counts.working}</Pill>
              <Pill tone="stone">Navbatda: {counts.queued}</Pill>
              {counts.paused > 0 && <Pill tone="stone">To'xtatilgan: {counts.paused}</Pill>}
            </div>
            <ul className="mt-4 space-y-2" data-testid="auto-queue">
              {autoProjects.map((p) => {
                const st = statusOf(p)
                const pr = progressOf(p)
                const published = st === 'ready' && (p.plannedAt ?? 0) <= Date.now()
                const label =
                  st === 'ready' ? (published ? 'Joylashga tayyor' : 'Tayyor') : st === 'processing' ? (pr > 0 ? `Tayyorlanmoqda ${pr}%` : 'Navbatda') : "To'xtatilgan"
                return (
                  <li key={p.id}>
                    <button
                      type="button"
                      onClick={() => { haptic('tap'); setViewing(p.id) }}
                      className="w-full text-left flex items-center gap-3 rounded-2xl border border-line bg-surface p-2.5 hover:border-faint"
                      data-testid="auto-item"
                    >
                      <SceneArt seed={p.scenes[0]?.look ?? 0} className="w-20 sm:w-24 aspect-video rounded-xl shrink-0" moving={st === 'processing' && pr > 0} />
                      <span className="flex-1 min-w-0">
                        <span className="font-semibold block truncate">{p.title}</span>
                        <span className="text-xs text-muted flex flex-wrap gap-x-3 gap-y-0.5 mt-0.5">
                          <span className="inline-flex items-center gap-1"><Calendar size={12} aria-hidden /> {fmtDate(p.plannedAt ?? p.createdAt)}</span>
                          <span className="inline-flex items-center gap-1"><Clock size={12} aria-hidden /> {lenLabel(p.duration)}</span>
                          <span>{(p.platforms ?? []).map(platformName).join(' · ')}</span>
                        </span>
                        {st === 'processing' && (
                          <span className="mt-1.5 block h-1.5 rounded-full bg-sunken overflow-hidden">
                            <span className="block h-full bg-brand-600 transition-all" style={{ width: `${pr}%` }} />
                          </span>
                        )}
                      </span>
                      <span
                        className={`shrink-0 text-xs font-semibold px-2 py-1 rounded-full ${
                          st === 'ready' ? 'bg-emerald-100 text-emerald-700' : st === 'processing' ? 'bg-amber-100 text-amber-700' : 'bg-sunken text-muted'
                        }`}
                      >
                        {label}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </section>

          <aside className="space-y-4">
            <div className="rounded-2xl border border-line bg-surface p-5" data-testid="channels">
              <p className="font-semibold flex items-center gap-2"><Link2 size={16} aria-hidden /> Kanallar</p>
              <p className="text-xs text-muted mt-1">Avtomatik joylash uchun kanalingizni ulang</p>
              <ul className="mt-3 space-y-2">
                {(state.autopilot?.platforms ?? cfg.platforms).map((p) => {
                  const asked = state.autopilot?.connected?.[p]
                  return (
                    <li key={p} className="flex items-center justify-between gap-2 text-sm">
                      <span>{platformName(p)}</span>
                      {asked ? (
                        <span className="text-xs text-muted">So'rov yuborildi</span>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => setConnecting(p)}>Ulash</Button>
                      )}
                    </li>
                  )
                })}
              </ul>
            </div>
            <Monetization />
          </aside>
        </div>
      )}

      {editing && <div className="mt-8"><Monetization /></div>}

      {/* Video tafsilotlari */}
      <Modal open={!!viewed} onClose={() => setViewing(null)} title={viewed?.title} wide>
        {viewed && <AutoDetail p={viewed} ready={statusOf(viewed) === 'ready'} progress={progressOf(viewed)} aiLabel={state.autopilot?.aiLabel !== false} watermark={state.plan === 'free'}
          onDelete={() => setDeleting(viewed)} />}
      </Modal>

      <Modal open={!!upsell} onClose={() => setUpsell(null)} title="Tarif limiti">
        <p className="text-sm text-muted">{upsell}</p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setUpsell(null)}>Yopish</Button>
          <Button onClick={() => { setUpsell(null); navigate('/pricing#avtopilot') }} data-testid="upsell-pricing">
            <TrendingUp size={16} /> Tariflarni ko'rish
          </Button>
        </div>
      </Modal>

      <Modal open={!!connecting} onClose={() => setConnecting(null)} title={connecting ? `${platformName(connecting)} kanalini ulash` : ''}>
        <p className="text-sm text-muted">
          Avtomatik joylash platformaning rasmiy ruxsati (OAuth) orqali ishlaydi: siz kanalingizga kirib, Sahna AI'ga faqat video yuklash huquqini berasiz. Parolingiz bizga hech qachon berilmaydi.
        </p>
        <p className="mt-3 text-sm text-muted">
          Bu funksiya platformalar tasdiqlashidan o'tmoqda. Hozircha tayyor videoni yuklab oling va sarlavha, tavsif, heshteglarni bir bosishda nusxalang — joylash 1 daqiqa oladi.
        </p>
        <div className="mt-5 flex flex-wrap justify-end gap-2">
          <Button variant="secondary" onClick={() => setConnecting(null)}>Yopish</Button>
          <Button
            onClick={() => {
              if (connecting && state.autopilot) setAutopilot({ ...state.autopilot, connected: { ...state.autopilot.connected, [connecting]: true } })
              toast('Ulanish ochilganda sizga xabar beramiz', 'success')
              setConnecting(null)
            }}
          >
            Ochilganda xabar bering
          </Button>
        </div>
      </Modal>

      <ConfirmDialog
        open={!!deleting}
        title="Videoni o'chirish"
        text={deleting ? `«${deleting.title}» rejadan o'chiriladi. Bu oylik limitni qaytarmaydi.` : ''}
        confirmText="O'chirish"
        danger
        onClose={() => setDeleting(null)}
        onConfirm={() => {
          if (deleting) removeProject(deleting.id)
          setViewing(null)
          toast("Video o'chirildi", 'info')
        }}
      />
    </div>
  )
}

function AutoDetail({ p, ready, progress, aiLabel, watermark, onDelete }: { p: Project; ready: boolean; progress: number; aiLabel: boolean; watermark: boolean; onDelete: () => void }) {
  const { toast } = useStore()
  const [tab, setTab] = useState<Platform>(p.platforms?.[0] ?? 'youtube')
  const text = platformText(p, p.niche ?? 'ertak', tab, aiLabel)
  const chapters = chapterLines(p.chapters ?? [], p.duration)
  const fullDesc = `${text.description}${(tab === 'youtube' || tab === 'facebook') && chapters.length ? `\n\n${chapters.join('\n')}` : ''}\n\n${text.tags}`

  async function copy(v: string, what: string) {
    const ok = await copyText(v)
    toast(ok ? `${what} nusxalandi` : "Nusxalab bo'lmadi", ok ? 'success' : 'error')
  }

  function downloadScript() {
    const { scenes } = longScript(p.title, p.niche ?? 'ertak', p.duration, p.scenes[0]?.look ?? 0)
    try {
      downloadText(p.title, scriptToText({ ...p, scenes }))
      toast('Ssenariy yuklab olindi', 'success')
    } catch {
      toast('Yuklab bo\'lmadi', 'error')
    }
  }

  return (
    <div>
      {ready ? (
        <VideoPreview scenes={p.scenes} title={p.title} format={p.format} initials={p.characters.map((c) => c.name.charAt(0))} watermark={watermark} />
      ) : (
        <div className="relative rounded-2xl overflow-hidden">
          <SceneArt seed={p.scenes[0]?.look ?? 0} className="aspect-video" moving />
          <div className="absolute inset-0 grid place-items-center bg-black/40 text-white text-center p-4">
            <div>
              <Sparkles className="mx-auto" aria-hidden />
              <p className="mt-2 font-semibold">{progress > 0 ? `Tayyorlanmoqda: ${progress}%` : 'Navbatda'}</p>
              <p className="text-sm opacity-80">Ssenariy yozildi · ovoz va kadrlar tayyorlanmoqda</p>
            </div>
          </div>
        </div>
      )}
      <p className="mt-3 text-sm text-muted">
        {lenLabel(p.duration)} · {p.style} · {p.narrator} · joylash: {fmtDate(p.plannedAt ?? p.createdAt)}
      </p>

      {chapters.length > 0 && (
        <details className="mt-4 rounded-xl bg-sunken p-3">
          <summary className="cursor-pointer text-sm font-semibold">Boblar ({chapters.length})</summary>
          <ul className="mt-2 text-sm font-mono space-y-0.5">{chapters.map((c) => <li key={c}>{c}</li>)}</ul>
        </details>
      )}

      <div className="mt-4">
        <div className="flex gap-1 overflow-x-auto no-scrollbar" role="tablist" aria-label="Platforma matni">
          {(p.platforms ?? ['youtube']).map((pl) => (
            <button
              key={pl}
              type="button"
              role="tab"
              aria-selected={tab === pl}
              onClick={() => setTab(pl)}
              className={`shrink-0 px-3 py-1.5 rounded-lg text-sm font-medium ${tab === pl ? 'bg-brand-50 text-brand-700' : 'text-muted hover:bg-sunken'}`}
            >
              {platformName(pl)}
            </button>
          ))}
        </div>
        <div className="mt-2 rounded-xl border border-line p-3 text-sm space-y-3" data-testid="platform-text">
          <Field label="Sarlavha" value={text.title} onCopy={() => copy(text.title, 'Sarlavha')} />
          <Field label="Tavsif" value={fullDesc} multiline onCopy={() => copy(fullDesc, 'Tavsif')} />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Button
          disabled={!ready}
          onClick={() => toast("Demo rejim: MP4 fayl AI xizmatlari ulangach yuklanadi. Hozircha ssenariyni yuklab oling.", 'info')}
        >
          <Download size={16} /> MP4 yuklab olish
        </Button>
        <Button variant="secondary" onClick={downloadScript}>
          <Film size={16} /> To'liq ssenariy
        </Button>
        <Button variant="secondary" onClick={() => navigate(`/create?id=${encodeURIComponent(p.id)}`)}>
          <PenLine size={16} /> Muharrirda ochish
        </Button>
        <Button variant="ghost" onClick={onDelete} className="!text-rose-600">
          <Trash2 size={16} /> O'chirish
        </Button>
      </div>
    </div>
  )
}

function Field({ label, value, multiline, onCopy }: { label: string; value: string; multiline?: boolean; onCopy: () => void }) {
  return (
    <div>
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold text-muted">{label}</span>
        <button type="button" onClick={onCopy} className="text-xs font-semibold text-brand-700 inline-flex items-center gap-1 px-2 py-1 rounded hover:bg-brand-50" aria-label={`${label}ni nusxalash`}>
          <Copy size={12} aria-hidden /> Nusxalash
        </button>
      </div>
      {multiline ? <p className="mt-1 whitespace-pre-line break-words">{value}</p> : <p className="mt-1 font-medium break-words">{value}</p>}
    </div>
  )
}

function Monetization() {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5" data-testid="monetization">
      <p className="font-semibold flex items-center gap-2"><TrendingUp size={16} aria-hidden /> Qanday qilib daromad qilinadi?</p>
      <p className="text-xs text-muted mt-1">
        Daromad kafolatlanmaydi: u kanal sifati, auditoriya va platforma qoidalariga bog'liq. Qoidalar o'zgarib turadi — rasmiy sahifani tekshiring.
      </p>
      <div className="mt-3 space-y-2">
        {MONETIZATION.map((m) => (
          <details key={m.platform} className="group rounded-xl bg-sunken p-3">
            <summary className="cursor-pointer list-none flex items-center justify-between text-sm font-semibold">
              {m.platform} <ChevronDown size={16} className="transition group-open:rotate-180" aria-hidden />
            </summary>
            <ul className="mt-2 space-y-1.5 text-sm text-muted list-disc pl-5">
              {m.points.map((x) => <li key={x}>{x}</li>)}
            </ul>
            <a href={m.link} target="_blank" rel="noopener noreferrer" className="mt-2 inline-block text-xs font-semibold text-brand-700 hover:underline">
              Rasmiy qoidalar →
            </a>
          </details>
        ))}
      </div>
      <p className="mt-3 text-xs text-muted flex gap-1.5">
        <Settings2 size={14} className="shrink-0 mt-0.5" aria-hidden /> Maslahat: har bir videoga o'z kirish so'zingizni yoki fikringizni qo'shing — bir xil shablon videolar monetizatsiyadan chiqariladi.
      </p>
    </section>
  )
}

function Section({ n, title, sub, children }: { n: number; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-line bg-surface p-5">
      <div className="flex items-start gap-3">
        <span className="w-7 h-7 rounded-full bg-brand-600 text-white text-sm font-bold grid place-items-center shrink-0">{n}</span>
        <div>
          <h2 className="font-semibold">{title}</h2>
          {sub && <p className="text-sm text-muted">{sub}</p>}
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  )
}

function Select<T extends string>({ label, value, options, onChange }: { label: string; value: T; options: readonly T[]; onChange: (v: T) => void }) {
  return (
    <label className="block text-sm font-medium">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value as T)}
        className="mt-1.5 w-full rounded-xl border border-line bg-surface px-3 py-2.5 text-sm outline-none focus:border-brand-600"
      >
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </label>
  )
}

function Stat({ label, value, bar, action }: { label: string; value: string; bar?: number; action?: { label: string; onClick: () => void } }) {
  return (
    <div className="rounded-2xl border border-line bg-surface p-4">
      <p className="text-xs text-muted">{label}</p>
      <div className="mt-1 flex items-center justify-between gap-2">
        <p className="font-bold tabular-nums truncate">{value}</p>
        {action && (
          <button type="button" onClick={action.onClick} className="text-xs font-semibold text-brand-700 hover:underline shrink-0">{action.label}</button>
        )}
      </div>
      {bar !== undefined && (
        <span className="mt-2 block h-1.5 rounded-full bg-sunken overflow-hidden">
          <span className={`block h-full ${bar >= 1 ? 'bg-rose-500' : 'bg-brand-600'}`} style={{ width: `${Math.min(100, bar * 100)}%` }} />
        </span>
      )}
    </div>
  )
}

function Row({ k, v }: { k: string; v: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted shrink-0">{k}</dt>
      <dd className="font-medium text-right break-words min-w-0">{v}</dd>
    </div>
  )
}

function Pill({ tone, children }: { tone: 'emerald' | 'amber' | 'stone'; children: React.ReactNode }) {
  const c = { emerald: 'bg-emerald-100 text-emerald-700', amber: 'bg-amber-100 text-amber-700', stone: 'bg-sunken text-muted' }[tone]
  return <span className={`px-2.5 py-1 rounded-full font-medium ${c}`}>{children}</span>
}
