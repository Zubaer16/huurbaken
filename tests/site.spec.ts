import { expect, test } from '@playwright/test'

const labels = {
  nl: {
    heading: 'Verkoop uw pand terwijl de huurders blijven.',
    skip: 'Naar de inhoud',
    menu: 'Sitemenu',
    process: 'Hoe het werkt',
    question: 'Hoe beoordelen jullie een pand?',
    name: 'Volledige naam',
    location: 'Plaats of postcode',
    email: 'E-mailadres',
    property: 'Type pand',
    send: 'Verstuur aanvraag',
    pending: 'Bezig met versturen…',
    invalid: 'Controleer de gemarkeerde velden en probeer het opnieuw.',
    success: 'Uw aanvraag is ontvangen.',
    unavailable: 'We konden uw aanvraag niet opslaan. Probeer het zo nog eens.',
    noScript: 'Schakel JavaScript in om uw aanvraag te versturen.',
  },
  en: {
    heading: 'Sell your property with tenants in place.',
    skip: 'Skip to content',
    menu: 'Site menu',
    process: 'How it works',
    question: 'How do you assess a property?',
    name: 'Full name',
    location: 'Town or postcode',
    email: 'Email',
    property: 'Property type',
    send: 'Send enquiry',
    pending: 'Sending…',
    invalid: 'Check the highlighted fields and try again.',
    success: 'Your enquiry has been received.',
    unavailable: 'We couldn’t save your enquiry. Please try again in a moment.',
    noScript: 'Enable JavaScript to send your enquiry.',
  },
} as const

