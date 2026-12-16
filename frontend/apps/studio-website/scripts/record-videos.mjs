// Records the Studio website's videos from the team app's probe, each in light and dark: a scene plays in the page
// (the probe's `scene=` answers the app's actions as the server would) while Chrome's screencast frames are kept, then
// ffmpeg makes them an H.264 MP4, 1920 wide.
//
// Start the probe first: in frontend/apps/team, `npx vite --config vite.probe.config.ts --port 5186`. Then here:
//   npm run videos          every video
//   npm run videos -- v01   one video, by its id
// then `npm run videos:posters` for the picture each shows until it plays.
//
// Needs ffmpeg on the PATH. Uses the Chrome installed on this machine.
import { chromium } from 'playwright'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROBE = process.env.PROBE_URL ?? 'http://localhost:5186/probe.html'
const OUT = process.env.VIDEOS_DIR ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'public', 'videos')
const PROJECT = '/ledger/projects/ledger-app'

/** Deploys production from its overview: Deploy, then Deploy again in the question it asks. */
async function deployProduction(page) {
  await page.getByRole('button', { name: 'Deploy', exact: true }).first().click()
  await page.waitForTimeout(1200)
  await page.getByRole('dialog').getByRole('button', { name: 'Deploy', exact: true }).click()
}
/** Opens the environment's Deployments page in a chat's Infrastructures tab. */
async function openDeploys(page) {
  await page.getByText('Deployments', { exact: true }).last().click()
  await page.mouse.move(720, 20, { steps: 8 })
}

/** Drags the Stripe key and the raw SQL onto the chat, then asks for them to be fixed. */
async function fixThreats(page) {
  const composer = page.getByPlaceholder('Message Agent')
  for (const threat of ['Stripe access token committed', 'Raw SQL built from a string']) {
    await page.getByText(threat, { exact: true }).first().dragTo(composer)
    await page.waitForTimeout(900)
  }
  await composer.click()
  await page.keyboard.type('Fix these two.', { delay: 40 })
  await page.waitForTimeout(500)
  await page.keyboard.press('Enter')
}

/** Moves the mouse slowly onto the middle of an element. */
async function glideTo(page, element) {
  const box = await element.boundingBox()
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2, { steps: 18 })
}

const MODES = ['light', 'dark']
const FPS = 30
const WIDTH = 1920

/** Each video: its id and name, the app address it opens with the scene it plays (if any), signed in as whom, text
 *  that is on screen once it has loaded, what to do before recording, the clock it starts at, what the person does, text that says the scene is
 *  over, what the person does then, and how long to keep watching. */
