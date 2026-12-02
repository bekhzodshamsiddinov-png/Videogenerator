import { test, expect, seed } from './fixtures'

test.describe('Avtopilot', () => {
  test('bosh sahifadan ochiladi, reja tuziladi va navbat ishga tushadi', async ({ page }) => {
    await seed(page, { plan: 'auto', credits: 150 })
    await page.goto('/')
    await page.getByTestId('landing-autopilot-cta').click()
    await expect(page).toHaveURL(/\/autopilot$/)
    await expect(page.getByRole('heading', { name: 'Kanalingiz uchun video zavodi' })).toBeVisible()

    await page.getByTestId('niche-tarix').click()
    await page.getByRole('radiogroup', { name: 'Video uzunligi' }).getByRole('button', { name: '30 daq' }).click()
    await page.getByRole('radiogroup', { name: 'Oyiga videolar soni' }).getByRole('button', { name: '8 ta video' }).click()
    await page.getByTestId('auto-make-plan').click()
    const plan = page.getByTestId('content-plan')
    await expect(plan.locator('li')).toHaveCount(8)

    // sarlavhani tahrirlash va bittasini olib tashlash
    await page.getByLabel('1-video sarlavhasi').fill('Amir Temur: mening sarlavham')
    await plan.getByRole('button', { name: 'Rejadan olib tashlash' }).last().click()
    await expect(plan.locator('li')).toHaveCount(7)

    await page.getByTestId('auto-launch').click()
    const queue = page.getByTestId('auto-queue')
    await expect(queue.getByTestId('auto-item')).toHaveCount(7)
    await expect(page.getByTestId('auto-quota')).toContainText('7 / 30')
    await expect(page.getByTestId('auto-quota')).toContainText('210 / 900')

    // birinchi video tayyor bo'ladi
    await expect(queue.getByTestId('auto-item').first()).toContainText(/Tayyor|Joylashga tayyor/, { timeout: 15000 })
    await queue.getByTestId('auto-item').first().click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toContainText('Amir Temur: mening sarlavham')
    await expect(dialog.getByTestId('platform-text')).toContainText('sun\'iy intellekt')
    await expect(dialog).toContainText('00:00')
    await dialog.getByRole('button', { name: 'Sarlavhani nusxalash' }).dispatchEvent('click')
    await expect(page.getByText('Sarlavha nusxalandi').or(page.getByText("Nusxalab bo'lmadi"))).toBeVisible()
    await page.keyboard.press('Escape')

    // pauza va davom ettirish
    await page.getByTestId('auto-pause').click()
    await expect(page.getByTestId('auto-resume')).toBeVisible()
    await page.getByTestId('auto-resume').click()
    await expect(page.getByTestId('auto-pause')).toBeVisible()

    // qayta yuklashdan keyin saqlanadi
    await page.reload()
    await expect(page.getByTestId('auto-queue').getByTestId('auto-item')).toHaveCount(7)

    // Videolar sahifasida Avtopilot filtri
    await page.goto('/videos')
    await page.getByRole('tab', { name: 'Avtopilot' }).click()
    await expect(page.getByTestId('project-card')).toHaveCount(7)
  })

  test('bepul tarifda uzun video qulflangan va tarifga yo\'naltiradi', async ({ page }) => {
    await seed(page, {})
    await page.goto('/autopilot')
    await page.getByRole('radiogroup', { name: 'Video uzunligi' }).getByRole('button', { name: '1.5 soat' }).click()
    await expect(page.getByRole('dialog')).toContainText('Avtopilot Max')
    await page.getByTestId('upsell-pricing').click()
    await expect(page).toHaveURL(/\/pricing#avtopilot$/)
    await expect(page.getByTestId('plan-automax')).toBeVisible()
  })

  test('limitdan oshsa ishga tushirmaydi', async ({ page }) => {
    await seed(page, {})
    await page.goto('/autopilot')
    await page.getByRole('radiogroup', { name: 'Video uzunligi' }).getByRole('button', { name: '5 daq' }).click()
    await page.getByTestId('auto-make-plan').click()
    await expect(page.getByTestId('content-plan').locator('li')).toHaveCount(1)
    await page.getByTestId('auto-launch').click()
    await expect(page.getByTestId('auto-queue')).toBeVisible()
    // yangi reja — limit tugagan
    await page.getByTestId('auto-new-plan').click()
    await page.getByTestId('auto-make-plan').click()
    await page.getByTestId('auto-launch').click()
    await expect(page.getByRole('dialog', { name: 'Tarif limiti' })).toBeVisible()
  })
})
