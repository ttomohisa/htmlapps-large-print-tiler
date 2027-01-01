'use strict'
// Requires Playwright. Run after building with node scripts/verify-ux.cjs [browser].
const { strict: assert } = require('node:assert')
const { pathToFileURL } = require('node:url')
const path = require('node:path')
const { chromium, firefox, webkit } = require('playwright')
const engine = process.argv[2] || 'chromium'
const sizes = [[320, 640], [390, 844], [844, 390], [981, 870], [1024, 768], [1360, 900]]
const entry = path.resolve(__dirname, '..', 'dist', 'index.html')

async function checkLoadNotice(page, width, expectedControls = []) {
  const toast = page.locator('#appToast.show[data-tone="success"]')
  await toast.waitFor({ state: 'visible' })
  await page.waitForFunction(() => {
    const el = document.querySelector('#appToast')
    return el.dataset.tone === 'success' && el.innerText.trim() && Number(getComputedStyle(el).opacity) > .9
  })
  const result = await toast.evaluate((el, expectedControls) => {
    const t = el.getBoundingClientRect()
    const header = document.querySelector('.app-header').getBoundingClientRect()
    const bar = document.querySelector('#mobileActionBar').getBoundingClientRect()
    const covered = expectedControls.filter(selector => {
      const b = document.querySelector(selector).getBoundingClientRect()
      return !b.width || !b.height || b.top < header.bottom || b.bottom > bar.top
    })
    const collisions = []
    for (const item of document.querySelectorAll('.brand-mark,.brand-copy,#sourceWidth,#sourceHeight,#fileName,#paperPreset,#margin,#overlap,.assembly-map-toggle,#exportFilenameSummary,#mobilePreviewButton,#mobileExportButton,#languageButton,#helpButton')) {
      if (item.disabled || !item.getClientRects().length) continue
      if (getComputedStyle(item).opacity === '0') continue
      const b = item.getBoundingClientRect()
      if (b.width < 4 || b.height < 4 || b.bottom < 0 || b.top > innerHeight) continue
      const w = Math.min(b.right, t.right) - Math.max(b.left, t.left)
      const h = Math.min(b.bottom, t.bottom) - Math.max(b.top, t.top)
      if (w > 1 && h > 1) collisions.push(item.id || item.className)
    }
    return {
      inHeader: t.bottom <= header.bottom + 1,
      collisions, covered, text: el.innerText.trim(), hit: getComputedStyle(el).pointerEvents,
      fits: t.width > 50 && t.height > 8 && t.x >= -1 && t.right <= innerWidth + 1 &&
        t.top >= -1 && t.bottom <= innerHeight + 1 && el.scrollWidth <= el.clientWidth + 1,
    }
  }, expectedControls)
  assert.deepEqual(result.collisions, [], 'A toast covers a control at ' + width + 'px')
  assert.deepEqual(result.covered, [], 'A control is behind the header or mobile action bar')
  assert.equal(result.inHeader, width <= 980 || page.viewportSize().height < 900, 'Load notice placement at ' + width + 'px')
  assert(result.fits && result.text)
  assert.equal(result.hit, 'none')
}

async function run() {
  const browser = await ({ chromium, firefox, webkit })[engine].launch()
  try {
    for (const [width, height] of sizes) {
      for (const language of ['ja-JP', 'en-US']) {
        const touch = width <= 980
        const context = await browser.newContext({
          viewport: { width, height }, hasTouch: touch, locale: language,
          isMobile: touch && engine !== 'firefox', reducedMotion: 'reduce',
        })
        try {
          const page = await context.newPage()
          page.setDefaultTimeout(13000)
          const issues = []
          page.on('pageerror', e => issues.push(e.message))
          page.on('console', message => { if (message.type() === 'error') issues.push(message.text()) })
          await page.goto(pathToFileURL(entry).href, { waitUntil: 'load' })
          const get = s => page.locator(s).first()
          const press = item => touch ? item.tap() : item.click()
          const lang = get('[data-bk-action="language"]:visible')
          await lang.waitFor({ state: 'visible' })
          if (!(await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2))) {
            await press(lang)
          }
          await page.waitForTimeout(320)
          assert((await page.locator('html').getAttribute('lang')).startsWith(language.slice(0, 2)))
          const file = await page.evaluate(() => {
            const canvas = document.createElement('canvas')
            canvas.width = 480
            canvas.height = 360
            canvas.getContext('2d').fillRect(8, 8, 180, 64)
            return canvas.toDataURL('image/png').split(',')[1]
          }).then(data => ({ name: 'test.png', mimeType: 'image/png', buffer: Buffer.from(data, 'base64') }))
          await get('#sourceFile').setInputFiles(file)
          await checkLoadNotice(page, width)
          const titleOpacity = await get('.brand-copy').evaluate(el => {
            window.AppToast.dismiss()
            return getComputedStyle(el).opacity
          })
          assert.equal(titleOpacity, '1', 'Dismissing the notice should immediately restore the title')
          // Start the PDF in Original mode even after testing an image with no density metadata.
          await page.evaluate(() => localStorage.clear())
          await page.reload()
          await get('#sourceFile').setInputFiles(path.resolve(__dirname, '..', 'tests/fixtures/single.pdf'))
          await get('#pdfPreviewCanvas[data-render-state="ready"]').waitFor()
          await checkLoadNotice(page, width, width === 390 ? ['#margin', '#overlap'] : [])
          if (width === 390) {
            await press(get('#mobilePreviewButton'))
            await checkLoadNotice(page, width, ['.assembly-map-toggle'])
            await get('#exportFilenameSummary').evaluate(el => el.scrollIntoView({ block: 'center' }))
            await checkLoadNotice(page, width, ['#exportFilenameSummary'])
            // Switching languages repaints the preview. Reload while that work is in flight.
            await press(lang)
            await page.reload()
            await lang.waitFor()
            assert.equal(await get('html').getAttribute('lang'), language === 'ja-JP' ? 'en' : 'ja')
          }
          assert.deepEqual(issues, [])
          console.log('PASS', engine, width, height, language)
        } finally {
          await context.close()
        }
      }
    }
  } finally {
    await browser.close()
  }
}

run().catch(error => {
  console.error(error)
  process.exitCode = 1
})
