const TIMEOUT_MS = 30_000

/** The page of jobs, opened fresh for each one and closed after, so one job never leaks into the next. */
async function inPage(browser, origin, work) {
  const page = await browser.newPage()
  try {
    page.setDefaultTimeout(TIMEOUT_MS)
    await page.goto(`${origin}/`)
    await page.waitForFunction(() => 'renderer' in window)
    return await work(page)
  } finally {
    await page.close()
  }
}

/** The names of the jobs the page has. */
export function jobNames(browser, origin) {
  return inPage(browser, origin, (page) => page.evaluate(() => window.renderer.jobs))
}

/** A job run in its own page: its answer. A job that draws something answers `{ screenshot: selector }`, and the
 *  answer becomes a PNG of that element, as a data URL. */
export function runJob(browser, origin, name, input) {
  return inPage(browser, origin, async (page) => {
    const answer = await page.evaluate(([job, data]) => window.renderer.run(job, data), [name, input])
    if (!answer || typeof answer.screenshot !== 'string') return answer
    const shot = await page.locator(answer.screenshot).screenshot({ type: 'png' })
    return { png: `data:image/png;base64,${shot.toString('base64')}` }
  })
}
