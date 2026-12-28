import { boxProxy, UNREACHABLE } from './box-route.mjs'

const TIMEOUT_MS = 15_000
const TEXT_LIMIT = 6_000
const PROBLEM_LIMIT = 10
const VIEWPORT = { width: 1280, height: 800 }

/** Where a step finds its element: a CSS selector when it starts with `css=`, otherwise what the person reads on the
 *  page, as a button's or link's name, a field's label or placeholder, or plain text. */
function find(page, target) {
  if (target.startsWith('css=')) return page.locator(target.slice(4)).first()
  return page
    .getByRole('button', { name: target })
    .or(page.getByRole('link', { name: target }))
    .or(page.getByLabel(target))
    .or(page.getByPlaceholder(target))
    .or(page.getByText(target, { exact: true }))
    .first()
}

const STEPS = {
  go: (page, step, origin) => {
    const url = new URL(step.target || '/', origin)
    if (url.origin !== origin) throw new Error(`${url.origin} is not the preview, so it was not opened.`)
    return page.goto(url.href, { waitUntil: 'load' })
  },
  click: (page, step) => find(page, step.target).click(),
  type: (page, step) => find(page, step.target).fill(step.text ?? ''),
  press: (page, step) => page.keyboard.press(step.target || step.text),
  wait: (page, step) =>
    page
      .getByText(step.target || step.text)
      .first()
      .waitFor(),
}

/** Why a step failed, in words: a wait that ran out says what was not found. */
function reasonOf(error, step) {
  if (error?.name === 'TimeoutError') {
    const seconds = TIMEOUT_MS / 1000
    return step.do === 'wait'
      ? `"${step.target || step.text}" did not show within ${seconds} seconds.`
      : `Nothing on the page matched "${step.target}" within ${seconds} seconds.`
  }
  return firstLine(error)
}

/** An error's first line, cut short enough to read in a card. */
function firstLine(error) {
  return String(error?.message ?? error)
    .split('\n')[0]
    .slice(0, 300)
}

/** Where the page's requests go. With `box`, to that sandbox only. Otherwise through the egress proxy
 *  (`EGRESS_PROXY`), which lets them reach public hosts over HTTPS and no private address, frames and subresources
 *  included: a deployed preview opened here reaches nothing on the networks the browser sits on. */
async function routeOf(box) {
  if (box) return boxProxy(box)
  const egress = process.env.EGRESS_PROXY
  return egress ? { proxy: { server: egress }, close: async () => {} } : null
}

/** Each step in order, in a fresh page on the preview, stopping at the first that fails. Navigation away from the
 *  preview's origin is refused, so the page cannot be steered elsewhere. With `box`, the preview is an app running in
 *  that sandbox, opened as `localhost`. When the first page does not open, the answer says why and has no picture. */
export async function browse(browser, { url, steps = [], box = '' }) {
  const origin = new URL(url).origin
  const proxied = await routeOf(box)
  const context = await browser.newContext({ viewport: VIEWPORT, ...(proxied && { proxy: proxied.proxy }) })
  const problems = []
  let failed = null
  let away = ''
  try {
    const page = await context.newPage()
    page.setDefaultTimeout(TIMEOUT_MS)
    page.on('console', (message) => {
      if (message.type() === 'error' && problems.length < PROBLEM_LIMIT) problems.push(message.text().slice(0, 300))
    })
    page.on('pageerror', (error) => problems.length < PROBLEM_LIMIT && problems.push(String(error).slice(0, 300)))
    // Only page loads are checked: a preview's scripts, styles and images come from anywhere it likes.
    await page.route('**/*', (route) => {
      const request = route.request()
      if (request.resourceType() !== 'document') return route.fallback()
      const leaves = request.isNavigationRequest() && request.frame() === page.mainFrame()
      if (!leaves || new URL(request.url()).origin === origin) return route.fallback()
      away = request.url()
      return route.abort('blockedbyclient')
    })
    try {
      const response = await page.goto(url, { waitUntil: 'load' })
      const unreachable = box && response?.headers()[UNREACHABLE]
      if (unreachable) return { unopened: `nothing is listening on ${origin} (${unreachable})` }
    } catch (error) {
      return { unopened: firstLine(error) }
    }
    for (const [index, step] of steps.entries()) {
      const run = STEPS[step.do]
      try {
        if (!run) throw new Error(`"${step.do}" is not a step. Use go, click, type, press or wait.`)
        await run(page, step, origin)
        await page.waitForLoadState('load')
        if (away) throw new Error(`It leads away from the preview, to ${away}, so it was not opened.`)
      } catch (error) {
        if (away && page.url().startsWith('chrome-error:')) await page.goBack().catch(() => {})
        failed = { step: index + 1, reason: reasonOf(error, step) }
        break
      }
    }
    const [shot, text, title] = await Promise.all([
      page.screenshot({ type: 'png' }),
      page.evaluate(() => document.body?.innerText ?? ''),
      page.title(),
    ])
    return {
      png: `data:image/png;base64,${shot.toString('base64')}`,
      url: page.url(),
      title,
      text: text.slice(0, TEXT_LIMIT),
      problems,
      failed,
    }
  } finally {
    await context.close()
    await proxied?.close()
  }
}