for (const locale of ['nl', 'en'] as const) {
  const copy = labels[locale]

  for (const width of [320, 390, 768, 1024, 1440, 1920]) {
    test(`${locale} fits at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 })
      await page.goto(`/${locale}`)
      await expect(
        page.getByRole('heading', { name: copy.heading }),
      ).toBeVisible()
      await expect(page.locator('html')).toHaveAttribute('lang', locale)
      await expect
        .poll(() =>
          page.evaluate(async () => {
            await document.fonts.ready
            return (
              document.documentElement.scrollWidth <=
              document.documentElement.clientWidth
            )
          }),
        )
        .toBe(true)
      await expect
        .poll(() =>
          page
            .locator('.hero-image img')
            .evaluate((img: HTMLImageElement) => img.naturalWidth),
        )
        .toBeGreaterThan(0)
      const canonical = await page
        .locator('link[rel="canonical"]')
        .getAttribute('href')
      expect(new URL(canonical!).pathname).toBe(`/${locale}`)
      await expect(page.locator('link[hreflang="nl"]')).toHaveCount(1)
      await expect(page.locator('link[hreflang="en"]')).toHaveCount(1)
    })
  }

  test(`${locale} keyboard, mobile menu and FAQ`, async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 })
    await page.goto(`/${locale}`)
    const skip = page.getByRole('link', { name: copy.skip })
    await expect(skip).toHaveCSS('clip-path', 'inset(50%)')
    await page.keyboard.press('Tab')
    await expect(skip).toBeFocused()
    await expect(skip).toHaveCSS('clip-path', 'none')
    await page.keyboard.press('Enter')
    await expect(page.locator('main')).toBeFocused()

    const menu = page.getByRole('button', { name: copy.menu })
    await menu.press('Enter')
    await expect(menu).toHaveAttribute('aria-expanded', 'true')
    await page.keyboard.press('Escape')
    await expect(menu).toHaveAttribute('aria-expanded', 'false')
    await expect(menu).toBeFocused()
    await menu.click()
    await page.getByRole('link', { name: copy.process, exact: true }).click()
    await expect(page.locator('#process')).toBeFocused()
    await expect(menu).toHaveAttribute('aria-expanded', 'false')

    const question = page.locator('summary').filter({ hasText: copy.question })
    await question.press('Enter')
    await expect(
      page.locator('details').filter({ hasText: copy.question }),
    ).toHaveAttribute('open', '')
  })

  test(`${locale} form locks during submission and keeps data on error`, async ({
    page,
  }) => {
    let submissions = 0
    const submittedIds: string[] = []
    let allowResponse!: () => void
    const pendingResponse = new Promise<void>((resolve) => {
      allowResponse = resolve
    })
    await page.route('**/api/enquiries', async (route) => {
      const payload = route.request().postDataJSON()
      submittedIds.push(payload.requestId)
      submissions++
      if (submissions === 1) {
        await pendingResponse
        await route.fulfill({ status: 503, json: { error: 'unavailable' } })
      } else {
        await route.fulfill({ status: 201, json: { ok: true } })
      }
    })
    await page.goto(`/${locale}`)
    const button = page.getByRole('button', { name: copy.send })
    const name = page.getByRole('textbox', { name: copy.name, exact: true })
    await expect(name).toHaveAttribute('required', '')
    await button.click()
    await expect(page.locator('form').getByRole('alert')).toHaveText(
      copy.invalid,
    )
    await expect(name).toBeFocused()
    expect(submissions).toBe(0)

    await name.fill('Fictional Owner')
    await page.getByRole('textbox', { name: copy.location }).fill('Leipzig')
    await page
      .getByRole('textbox', { name: copy.email, exact: true })
      .fill('fictional@example.com')
    await page
      .getByRole('combobox', { name: copy.property })
      .selectOption('building')
    await button.click()
    try {
      await expect.poll(() => submissions).toBe(1)
      await expect(page.getByRole('status')).toHaveText(copy.pending)
      await expect(name).toBeDisabled()
      await expect(
        page.getByRole('button', { name: copy.pending }),
      ).toBeDisabled()
      await page.keyboard.press('Enter')
    } finally {
      allowResponse()
    }

    await expect(page.locator('form').getByRole('alert')).toHaveText(
      copy.unavailable,
    )
    await expect(name).toHaveValue('Fictional Owner')
    await expect(name).toBeEnabled()
    await button.click()
    await expect(page.getByRole('status')).toHaveText(copy.success)
    await expect(name).toHaveValue('')
    expect(submissions).toBe(2)
    expect(submittedIds[0]).toBe(submittedIds[1])
  })

  test(`${locale} focuses the first field rejected by the server`, async ({
    page,
  }) => {
    await page.route('**/api/enquiries', (route) =>
      route.fulfill({
        status: 400,
        json: { error: 'invalid', fields: ['propertyType', 'email'] },
      }),
    )
    await page.goto(`/${locale}`)
    await page
      .getByRole('textbox', { name: copy.name, exact: true })
      .fill('Fictional Owner')
    await page.getByRole('textbox', { name: copy.location }).fill('Leipzig')
    const email = page.getByRole('textbox', { name: copy.email, exact: true })
    await email.fill('fictional@example.com')
    await page
      .getByRole('combobox', { name: copy.property })
      .selectOption('apartment')
    await page.getByRole('button', { name: copy.send }).click()
    await expect(email).toBeFocused()
    await expect(email).toHaveAttribute('aria-invalid', 'true')
    await expect(page.locator('form').getByRole('alert')).toHaveText(
      copy.invalid,
    )
  })

  test(`${locale} blocks native submission with JavaScript disabled`, async ({
    browser,
    baseURL,
  }) => {
    const page = await browser.newPage({ baseURL, javaScriptEnabled: false })
    const submissions: string[] = []
    page.on('request', (request) => {
      if (request.url().includes('/api/enquiries'))
        submissions.push(request.method())
    })
    try {
      const response = await page.goto(`/${locale}`)
      expect(await response?.text()).toContain(
        `<noscript><p class="form-no-script">${copy.noScript}</p></noscript>`,
      )
      const form = page.locator('form')
      await expect(form).toHaveAttribute('method', 'post')
      await expect(form).toHaveAttribute('action', '/api/enquiries')
      await expect(
        page.getByRole('textbox', { name: copy.name, exact: true }),
      ).toBeDisabled()
      await expect(page.getByRole('button', { name: copy.send })).toBeDisabled()
      await page.keyboard.press('Enter')
      await expect(page).toHaveURL(new RegExp(`/${locale}$`))
      expect(submissions).toEqual([])
    } finally {
      await page.close()
    }
  })
}

test.describe('responsive hero image delivery', () => {
  test.use({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2.625 })

  test('mobile Chromium loads the AVIF hero without a duplicate WebP download', async ({
    page,
  }) => {
    const requests: string[] = []
    page.on('request', (request) => {
      const pathname = new URL(request.url()).pathname
      if (/^\/images\/leipzig-v[12]-/.test(pathname)) requests.push(pathname)
    })
    await page.goto('/nl')
    const image = page.locator('.hero-image img')
    await expect
      .poll(() =>
        image.evaluate(
          (img: HTMLImageElement) => img.complete && img.naturalWidth > 0,
        ),
      )
      .toBe(true)
    const current = await image.evaluate(
      (img: HTMLImageElement) => new URL(img.currentSrc).pathname,
    )
    expect(current).toMatch(/^\/images\/leipzig-v2-\d+\.avif$/)
    expect(requests).toEqual([current])
    await expect(image).toHaveAttribute('fetchpriority', 'high')
    await expect(
      page.locator('.hero-image source[type="image/avif"]'),
    ).toHaveCount(1)
    await expect(image).toHaveAttribute('src', '/images/leipzig-v1-768.webp')
  })
})

test('language switch changes the document language in both directions', async ({
  page,
}) => {
  await page.goto('/nl')
  await page.getByRole('link', { name: 'EN – English' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('link', { name: 'NL – Nederlands' }).click()
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
})

test('form stays disabled while the hydration scripts are blocked', async ({
  page,
}) => {
  await page.route(/\/_next\/static\/.*\.js(?:\?|$)/, (route) => route.abort())
  await page.goto('/en')
  await expect(page.locator('form')).toHaveAttribute('method', 'post')
  await expect(
    page.getByRole('textbox', { name: 'Full name', exact: true }),
  ).toBeDisabled()
  await expect(
    page.getByRole('button', { name: 'Send enquiry' }),
  ).toBeDisabled()
})

test('admin routes protect data and localize login while signed out', async ({
  page,
  request,
}) => {
  await page.goto('/admin/enquiries')
  await expect(page).toHaveURL(/\/admin\/en\/login/)
  await expect(
    page.getByRole('heading', { name: 'Sign in to view enquiries.' }),
  ).toBeVisible()
  await expect(page.locator('html')).toHaveAttribute('lang', 'en')
  await page.getByRole('link', { name: 'NL – Nederlands' }).click()
  await expect(page).toHaveURL(/\/admin\/nl\/login/)
  await expect(page.locator('html')).toHaveAttribute('lang', 'nl')
  await expect(
    page.getByRole('heading', { name: 'Log in om aanvragen te bekijken.' }),
  ).toBeVisible()
  await expect(page.getByLabel('Gebruikersnaam')).toBeVisible()
  await expect(page.getByLabel('Wachtwoord')).toBeVisible()
  await page.goto('/admin/nl/enquiries?page=2&size=50')
  await expect(page).toHaveURL(/\/admin\/nl\/login/)
  for (const locale of ['en', 'nl']) {
    const csv = await request.get(`/api/admin/export?locale=${locale}`)
    expect(csv.status()).toBe(401)
    expect(csv.headers()['cache-control']).toContain('no-store')
  }
  expect((await request.get('/api/reviewer/export')).status()).toBe(404)
})
