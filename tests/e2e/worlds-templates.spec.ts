import { test, expect, seed } from './fixtures'

test.describe('Shablonlar', () => {
  test('turkum, qidiruv, ko\'rish va shu shablon bilan yaratish', async ({ page }) => {
    await page.goto('/templates')
    const cards = page.getByTestId('template-card')
    const all = await cards.count()
    expect(all).toBeGreaterThanOrEqual(12)
    await page.getByRole('tab', { name: 'Biznes' }).click()
    await expect(cards).toHaveCount(3)
    await page.getByRole('tab', { name: 'Hammasi' }).click()
    await expect(cards).toHaveCount(all)
    await page.getByLabel('Shablon qidirish').fill("navro'z")
    await expect(cards).toHaveCount(1)
    await page.getByLabel('Shablon qidirish').fill('yoqbunday')
    await expect(page.getByText('Hech narsa topilmadi')).toBeVisible()
    await page.getByLabel('Shablon qidirish').fill('')
    for (const c of ['Ertaklar', "Ta'lim", 'Bayramlar', 'Tarix', 'Seriyalar']) {
      await page.getByRole('tab', { name: c }).click()
      expect(await cards.count()).toBeGreaterThan(0)
    }
    await page.getByRole('tab', { name: 'Hammasi' }).click()
    await cards.filter({ hasText: 'Novvoyxona reklamasi' }).click()
    const dlg = page.getByRole('dialog', { name: 'Novvoyxona reklamasi' })
    await expect(dlg.getByTestId('video-preview')).toBeVisible()
    await dlg.getByRole('button', { name: 'Shu shablon bilan yaratish' }).click()
    await expect(page).toHaveURL(/\/create\?template=tp-non/)
    await expect(page.locator('#idea')).toHaveValue('Issiq tandir noni haqida reklama')
    await expect(page.getByRole('button', { name: 'Reklama', exact: true })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByRole('radiogroup', { name: 'Format' }).getByRole('radio', { name: /9:16/ })).toHaveAttribute('aria-checked', 'true')
  })

  test('tarifdan uzun shablon tarif chegarasiga moslanadi', async ({ page }) => {
    await page.goto('/create?template=tp-ipak')
    await expect(page.getByRole('button', { name: /1 daq/ })).toHaveAttribute('aria-pressed', 'true')
  })
})

