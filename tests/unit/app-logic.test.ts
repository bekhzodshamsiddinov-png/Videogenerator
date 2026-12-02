import { describe, expect, it } from 'vitest'
import { loadState, sanitizeState, STORAGE_KEY } from '../../src/lib/storage'
import { generateCharacters, generateScript, parseScript, reviseScene, sceneCount, topicFrom } from '../../src/lib/scriptGen'
import { ANIM_PER_SEC, IMAGE_PER_SEC, MODES, PLANS, START_CREDITS, animFor, maxWorlds, modeOf, sceneCost, totalCost } from '../../src/lib/pricing'
import { scriptToText } from '../../src/lib/format'
import { postText } from '../../src/lib/share'
import { TEMPLATES } from '../../src/lib/templates'
import { STYLES, FORMATS, NARRATORS, MUSICS } from '../../src/lib/types'

describe('storage', () => {
  it("buzilgan ma'lumotdan boshlang'ich holat", () => {
    expect(loadState({ getItem: () => '{oops' }).credits).toBe(START_CREDITS)
    expect(loadState({ getItem: () => { throw new Error('blocked') } }).projects).toEqual([])
    expect(loadState(undefined).plan).toBe('free')
    expect(loadState({ getItem: (k) => (k === STORAGE_KEY ? 'x'.repeat(2_000_001) : null) }).credits).toBe(START_CREDITS)
    expect(loadState(undefined).ledger[0].delta).toBe(START_CREDITS)
  })
  it('turlarni tozalaydi va cheklaydi', () => {
    const s = sanitizeState({ version: 2, credits: -5, plan: 'admin', theme: 'neon', name: 'x'.repeat(100), projects: [{ id: 'a', status: 'hack', duration: 999, format: '4:3', scenes: [{ id: 's', action: 1 }], anim: ['yes'] }, 5], worlds: [{ id: 'w', name: '', characters: 'x' }, null], ledger: [{ id: 'l', delta: 'x', note: 5 }] })
    expect(s.credits).toBe(0)
    expect(s.plan).toBe('free')
    expect(s.theme).toBe('system')
    expect(s.name).toHaveLength(40)
    expect(s.projects).toHaveLength(1)
    expect(s.projects[0]).toMatchObject({ status: 'draft', duration: 180, format: '16:9', anim: [false], scriptMode: 'ai', subtitles: true })
    expect(s.projects[0].scenes[0]).toMatchObject({ action: '', look: 0, regens: 0 })
    expect(s.worlds).toEqual([expect.objectContaining({ id: 'w', name: 'Nomsiz olam', characters: [] })])
    expect(s.ledger[0]).toMatchObject({ delta: 0, note: '' })
  })
  it("v1 ma'lumotlari migratsiya qilinadi", () => {
    const s = sanitizeState({ version: 1, credits: 40, plan: 'creator', projects: [{ id: 'p', title: 'Eski', status: 'ready', step: 4, scenes: [{ id: 's1', place: 'Bog', action: 'A', line: 'L' }], anim: [true] }] })
    expect(s.version).toBe(2)
    expect(s.onboarded).toBe(true)
    expect(s.worlds).toEqual([])
    expect(s.projects[0]).toMatchObject({ title: 'Eski', format: '16:9', narrator: "Diktor yo'q", music: 'Quvnoq' })
  })
})