const VIDEOS = [
  {
    id: 'v01',
    slug: 'ticket-turn',
    who: 'daniel',
    scene: 'ticket-turn',
    path: `${PROJECT}/studio/session-reminders`,
    ready: 'Put the pay link in the reminder email',
    clock: '2026-12-02T09:15:40Z',
    act: async (page) => {
      await page.getByPlaceholder('Message Agent').click()
      await page.keyboard.type(
        'Send each reminder on a schedule per client: three days before the due date, on the day, then weekly until it is paid. Use the Celery beat we already run.',
        { delay: 22 },
      )
      await page.waitForTimeout(500)
      await page.keyboard.press('Enter')
    },
    done: 'All 46 tests pass.',
  },
  {
    id: 'v02',
    slug: 'design-widths',
    who: 'sofia',
    path: `${PROJECT}/studio/session-overdue-view/design`,
    ready: 'Overdue invoices view',
    clock: '2026-12-02T09:30:00Z',
    act: async (page) => {
      await page.waitForTimeout(1800)
      await page.getByRole('tab', { name: 'Tablet' }).click()
      await page.mouse.move(700, 500, { steps: 8 })
      await page.waitForTimeout(2200)
      await page.getByRole('tab', { name: 'Phone' }).click()
      await page.mouse.move(700, 500, { steps: 8 })
    },
    hold: 3500,
  },
  {
    id: 'v03',
    slug: 'security-scan',
    scene: 'security-scan',
    path: `${PROJECT}/security`,
    ready: 'Security center',
    storage: { 'security:threats-open': true },
    clock: '2026-12-02T08:41:30Z',
    act: async (page) => {
      await page.evaluate(() => window.__scene.start())
      await page.getByText('Raw SQL built from a string', { exact: true }).first().waitFor({ timeout: 30_000 })
      await page.waitForTimeout(2500)
      await page.getByText('Stripe access token committed', { exact: true }).first().click()
      await page.mouse.move(300, 450, { steps: 8 })
    },
    hold: 3500,
  },
  {
    id: 'v04',
    slug: 'codebase-chat',
    scene: 'codebase-chat',
    path: `${PROJECT}/studio/session-django`,
    ready: 'Upgrade Django to 5.1',
    clock: '2026-12-02T09:01:30Z',
    act: async (page) => {
      await page.getByPlaceholder('Message Agent').click()
      await page.keyboard.type(
        'Upgrade Django to 5.1. Fix whatever the deprecation warnings point at, and open a pull request.',
        { delay: 22 },
      )
      await page.waitForTimeout(500)
      await page.keyboard.press('Enter')
    },
    done: 'Agent opened pull request #216',
  },
  {
    id: 'v05',
    slug: 'sentry-call',
    scene: 'sentry-call',
    path: `${PROJECT}/studio/session-webhooks`,
    ready: 'Retry failed payment webhooks',
    clock: '2026-12-02T09:19:40Z',
    act: async (page) => {
      await page.getByPlaceholder('Message Agent').click()
      await page.keyboard.type(
        "Sentry has been reporting the payment webhook since this morning. Find out what's failing before you change anything.",
        { delay: 22 },
      )
      await page.waitForTimeout(500)
      await page.keyboard.press('Enter')
    },
    done: 'I will make it skip an event',
    finish: async (page) => {
      await page.waitForTimeout(1200)
      await page.getByText('2 steps', { exact: true }).first().click()
      await page.mouse.move(1200, 700, { steps: 8 })
    },
    hold: 4000,
  },
  {
    id: 'v06',
    slug: 'deploy-live',
    scene: 'deploy',
    path: `${PROJECT}/infrastructures/env-production/overview`,
    ready: 'Production is live',
    clock: '2026-12-02T09:30:00Z',
    act: async (page) => {
      await page
        .getByRole('button', { name: /Production/ })
        .first()
        .click()
      await page.waitForTimeout(2200)
      await page.keyboard.press('Escape')
      await page.waitForTimeout(700)
      await deployProduction(page)
    },
    done: 'Redeploy',
    hold: 3500,
  },
  {
    id: 'v07',
    slug: 'branch-deploy',
    who: 'sofia',
    scene: 'branch-deploy',
    path: `${PROJECT}/studio/session-overdue-view/preview?tabs=design,preview`,
    ready: 'Deploy this branch',
    clock: '2026-12-02T09:05:00Z',
    act: async (page) => {
      await page.getByRole('button', { name: 'Deploy this branch' }).first().click()
      await page.waitForTimeout(1500)
      await page.getByRole('dialog').getByRole('button', { name: 'Deploy', exact: true }).click()
    },
    done: 'Redeploy',
    finish: async (page) => {
      await page.waitForTimeout(1800)
      await page.getByText('Previews', { exact: true }).click()
      await page.mouse.move(900, 500, { steps: 8 })
    },
    hold: 5000,
  },
  {
    id: 'v09',
    slug: 'security-fix',
    scene: 'security-fix',
    path: `${PROJECT}/studio/session-security/security`,
    ready: 'Stripe access token committed',
    clock: '2026-12-02T09:39:30Z',
    act: fixThreats,
    done: 'Agent opened pull request #217',
    hold: 3500,
  },
  {
    id: 'v10',
    slug: 'sprint-tickets',
    scene: 'sprint-tickets',
    path: `${PROJECT}/sprint-studio/s8`,
    ready: 'Plan the payments sprint',
    storage: { 'agent:panel-open': true, 'agent:plain-chat:ledger-app': 'ledger-chat-adaeze' },
    clock: '2026-12-02T09:24:00Z',
    act: async (page) => {
      await page.getByPlaceholder('Ask the agent…').click()
      await page.keyboard.type('Add the reminder copy for Ines, and test cases for the payment page for Daniel.', {
        delay: 22,
      })
      await page.waitForTimeout(500)
      await page.keyboard.press('Enter')
    },
    done: 'Both are in.',
    finish: async (page) => {
      await page.waitForTimeout(2600)
      // The new tickets are at the plan's end: its scroll area, found from its Tasks heading, goes there.
      await page.evaluate(() => {
        const heading = [...document.querySelectorAll('h2, h3, p, span')].find(
          (each) => each.textContent === 'Tasks' && each.getBoundingClientRect().x > 150,
        )
        let area = heading
        while (
          area &&
          !(area.scrollHeight > area.clientHeight + 10 && /auto|scroll/.test(getComputedStyle(area).overflowY))
        )
          area = area.parentElement
        area?.scrollTo({ top: area.scrollHeight, behavior: 'smooth' })
      })
    },
    hold: 4000,
  },
  {
    id: 'v08',
    slug: 'deploy-log',
    scene: 'deploy',
    path: `${PROJECT}/infrastructures/env-production/overview`,
    ready: 'Production is live',
    clock: '2026-12-02T09:30:00Z',
    act: deployProduction,
    done: 'Redeploy',
    finish: async (page) => {
      await page.waitForTimeout(1500)
      await page.getByRole('tab', { name: 'Logs' }).click()
      await page.mouse.move(1200, 200, { steps: 8 })
    },
    hold: 4500,
  },
  {
    id: 'v13',
    slug: 'deploy-fix',
    who: 'sofia',
    scene: 'deploy-fix',
    path: `${PROJECT}/studio/session-overdue-view/infrastructures`,
    ready: 'Production is live',
    // The chats folded away, the chat narrowed, and the tab open on the branch's deploys.
    setUp: async (page) => {
      await page.getByRole('button', { name: 'Hide the chats' }).click()
      await page
        .getByRole('button', { name: /Production/ })
        .last()
        .click()
      await page.getByText('LDG-106', { exact: true }).last().click()
      await openDeploys(page)
      await page.mouse.move(681, 450)
      await page.mouse.down()
      await page.mouse.move(470, 450, { steps: 10 })
      await page.mouse.up()
      await page.mouse.move(400, 300)
      await page.waitForTimeout(1500)
    },
    clock: '2026-12-02T09:30:00Z',
    act: async (page) => {
      const failed = page.getByText('Show who owes most as a bar chart').first()
      await glideTo(page, failed)
      await page.waitForTimeout(900)
      await failed.click()
      await page.getByText('failed to resolve import').first().waitFor()
      await page.waitForTimeout(1800)
      // Drags down the log's numbers, from the line that says the build failed to its last.
      const numberOf = (line) => page.getByRole('button', { name: `Pick line ${line} for the chat` })
      await numberOf(16).scrollIntoViewIfNeeded()
      await glideTo(page, numberOf(16))
      await page.waitForTimeout(400)
      await page.mouse.down()
      for (const line of [17, 18, 19]) {
        await glideTo(page, numberOf(line))
        await page.waitForTimeout(150)
      }
      await page.mouse.up()
      await page.waitForTimeout(500)
      await page
        .getByPlaceholder('Ask about these lines')
        .evaluate((element) => element.scrollIntoView({ block: 'center', behavior: 'smooth' }))
      await page.waitForTimeout(900)
      await page.keyboard.type('The deploy failed here. Fix it and deploy again.', { delay: 35 })
      await page.waitForTimeout(700)
      await page.keyboard.press('Enter')
      // Once the fix is deploying, the branch's deploys, where it goes from deploying to live.
      await page.getByText('It builds here now').first().waitFor({ timeout: 60_000 })
      await page.waitForTimeout(3500)
      await openDeploys(page)
    },
    done: 'Fixed, and live.',
    finish: async (page) => {
      await page.waitForTimeout(2500)
      await page.getByText('Add recharts, which the chart draws with').last().click()
      await page.mouse.move(720, 20, { steps: 8 })
    },
    hold: 4500,
  },
  {
    id: 'v11',
    slug: 'security-scan-fix',
    scene: 'security-scan-fix',
    path: `${PROJECT}/studio/session-security/security`,
    ready: 'Security center',
    clock: '2026-12-02T09:38:30Z',
    act: async (page) => {
      await page.evaluate(() => window.__scene.start())
      await page.getByText('Raw SQL built from a string', { exact: true }).first().waitFor({ timeout: 30_000 })
      await page.waitForTimeout(2000)
      await fixThreats(page)
    },
    done: 'Agent opened pull request #217',
    hold: 3500,
  },
  {
    id: 'v12',
    slug: 'design-pick-note',
    who: 'sofia',
    path: `${PROJECT}/studio/session-overdue-view/design?tabs=design,review&reviews=design`,
    ready: 'Overdue invoices view',
    clock: '2026-12-02T09:30:00Z',
    act: async (page) => {
      const site = page.frameLocator('iframe')
      await site.getByText('Overdue invoices').first().waitFor()
      await page.waitForTimeout(1800)
      await page.getByRole('button', { name: /^Pick/ }).click()
      await page.waitForTimeout(700)
      // Over a few parts of the page, each lit as it is passed, then onto the whole By how late card, by its edge.
      for (const part of [site.getByText('£18,420.00').first(), site.getByText('Average days late')]) {
        await glideTo(page, part)
        await page.waitForTimeout(650)
      }
      const card = await site.locator('section.ages').boundingBox()
      await page.mouse.move(card.x + card.width / 2, card.y + card.height - 8, { steps: 18 })
      await page.waitForTimeout(1200)
      await page.mouse.down()
      await page.mouse.up()
      await page.waitForTimeout(1200)
      await page.keyboard.type(
        'This doesn’t tell me who to chase. Make it a bar chart of who owes us most, and let me click a bar to see their invoices.',
        { delay: 30 },
      )
      await page.waitForTimeout(600)
      await page.keyboard.press('Enter')
      await page.waitForTimeout(1800)
      // The chat's notes, the new one among them, with the button it was picked from.
      await page.getByText('Reviews', { exact: true }).click()
      await page.waitForTimeout(1500)
      await page.getByText('This doesn’t tell me who').click()
    },
    hold: 4500,
  },
]