test.describe('Olamlar', () => {
  test("yaratish, limit, nom, yangi epizod, o'chirish", async ({ page }) => {
    await page.goto('/worlds')
    await expect(page.getByText('Birinchi olamingizni yarating')).toBeVisible()
    await page.getByRole('button', { name: 'Olam yaratish' }).click()
    const dlg = page.getByRole('dialog', { name: 'Yangi olam' })
    await expect(dlg.getByRole('button', { name: 'Yaratish' })).toBeDisabled()
    await page.locator('#world-new-name').fill("Momiqning sarguzashtlari")
    await page.locator('#world-hero').fill('Momiq')
    await dlg.getByRole('button', { name: 'Anime' }).click()
    await dlg.getByRole('button', { name: 'Kattalar' }).click()
    await dlg.getByRole('button', { name: 'Yaratish' }).click()
    const card = page.getByTestId('world-card')
    await expect(card).toHaveCount(1)
    await expect(card).toContainText('Anime · Kattalar · 0 ta epizod')
    await expect(card).toContainText('Momiq')
    await expect(card.getByRole('button', { name: 'Epizodlar' })).toBeDisabled()

    // bepul tarif: 1 ta olam
    await page.getByRole('button', { name: 'Yangi olam' }).click()
    await expect(page.getByText(/tarifida 1 ta olam/)).toBeVisible()
    await expect(page.getByRole('dialog')).toHaveCount(0)

    // nomini o'zgartirish
    await page.getByRole('button', { name: /nomini o'zgartirish/ }).click()
    await page.getByLabel('Yangi nom').fill('Momiq seriyasi')
    await page.getByRole('dialog').getByRole('button', { name: 'Saqlash' }).click()
    await expect(card).toContainText('Momiq seriyasi')

    // yangi epizod
    await card.getByRole('button', { name: 'Yangi epizod' }).click()
    await expect(page).toHaveURL(/\/create\?world=/)
    await expect(page.getByTestId('world-banner')).toContainText('Momiq seriyasi')
    await expect(page.getByTestId('world-banner')).toContainText('1-qism')
    await expect(page.getByRole('radiogroup', { name: 'Uslub' }).getByRole('radio', { name: 'Anime' })).toHaveAttribute('aria-checked', 'true')
    // olamdan chiqish
    await page.getByRole('button', { name: 'Olamdan chiqish' }).click()
    await expect(page.getByTestId('world-banner')).toHaveCount(0)

    // o'chirish
    await page.goto('/worlds')
    await page.getByRole('button', { name: "Momiq seriyasini o'chirish" }).click()
    await page.getByRole('dialog').getByRole('button', { name: "O'chirish" }).click()
    await expect(card).toHaveCount(0)
  })

  test('Studiya tarifida cheksiz olam', async ({ page }) => {
    await seed(page, { plan: 'studio' })
    await page.goto('/worlds')
    await expect(page.getByText(/0 \/ ∞ olam/)).toBeVisible()
    for (const n of ['Birinchi', 'Ikkinchi']) {
      await page.getByRole('button', { name: 'Yangi olam' }).click()
      await page.locator('#world-new-name').fill(n)
      await page.getByRole('dialog').getByRole('button', { name: 'Yaratish' }).click()
    }
    await expect(page.getByTestId('world-card')).toHaveCount(2)
  })
})

test.describe('Shaffof narx va obuna', () => {
  test('rejim narxlari, kredit tarixi va obunani bekor qilish', async ({ page }) => {
    await page.goto('/pricing')
    const prices = page.getByTestId('mode-prices')
    await expect(prices).toContainText('18')
    await expect(prices).toContainText('51')
    await expect(prices).toContainText('84')
    await page.getByTestId('plan-creator').getByRole('button', { name: 'Tanlash' }).click()
    await page.getByRole('dialog').getByRole('button', { name: /orqali to'lash/ }).click()
    await page.getByRole('button', { name: 'Davom etish' }).click()

    await page.goto('/profile')
    const ledger = page.getByTestId('ledger')
    await expect(ledger).toContainText('Ijodkor tarifi')
    await expect(ledger).toContainText('+110')
    await expect(ledger).toContainText('Xush kelibsiz bonusi')
    await page.getByRole('button', { name: 'Obunani bekor qilish' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Bekor qilish', exact: true }).click()
    await expect(page.getByRole('button', { name: 'Obunani bekor qilish' })).toBeVisible()
    await page.getByRole('button', { name: 'Obunani bekor qilish' }).click()
    await page.getByRole('dialog').getByRole('button', { name: 'Ha, bekor qilish' }).click()
    await expect(page.getByText('Obuna bekor qilindi')).toBeVisible()
    await expect(page.getByRole('button', { name: 'Obunani bekor qilish' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: /Tarif: Boshlang'ich/ })).toBeVisible()
    await expect(page.getByTestId('credit-badge')).toHaveText('140')
  })

  test("kredit tarixi 6 tadan ko'p bo'lsa — hammasini ko'rsatish", async ({ page }) => {
    await seed(page, { ledger: Array.from({ length: 9 }, (_, i) => ({ id: `l${i}`, ts: Date.now() - i * 1000, delta: -i, note: `Yozuv ${i}` })) })
    await page.goto('/profile')
    const ledger = page.getByTestId('ledger')
    await expect(ledger.locator('li')).toHaveCount(6)
    await ledger.getByRole('button', { name: 'Hammasi (9)' }).click()
    await expect(ledger.locator('li')).toHaveCount(9)
    await ledger.getByRole('button', { name: 'Kamroq' }).click()
    await expect(ledger.locator('li')).toHaveCount(6)
  })
})