describe('ssenariy generatori', () => {
  it('davomiylikka qarab sahnalar soni', () => {
    expect([1, 3, 5, 10, 15].map(sceneCount)).toEqual([4, 5, 6, 8, 10])
    const chars = generateCharacters('Ali ismli bola haqida ertak', 'Bolalar')
    expect(chars[0].name).toBe('Ali')
    for (const d of [1, 3, 5, 10, 15]) {
      const sc = generateScript('test haqida', 'Multfilm', d, chars)
      expect(sc).toHaveLength(sceneCount(d))
      expect(sc.every((s) => s.regens === 0 && typeof s.look === 'number')).toBe(true)
    }
    expect(generateScript('Non haqida reklama', 'Reklama', 1, chars)[0].line).toContain('Diktor')
  })
  it('deterministik va mavzu ajratish', () => {
    const c = generateCharacters('x haqida', 'Kattalar')
    expect(generateScript('x haqida', 'Multfilm', 3, c).map((s) => s.action)).toEqual(generateScript('x haqida', 'Multfilm', 3, c).map((s) => s.action))
    expect(topicFrom('Bolalar uchun halol mehnat haqida ertak')).toBe('halol mehnat')
    expect(topicFrom('')).toBe("do'stlik")
    expect(topicFrom('Ali ismli bola haqida ertak')).toBe("do'stlik")
    expect(topicFrom('Zarina nomli qiz va kuchukcha haqida')).toBe('kuchukcha')
    expect(topicFrom('Ali ismli bola va mushukcha haqida halol mehnat haqida ertak')).toBe('halol mehnat')
  })
  it("o'z ssenariyini sahnalarga bo'ladi", () => {
    const sc = parseScript("SAHNA 1. Hovli, tong\nAli uyg'onadi.\nAli: Salom!\n\nSAHNA 2. Bog'\nAli olma teradi.")
    expect(sc).toHaveLength(2)
    expect(sc[0]).toMatchObject({ place: 'Hovli, tong', action: "Ali uyg'onadi.", line: 'Ali: Salom!' })
    expect(sc[1].place).toBe("Bog'")
    expect(parseScript('Birinchi gap. Ikkinchi gap! Uchinchi?')).toHaveLength(3)
    expect(parseScript('')).toEqual([])
    expect(parseScript(Array.from({ length: 30 }, (_, i) => `Sahna ${i}`).join('\n\n'))).toHaveLength(12)
  })
  it('AI tuzatish sahnani yangilaydi', () => {
    const s = { id: 's', place: 'Bog', action: 'Ali yuguradi.', line: '', look: 1, regens: 0 }
    const r = reviseScene(s, 'mushukcha ham kulsin')
    expect(r.action).toBe('Ali yuguradi. Mushukcha ham kulsin.')
    expect(r.look).toBe(2)
    expect(reviseScene(s, '   ')).toBe(s)
  })
})

describe('narx', () => {
  it('rejimlar va hisob', () => {
    expect(sceneCost(1, 4, true)).toBe(Math.round(15 * ANIM_PER_SEC))
    expect(sceneCost(1, 4, false)).toBe(Math.round(15 * IMAGE_PER_SEC))
    expect(totalCost(3, animFor('full', 5))).toBeGreaterThan(totalCost(3, animFor('mixed', 5)))
    expect(totalCost(3, animFor('mixed', 5))).toBeGreaterThan(totalCost(3, animFor('hybrid', 5)))
    expect(totalCost(1, [])).toBe(0)
    expect(modeOf(animFor('full', 4))).toBe('full')
    expect(modeOf(animFor('hybrid', 4))).toBe('hybrid')
    expect(modeOf(animFor('mixed', 4))).toBe('mixed')
    expect(modeOf([true, true, false, false])).toBe('custom')
    expect(MODES.map((m) => m.perMin)).toEqual([18, 51, 84])
  })
  it('tariflar mantiqiy', () => {
    expect(PLANS.map((p) => p.maxDuration)).toEqual([1, 5, 15])
    expect(maxWorlds('free')).toBe(1)
    expect(maxWorlds('studio')).toBe(Infinity)
    // obunada 1 kredit paketdan arzon bo'lishi kerak
    for (const p of PLANS.filter((x) => x.price)) expect(p.price / p.credits).toBeLessThan(1000)
  })
})

describe('shablonlar va matnlar', () => {
  it("shablonlar to'g'ri", () => {
    const ids = new Set(TEMPLATES.map((t) => t.id))
    expect(ids.size).toBe(TEMPLATES.length)
    for (const t of TEMPLATES) {
      expect(STYLES).toContain(t.style)
      expect(FORMATS.map((f) => f.id)).toContain(t.format)
      expect(NARRATORS).toContain(t.narrator)
      expect(MUSICS).toContain(t.music)
      expect(t.idea.length).toBeGreaterThanOrEqual(8)
    }
  })
  it('ssenariy va post matni', () => {
    const t = scriptToText({ title: 'Test', duration: 1, language: "O'zbek", style: 'Anime', characters: [{ name: 'Ali', desc: 'bola', voice: 'Bola ovozi' }], scenes: [{ place: 'Bog', action: 'A', line: 'L' }] })
    expect(t).toContain('SAHNA 1. Bog')
    expect(t).toContain('- Ali (Bola ovozi): bola')
    const post = postText({ title: 'Ertak', type: 'Multfilm', language: "O'zbek", scenes: [{ id: 's', place: '', action: 'x'.repeat(200), line: '', look: 0, regens: 0 }] }, 1)
    expect(post).toContain('«Ertak»')
    expect(post).toContain('#multfilm')
    expect(post).toContain('...')
    expect(postText({ title: 'A', type: 'Reklama', language: "O'zbek", scenes: [] }, -1)).toContain('#reklama')
  })
})
