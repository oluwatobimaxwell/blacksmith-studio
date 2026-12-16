// Turns the screenshot masters into what the site serves: each PNG in captures/shots as a WebP in public/shots. Run
// after `npm run shots`:
//   npm run shots:webp
//
// Encoded by the Chrome installed on this machine, through Playwright.
import { chromium } from 'playwright'
import { readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { pngToWebp } from './utils/png-to-webp.mjs'

const SITE = join(dirname(fileURLToPath(import.meta.url)), '..')
const MASTERS = process.env.SHOTS_DIR ?? join(SITE, 'captures', 'shots')
const OUT = join(SITE, 'public', 'shots')

const browser = await chromium.launch({ channel: 'chrome' })
const page = await browser.newPage()
for (const master of readdirSync(MASTERS).filter((file) => file.endsWith('.png'))) {
  const name = master.replace(/\.png$/, '.webp')
  writeFileSync(join(OUT, name), await pngToWebp(page, readFileSync(join(MASTERS, master))))
  console.log(name)
}
await browser.close()
