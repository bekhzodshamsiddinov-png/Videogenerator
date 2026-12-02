import { test, expect, isMobile } from './fixtures'

test.describe('Bosh sahifa', () => {
  test('hero formasi g\'oya bilan yaratish sahifasini ochadi', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('multfilmga')
    await page.locator('#hero-idea').fill('Mushukcha haqida ertak')
    await page.getByRole('button', { name: 'Bepul boshlash' }).first().click()
    await expect(page).toHaveURL(/\/create\?idea=/)
    await expect(page.locator('#idea')).toHaveValue('Mushukcha haqida ertak')
  })

  test('bo\'sh hero formasi ham ishlaydi', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: 'Bepul boshlash' }).first().click()
    await expect(page).toHaveURL(/\/create\?new=/)
  })

  test('namuna videoni ko\'rish va shunga o\'xshashini yaratish', async ({ page }) => {
    await page.goto('/')
    const hero = page.getByTestId('hero-player')
    await hero.getByRole('button', { name: 'Ijro etish' }).first().click()
    await hero.getByRole('button', { name: 'Pauza' }).click()
    await hero.getByRole('button', { name: 'Keyingi sahna' }).click()
    await expect(hero).toContainText('2/')
    await hero.getByRole('button', { name: 'Oldingi sahna' }).click()
    await expect(hero).toContainText('1/')
    const subs = hero.getByRole('button', { name: 'Subtitrlar' })
    await subs.click()
    await expect(subs).toHaveAttribute('aria-pressed', 'false')
    await subs.click()
    await expect(subs).toHaveAttribute('aria-pressed', 'true')

    const cards = page.getByTestId('example-card')
    await expect(cards).toHaveCount(6)
    for (let i = 0; i < 6; i++) {
      await cards.nth(i).click()
      await expect(page.getByRole('dialog')).toBeVisible()
      await page.keyboard.press('Escape')
      await expect(page.getByRole('dialog')).toBeHidden()
    }
    await cards.nth(1).click()
    await page.getByRole('button', { name: "Shunga o'xshash yaratish" }).click()
    await expect(page).toHaveURL(/\/create\?idea=/)
    await expect(page.locator('#idea')).toHaveValue(/quyosh tizimi/)
  })

  test('"Kimlar uchun" kartalari g\'oyani to\'ldiradi', async ({ page }) => {
    for (const name of ["O'qituvchilar", 'Ota-onalar', 'Biznes', 'Blogerlar']) {
      await page.goto('/')
      await page.getByRole('button', { name: new RegExp(`^${name} `) }).click()
      await expect(page).toHaveURL(/\/create\?idea=/)
      await expect(page.locator('#idea')).not.toHaveValue('')
    }
  })

  test('FAQ, maxfiylik, aloqa va CTA tugmalari', async ({ page }) => {
    await page.goto('/')
    const q = page.getByRole('button', { name: 'Narx qanday hisoblanadi?' })
    await expect(q).toHaveAttribute('aria-expanded', 'false')
    await q.click()
    await expect(q).toHaveAttribute('aria-expanded', 'true')
    await q.click()
    await expect(q).toHaveAttribute('aria-expanded', 'false')

    await page.getByRole('button', { name: 'Maxfiylik' }).click()
    await expect(page.getByRole('dialog', { name: 'Maxfiylik siyosati' })).toBeVisible()
    await page.getByRole('button', { name: 'Yopish' }).click()
    await page.getByRole('button', { name: 'Aloqa' }).click()
    const contact = page.getByRole('dialog', { name: 'Aloqa' })
    const [popup] = await Promise.all([page.waitForEvent('popup'), contact.getByRole('button', { name: /Telegram'da yozish/ }).click()])
    expect(popup.url()).toMatch(/^https:\/\/t\.me\//)
    await popup.close()
    await page.getByRole('button', { name: 'Yopish' }).click()

    await page.getByRole('button', { name: 'Boshlash', exact: true }).click()
    await expect(page).toHaveURL(/\/create/)
  })

  test('kredit belgisi narxlar sahifasini ochadi', async ({ page }) => {
    await page.goto('/')
    await page.getByTestId('credit-badge').click()
    await expect(page).toHaveURL(/\/pricing$/)
  })

  test('menyu orqali barcha sahifalarga o\'tish va orqaga qaytish', async ({ page }) => {
    await page.goto('/')
    const nav = isMobile(page) ? page.getByRole('navigation', { name: 'Pastki menyu' }) : page.getByRole('navigation', { name: 'Asosiy menyu' })
    await expect(nav).toBeVisible()
    const items = isMobile(page)
      ? [['Videolar', '/videos'], ['Shablonlar', '/templates'], ['Avtopilot', '/autopilot'], ['Yaratish', '/create'], ['Bosh', '/']]
      : [['Mening videolarim', '/videos'], ['Shablonlar', '/templates'], ['Olamlar', '/worlds'], ['Avtopilot', '/autopilot'], ['Narxlar', '/pricing'], ['Bosh sahifa', '/']]
    for (const [label, path] of items) {
      await nav.getByRole('button', { name: label, exact: true }).click()
      await expect(page).toHaveURL(new RegExp(`${path === '/' ? '/$' : path}`))
    }
    await page.getByTestId('profile-button').click()
    await expect(page).toHaveURL(/\/profile$/)
    if (!isMobile(page)) {
      await page.getByRole('button', { name: 'Video yaratish' }).click()
      await expect(page).toHaveURL(/\/create\?new=/)
    }
    await page.goBack()
    await expect(page).not.toHaveURL(/\/create/)
    await page.getByRole('button', { name: 'Bosh sahifa' }).first().click()
    await expect(page).toHaveURL(/\/$/)
  })

  test('bosh sahifadagi shablon va «Shablonlarni ko\'rish»', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByTestId('landing-template')).toHaveCount(8)
    await page.getByTestId('landing-template').first().click()
    await expect(page).toHaveURL(/\/create\?template=/)
    await expect(page.getByText('Shablon:')).toBeVisible()
    await page.goto('/')
    await page.getByRole('button', { name: /Shablonlarni ko'rish/ }).click()
    await expect(page).toHaveURL(/\/templates$/)
    await page.goto('/')
    await page.getByRole('button', { name: /Hammasi/ }).click()
    await expect(page).toHaveURL(/\/templates$/)
    await page.goto('/')
    await expect(page.getByRole('table', { name: 'Taqqoslash' })).toBeVisible()
  })

  test('noma\'lum sahifa bosh sahifani ko\'rsatadi', async ({ page }) => {
    await page.goto('/mavjud-emas')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('multfilmga')
  })

  test('gorizontal skroll yo\'q', async ({ page }) => {
    for (const r of ['/', '/create', '/videos', '/templates', '/worlds', '/pricing', '/profile']) {
      await page.goto(r)
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, r).toBeLessThanOrEqual(1)
    }
  })
})