/** How long to keep recording once the scene is over, so the loop rests on its end. */
const TAIL_MS = 2500
/** How long a scene may take to end before the run gives up on it. */
const SCENE_TIMEOUT = 120_000

/** Chrome's screencast of a page: each frame kept with when it was drawn. */
async function startScreencast(page) {
  const session = await page.context().newCDPSession(page)
  const frames = []
  session.on('Page.screencastFrame', ({ data, metadata, sessionId }) => {
    frames.push({ data, at: metadata.timestamp })
    session.send('Page.screencastFrameAck', { sessionId }).catch(() => {})
  })
  await session.send('Page.startScreencast', { format: 'jpeg', quality: 92, everyNthFrame: 1 })
  // A frame comes only when something on screen changes: the last one is held until recording stops.
  return async () => {
    await session.send('Page.stopScreencast')
    const last = frames[frames.length - 1]
    return last ? [...frames, { ...last, at: Date.now() / 1000 }] : frames
  }
}

/** The frames as an MP4: each held until the next was drawn, the last for a frame's length. */
function encode(frames, file) {
  const dir = mkdtempSync(join(tmpdir(), 'studio-video-'))
  const list = frames.map((frame, index) => {
    const name = join(dir, `${String(index).padStart(5, '0')}.jpg`)
    writeFileSync(name, Buffer.from(frame.data, 'base64'))
    const next = frames[index + 1]
    return `file '${name}'\nduration ${next ? Math.max(next.at - frame.at, 0.001).toFixed(4) : (1 / FPS).toFixed(4)}`
  })
  writeFileSync(
    join(dir, 'frames.txt'),
    `ffconcat version 1.0\n${list.join('\n')}\nfile '${join(dir, `${String(frames.length - 1).padStart(5, '0')}.jpg`)}'\n`,
  )
  execFileSync('ffmpeg', [
    '-y',
    '-loglevel',
    'error',
    '-f',
    'concat',
    '-safe',
    '0',
    '-i',
    join(dir, 'frames.txt'),
    '-vf',
    `fps=${FPS},scale=${WIDTH}:-2:flags=lanczos`,
    '-c:v',
    'libx264',
    '-preset',
    'slow',
    '-crf',
    '20',
    '-pix_fmt',
    'yuv420p',
    '-movflags',
    '+faststart',
    file,
  ])
  rmSync(dir, { recursive: true, force: true })
}

