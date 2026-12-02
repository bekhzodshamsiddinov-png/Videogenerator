import { describe, expect, it } from 'vitest'
import { AUTO_LIMITS, autoSceneCount, longScript, planTitles, platformText, scheduleDates, NICHES } from '../../src/lib/autopilot'
import { sanitizeAuto, sanitizeState } from '../../src/lib/storage'
import { chapterLines } from '../../src/pages/Autopilot'

describe('avtopilot', () => {
  it('har bir yo\'nalish uchun 30 ta takrorlanmas sarlavha', () => {
    for (const n of NICHES) {
      const t = planTitles({ niche: n.id, customTopic: '' }, 30)
      expect(t).toHaveLength(30)
      expect(new Set(t).size).toBe(30)
      t.forEach((x) => expect(x.length).toBeLessThanOrEqual(80))
    }
  })

  it('uzun video ssenariysi: sahnalar soni chegaralangan, boblar tartibda', () => {
    expect(autoSceneCount(5)).toBe(6)
    expect(autoSceneCount(90)).toBe(108)
    expect(autoSceneCount(600)).toBe(120)
    const { scenes, chapters } = longScript('Amir Temur', 'tarix', 60)
    expect(scenes).toHaveLength(72)
    expect(chapters.length).toBeGreaterThan(2)
    expect(scenes[0].place.startsWith(chapters[0])).toBe(true)
    expect(scenes[scenes.length - 1].place.startsWith(chapters[chapters.length - 1])).toBe(true)
  })

  it('YouTube boblari 00:00 dan boshlanadi', () => {
    const l = chapterLines(['A', 'B', 'C', 'D'], 90)
    expect(l[0]).toBe('00:00 A')
    expect(l[2]).toBe('45:00 C')
    expect(chapterLines(['A', 'B'], 120)[1]).toBe('1:00:00 B')
  })

  it('AI belgisi tavsifga qo\'shiladi', () => {
    expect(platformText({ title: 'X', duration: 10 }, 'ertak', 'youtube', true).description).toContain("sun'iy intellekt")
    expect(platformText({ title: 'X', duration: 10 }, 'ertak', 'tiktok', false).description).not.toContain("sun'iy intellekt")
  })

  it('jadval: belgilangan soatda, ketma-ket kunlarda', () => {
    const start = new Date(2026, 11, 1, 10).getTime()
    const d = scheduleDates(3, 30, '18:00', start)
    expect(d[0]).toBe(start)
    expect(new Date(d[1]).getDate()).toBe(2)
    expect(new Date(d[1]).getHours()).toBe(18)
  })

  it('limitlar: $100 tarif — 30 video / 900 daqiqa, Max — 30 × 90 daqiqa sig\'adi', () => {
    expect(AUTO_LIMITS.auto.videos).toBe(30)
    expect(AUTO_LIMITS.auto.minutes).toBe(900)
    expect(30 * 90).toBeLessThanOrEqual(AUTO_LIMITS.automax.minutes)
    expect(AUTO_LIMITS.automax.maxLen).toBeGreaterThanOrEqual(90)
  })

  it('buzilgan sozlamalar tozalanadi', () => {
    const a = sanitizeAuto({ niche: 'x'.repeat(100), platforms: ['youtube', 'evil', 'youtube'], length: 9999, perMonth: -1, connected: { tiktok: true, hack: true } })!
    expect(a.niche.length).toBeLessThanOrEqual(40)
    expect(a.platforms).toEqual(['youtube'])
    expect(a.length).toBe(10)
    expect(a.perMonth).toBe(30)
    expect(a.connected).toEqual({ tiktok: true })
    expect(sanitizeState({ version: 2, usage: { month: '1999-01', videos: 50, minutes: 9 } }).usage.videos).toBe(0)
  })
})
