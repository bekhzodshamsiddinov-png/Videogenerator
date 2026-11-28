import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import { initialState, loadState, safeStorage, saveState, STORAGE_KEY } from './storage'
import { uid } from './scriptGen'
import type { AppState, LedgerEntry, Plan, Project, Theme, World } from './types'

export type Toast = { id: number; text: string; tone: 'info' | 'success' | 'error' }

type Ctx = {
  state: AppState
  now: number
  progressOf: (p: Project) => number
  statusOf: (p: Project) => Project['status']
  upsertProject: (p: Project) => void
  removeProject: (id: string) => void
  startRender: (id: string, cost: number, title: string) => boolean
  /** Kredit sarflash (masalan, sahnani qayta yaratish). Yetmasa false */
  spend: (n: number, note: string) => boolean
  addCredits: (n: number, note: string) => void
  setPlan: (p: Plan) => void
  setTheme: (t: Theme) => void
  setName: (n: string) => void
  setOnboarded: () => void
  upsertWorld: (w: World) => void
  removeWorld: (id: string) => void
  reset: () => void
  toasts: Toast[]
  toast: (text: string, tone?: Toast['tone']) => void
  dismissToast: (id: number) => void
}

const StoreCtx = createContext<Ctx | null>(null)

export const DEMO_RENDER_MS = 12000

const entry = (delta: number, note: string): LedgerEntry => ({ id: uid(), ts: Date.now(), delta, note: note.slice(0, 120) })
const withLedger = (s: AppState, e: LedgerEntry): AppState => ({ ...s, ledger: [e, ...s.ledger].slice(0, 200) })

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<AppState>(() => loadState(safeStorage()))
  const [now, setNow] = useState(() => Date.now())
  const [toasts, setToasts] = useState<Toast[]>([])
  const toastId = useRef(0)
  const creditsRef = useRef(state.credits)
  creditsRef.current = state.credits

  useEffect(() => saveState(safeStorage(), state), [state])

  // boshqa oynada o'zgarsa — sinxronlash
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY) setState(loadState(safeStorage()))
    }
    window.addEventListener('storage', onStorage)
    return () => window.removeEventListener('storage', onStorage)
  }, [])

  const anyProcessing = state.projects.some((p) => p.status === 'processing')
  useEffect(() => {
    if (!anyProcessing) return
    const id = window.setInterval(() => setNow(Date.now()), 250)
    return () => window.clearInterval(id)
  }, [anyProcessing])

  const progressOf = useCallback(
    (p: Project) => {
      if (p.status === 'ready') return 100
      if (p.status !== 'processing' || !p.startedAt) return 0
      return Math.min(100, Math.max(0, Math.floor(((now - p.startedAt) / (p.renderMs || DEMO_RENDER_MS)) * 100)))
    },
    [now],
  )
  const statusOf = useCallback((p: Project) => (p.status === 'processing' && progressOf(p) >= 100 ? 'ready' : p.status), [progressOf])

  // tayyor bo'lganlarni "ready" holatiga o'tkazish
  useEffect(() => {
    const done = state.projects.filter((p) => p.status === 'processing' && progressOf(p) >= 100)
    if (!done.length) return
    setState((s) => ({
      ...s,
      projects: s.projects.map((p) => (done.some((d) => d.id === p.id) ? { ...p, status: 'ready', step: 5 } : p)),
    }))
  }, [state.projects, progressOf])

  const toast = useCallback((text: string, tone: Toast['tone'] = 'info') => {
    const id = ++toastId.current
    setToasts((t) => [...t.slice(-2), { id, text, tone }])
    window.setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 3200)
  }, [])
  const dismissToast = useCallback((id: number) => setToasts((t) => t.filter((x) => x.id !== id)), [])

  const value = useMemo<Ctx>(
    () => ({
      state,
      now,
      progressOf,
      statusOf,
      toasts,
      toast,
      dismissToast,
      upsertProject: (p) =>
        setState((s) => {
          const exists = s.projects.some((x) => x.id === p.id)
          return { ...s, projects: exists ? s.projects.map((x) => (x.id === p.id ? p : x)) : [p, ...s.projects] }
        }),
      removeProject: (id) => setState((s) => ({ ...s, projects: s.projects.filter((p) => p.id !== id) })),
      startRender: (id, cost, title) => {
        if (cost < 0 || creditsRef.current < cost) return false
        creditsRef.current -= cost
        setState((s) => {
          if (s.credits < cost) return s
          return withLedger(
            {
              ...s,
              credits: s.credits - cost,
              projects: s.projects.map((p) =>
                p.id === id ? { ...p, status: 'processing', step: 5, cost, startedAt: Date.now(), renderMs: DEMO_RENDER_MS } : p,
              ),
            },
            entry(-cost, `Video: ${title}`),
          )
        })
        return true
      },
      spend: (n, note) => {
        const cost = Math.max(0, Math.round(n))
        if (creditsRef.current < cost) return false
        if (cost === 0) return true
        creditsRef.current -= cost
        setState((s) => (s.credits < cost ? s : withLedger({ ...s, credits: s.credits - cost }, entry(-cost, note))))
        return true
      },
      addCredits: (n, note) => {
        const add = Math.max(0, Math.round(n))
        setState((s) => withLedger({ ...s, credits: Math.min(1_000_000, s.credits + add) }, entry(add, note)))
      },
      setPlan: (plan) => setState((s) => ({ ...s, plan })),
      setTheme: (theme) => setState((s) => ({ ...s, theme })),
      setName: (name) => setState((s) => ({ ...s, name: name.slice(0, 40) })),
      setOnboarded: () => setState((s) => ({ ...s, onboarded: true })),
      upsertWorld: (w) =>
        setState((s) => {
          const exists = s.worlds.some((x) => x.id === w.id)
          return { ...s, worlds: exists ? s.worlds.map((x) => (x.id === w.id ? w : x)) : [w, ...s.worlds] }
        }),
      removeWorld: (id) =>
        setState((s) => ({
          ...s,
          worlds: s.worlds.filter((w) => w.id !== id),
          projects: s.projects.map((p) => (p.worldId === id ? { ...p, worldId: undefined } : p)),
        })),
      reset: () => {
        const fresh = initialState()
        creditsRef.current = fresh.credits
        setState(fresh)
      },
    }),
    [state, now, progressOf, statusOf, toasts, toast, dismissToast],
  )

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>
}

export function useStore() {
  const ctx = useContext(StoreCtx)
  if (!ctx) throw new Error('useStore StoreProvider ichida ishlatilishi kerak')
  return ctx
}