const only = process.argv[2]
mkdirSync(OUT, { recursive: true })
// LDG-106's feature environment is the probe's stand-in Ledger page: its address resolves to the probe's server.
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--host-resolver-rules=MAP ldg-106.preview.useledger.io [::1]:5186'],
})
for (const video of VIDEOS.filter((one) => !only || one.id === only)) {
  for (const mode of MODES) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: mode,
      timezoneId: 'UTC',
    })
    const page = await context.newPage()
    await page.clock.install({ time: new Date(video.clock) })
    if (video.storage)
      await page.addInitScript((entries) => {
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value))
      }, video.storage)
    // The offer of browser notifications, as already answered.
    await page.addInitScript(() => localStorage.setItem('browser-notices:offered', 'true'))
    await page.goto(
      `${PROBE}?mode=${mode}&who=${video.who ?? 'amara'}&scene=${video.scene ?? ''}&path=${encodeURIComponent(video.path)}`,
    )
    await page.getByText(video.ready).first().waitFor({ timeout: 60_000 })
    await page.waitForTimeout(2500)
    if (video.setUp) await video.setUp(page)
    const stop = await startScreencast(page)
    await page.waitForTimeout(800)
    await video.act(page)
    if (video.done) await page.getByText(video.done).first().waitFor({ timeout: SCENE_TIMEOUT })
    if (video.finish) await video.finish(page)
    await page.waitForTimeout(video.hold ?? TAIL_MS)
    const frames = await stop()
    const file = join(OUT, `${video.id}-${video.slug}.${mode}.mp4`)
    encode(frames, file)
    console.log(`${video.id}-${video.slug}.${mode}`, `${frames.length} frames`)
    await context.close()
  }
}
await browser.close()
