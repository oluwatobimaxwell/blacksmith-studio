// Captures the Studio website's screenshots from the team app's probe, each in light and dark, at twice the pixels.
//
// Start the probe first: in frontend/apps/team, `npx vite --config vite.probe.config.ts --port 5186`. Then here:
//   npm run shots          every shot
//   npm run shots -- 04    one shot, by its number
// then `npm run shots:webp` for the copies the site serves.
//
// Uses the Chrome installed on this machine, so no Playwright browser download is needed.
import { chromium } from 'playwright'
import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const PROBE = process.env.PROBE_URL ?? 'http://localhost:5186/probe.html'
const OUT = process.env.SHOTS_DIR ?? join(dirname(fileURLToPath(import.meta.url)), '..', 'captures', 'shots')
const PROJECT = '/ledger/projects/ledger-app'
const MODES = ['light', 'dark']

/** Gives the studio's open tab the room: the list of chats folded away and the chat narrowed. */
async function giveTabRoom(page) {
  await page.getByRole('button', { name: 'Hide the chats' }).click()
  await page.waitForTimeout(600)
  await page.mouse.move(681, 450)
  await page.mouse.down()
  await page.mouse.move(500, 450, { steps: 10 })
  await page.mouse.up()
  await page.mouse.move(720, 20)
}

/** The same, with the tab's own list folded away too. */
async function widenTab(page) {
  await page
    .getByRole('button', { name: /^Hide the (?!chats)/ })
    .last()
    .click()
  await giveTabRoom(page)
}

/** Opens an artifact from the studio's Artifacts tab, with the room given to it. */
async function openArtifact(page, title) {
  await page.getByText(title, { exact: true }).last().click()
  await widenTab(page)
}

/** Each shot: its number and name from docs/studio-website-screenshots.md, the app address it opens, text that is on
 *  screen once it has loaded, a heading to scroll to the top when the part worth showing is further down, and how long
 *  to let images and animations settle after that. */
const SHOTS = [
  {
    id: '01',
    slug: 'sprint-document',
    path: `${PROJECT}/sprint-studio/s8`,
    ready: 'Get paid faster',
    scrollTo: 'Brief',
  },
  { id: '02', slug: 'sprints', path: `${PROJECT}/sprints`, ready: 'Get paid faster' },
  {
    id: '03',
    slug: 'backlog',
    path: `${PROJECT}/backlog`,
    ready: 'Recurring invoices for retainers',
    storage: { 'backlog:chat-open': true, 'studio:inner-sidebar-collapsed': true },
  },
  { id: '04', slug: 'sprint-board', path: `${PROJECT}/sprints/s7?view=kanban`, ready: 'Late fee rules per client' },
  {
    id: '05',
    slug: 'sprint-board-mine',
    path: `${PROJECT}/sprints/s7?view=kanban&assignee=user:1`,
    ready: 'Pay any invoice from a Stripe link',
  },
  {
    id: '07',
    slug: 'command-output',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders?step=command:run-session-reminders-2:13`,
    ready: 'test_reminders.py',
  },
  {
    id: '08',
    slug: 'question-card',
    who: 'sofia',
    path: `${PROJECT}/studio/session-bank-feed`,
    ready: 'How should a bank payment find its invoice?',
    prepare: (page) => page.getByText('Reference first, then amount').first().click(),
  },
  {
    id: '11',
    slug: 'skills',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders`,
    ready: 'Running the tests now',
    prepare: async (page) => {
      await page.getByPlaceholder('Message Agent').click()
      await page.keyboard.type('/')
    },
  },
  {
    id: '12',
    slug: 'changes',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders/changes?diff=invoices/models.py`,
    ready: 'models.py',
    storage: {
      'studio:session-reminders:viewed': {
        'invoices/reminders.py': 'sha-invoices/reminders.py',
        'invoices/tasks.py': 'sha-invoices/tasks.py',
        'ledger/celery.py': 'sha-ledger/celery.py',
      },
    },
    // The comment on the lines, opened out.
    prepare: (page) => page.getByText('4 minutes ago').last().hover(),
  },
  {
    id: '13',
    slug: 'turn-diff',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders/changes?turn=push-session-reminders-1`,
    ready: 'reminder.txt',
  },
  {
    id: '14',
    slug: 'code-comments',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders/review`,
    ready: 'Send 2 open comments to Agent',
    prepare: (page) =>
      page
        .getByText('If every offset is before the due date')
        .first()
        .evaluate((element) => element.scrollIntoView({ block: 'center' })),
  },
  {
    id: '16',
    slug: 'test-cases',
    who: 'ines',
    path: `${PROJECT}/studio/session-invoice-pdf`,
    ready: 'A wide logo keeps its shape',
    prepare: (page) =>
      page
        .getByText('Seven cases for the logo')
        .first()
        .evaluate((element) => element.scrollIntoView({ block: 'start' })),
  },
  {
    id: '17',
    slug: 'test-case-failed',
    who: 'ines',
    path: `${PROJECT}/studio/session-invoice-pdf/tests?case=case-105-2`,
    ready: 'What went wrong',
  },
  {
    id: '21',
    slug: 'checks',
    path: `${PROJECT}/studio/session-stripe-link?side=details`,
    ready: 'Fix issues',
    prepare: (page) => page.getByRole('button', { name: 'Fix issues' }).hover(),
  },
  {
    id: '23',
    slug: 'ticket-timeline',
    who: 'ines',
    path: `${PROJECT}/sprints/s7/tasks/t-105`,
    ready: 'Run the test cases',
    prepare: async (page) => {
      await page
        .getByRole('tab', { name: /Tests/ })
        .or(page.getByRole('button', { name: /Tests/ }))
        .first()
        .click()
      await page.waitForTimeout(600)
      await page.getByText('Run the test cases').evaluate((element) => element.scrollIntoView({ block: 'center' }))
    },
  },
  {
    id: '44',
    slug: 'pull-request-card',
    who: 'ines',
    path: `${PROJECT}/studio/session-invoice-pdf`,
    ready: 'Handed to review',
    prepare: (page) =>
      page
        .getByText('Handed to review')
        .first()
        .evaluate((element) => element.scrollIntoView({ block: 'center' })),
  },
  // A mock drawn in the probe from docs/studio-setup-wizard.md: the wizard is not built.
  { id: '45', slug: 'setup-check', path: '/probe/instance-setup', ready: 'The scanner image is missing' },
  {
    id: '24',
    slug: 'codebase-studio',
    path: `${PROJECT}/studio/session-django?side=details`,
    ready: 'Ready to merge',
  },
  {
    id: '25',
    slug: 'code-tab',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders/code?file=invoices/models.py`,
    ready: 'class Client',
    prepare: async (page) => {
      await giveTabRoom(page)
      await page
        .getByText('default_reminder_offsets', { exact: false })
        .last()
        .evaluate((element) => element.scrollIntoView({ block: 'center' }))
    },
  },
  {
    id: '26',
    slug: 'code-search',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders/code`,
    ready: 'Pick a file',
    prepare: async (page) => {
      await giveTabRoom(page)
      await page.getByPlaceholder('Search the code').fill('reminder_offsets')
      await page.waitForTimeout(1200)
      await page.getByText('reminder_offsets = ArrayField').first().click()
    },
  },
  {
    id: '09',
    slug: 'design-snip',
    who: 'sofia',
    path: `${PROJECT}/studio/session-overdue-view/design`,
    ready: 'Overdue invoices view',
    // Snips three rows of the page, then draws on the snip: a box round the Remind buttons and an arrow to them.
    // The positions are the snip's place in a 1440×900 window.
    prepare: async (page) => {
      await page.frameLocator('iframe').getByText('Overdue invoices').first().waitFor()
      await page.waitForTimeout(1000)
      await page.getByRole('button', { name: /^Snip/ }).click()
      await page.waitForTimeout(800)
      const drag = async (from, to) => {
        await page.mouse.move(...from)
        await page.mouse.down()
        await page.mouse.move(...to, { steps: 10 })
        await page.mouse.up()
      }
      await drag([766, 535], [1418, 700])
      await page.getByText('Draw on the screenshot').waitFor()
      await page.waitForTimeout(800)
      await page.getByLabel('Box', { exact: true }).click()
      await drag([938, 392], [1042, 544])
      await page.getByLabel('Arrow', { exact: true }).click()
      await drag([820, 520], [928, 470])
      await page.mouse.move(700, 700)
    },
  },
  {
    id: '18',
    slug: 'design-pick',
    who: 'sofia',
    path: `${PROJECT}/studio/session-overdue-view/design`,
    ready: 'Overdue invoices view',
    prepare: async (page) => {
      await page.frameLocator('iframe').getByText('Overdue invoices').first().waitFor()
      await page.getByRole('button', { name: /^Pick/ }).click()
      await page.waitForTimeout(800)
      const composer = page.getByPlaceholder(/What should change on this page/)
      // The preview takes picks only once its own script is in, so a click too early is lost: click again until the note opens.
      for (let tries = 0; tries < 5 && !(await composer.isVisible()); tries++) {
        await page.frameLocator('iframe').getByRole('button', { name: 'Remind', exact: true }).nth(2).click()
        await composer.waitFor({ timeout: 3000 }).catch(() => {})
      }
      await composer.pressSequentially(
        'This button reads the same on every row. Say who it reminds: “Remind Moss Café”.',
        { delay: 0 },
      )
    },
  },
  {
    id: '19',
    slug: 'design-notes',
    who: 'sofia',
    path: `${PROJECT}/studio/session-overdue-view/review?reviews=design`,
    ready: 'Right-align the amounts',
    settle: 3000,
  },
  {
    id: '20',
    slug: 'design-review',
    who: 'sofia',
    path: `${PROJECT}/studio/session-overdue-view/design?side=details`,
    ready: 'Design review',
    settle: 3000,
  },
  {
    id: '27',
    slug: 'environments',
    path: `${PROJECT}/infrastructures/env-production/overview`,
    ready: 'Production is live',
    prepare: (page) =>
      page
        .getByRole('button', { name: /Production/ })
        .first()
        .click(),
  },
  { id: '28', slug: 'servers', path: `${PROJECT}/infrastructures/env-production/servers`, ready: 'All 3 online' },
  {
    id: '29',
    slug: 'environment-settings',
    path: `${PROJECT}/infrastructures/env-production/settings?tab=configuration`,
    ready: 'Compose files',
    scrollTo: 'Services',
  },
  {
    id: '30',
    slug: 'variables',
    path: `${PROJECT}/infrastructures/env-production/variables`,
    ready: 'GUNICORN_BIND',
    prepare: async (page) => {
      const shown = page.getByRole('button', { name: 'Show value', exact: true })
      while ((await shown.count()) > 0) await shown.first().click()
      await page.mouse.move(0, 0)
    },
  },
  {
    id: '32',
    slug: 'security-finding',
    path: `${PROJECT}/security?threat=f-django-hasKey`,
    ready: 'Upgrade 4.2.16',
    storage: { 'security:threats-open': true },
    settle: 3000,
  },
  { id: '33', slug: 'security-settings', path: `${PROJECT}/settings/security`, ready: 'Scan on every push' },
  {
    id: '34',
    slug: 'security-threats',
    path: `${PROJECT}/security`,
    ready: 'Stripe access token committed',
    prepare: async (page) => {
      await page.getByRole('button', { name: 'Select', exact: true }).click()
      for (const title of ['django', 'Stripe access token committed', 'Raw SQL built from a string'])
        await page.getByLabel(`Select ${title}`).check({ force: true })
      await page.mouse.move(0, 0)
    },
    settle: 3000,
  },
  { id: '35', slug: 'project-overview', path: PROJECT, ready: 'Your queue', settle: 2500 },
  { id: '36', slug: 'delivery', path: `${PROJECT}?section=delivery`, ready: 'Velocity per sprint', settle: 2500 },
  { id: '37', slug: 'pull-requests', path: `${PROJECT}?section=pull-requests`, ready: '3 open pull requests' },
  { id: '38', slug: 'workspace-overview', path: '/ledger', ready: 'Good morning, Amara.' },
  {
    id: '39',
    slug: 'budgets',
    path: '/ledger/settings/budgets',
    ready: 'Closest member: 290 of 400',
    // The dialog focuses its first button, whose ring and tooltip would sit over New budget.
    prepare: (page) => page.evaluate(() => document.activeElement?.blur()),
  },
  {
    id: '40',
    slug: 'add-connector',
    path: '/ledger/settings/connectors',
    ready: 'Add connector',
    prepare: async (page) => {
      await page
        .getByRole('button', { name: /Linear/ })
        .first()
        .click()
      await page.getByLabel('Personal API key').fill('lin_api_q7RkX2mVb9TfL4wNc8YhPz3sJd6Ue1Ga')
    },
  },
  {
    id: '41',
    slug: 'project-connectors',
    path: `${PROJECT}/settings/connectors`,
    ready: 'Stripe (test mode, read only)',
  },
  {
    id: '46',
    slug: 'studio-tickets',
    who: 'daniel',
    path: `${PROJECT}/studio/session-reminders/tickets`,
    ready: 'Late fee rules per client',
    prepare: widenTab,
  },
  {
    id: '47',
    slug: 'studio-artifacts',
    path: `${PROJECT}/studio/session-webhooks/artifacts`,
    ready: 'Get paid in ten days',
    prepare: async (page) => {
      await page.getByText('How payment webhooks work', { exact: true }).last().click()
      await widenTab(page)
    },
  },
  {
    id: '48',
    slug: 'studio-infrastructures',
    path: `${PROJECT}/studio/session-webhooks/infrastructures`,
    ready: 'Production is live',
    prepare: widenTab,
  },
  { id: '49', slug: 'artifacts', path: `${PROJECT}/docs`, ready: 'Get paid in ten days' },
  {
    id: '51',
    slug: 'handed-to-chat',
    path: `${PROJECT}/studio/session-webhooks`,
    ready: 'Do it, and write down how it works.',
    prepare: (page) =>
      page
        .getByText('Do it, and write down how it works.')
        .first()
        .evaluate((element) => element.scrollIntoView({ block: 'center' })),
  },
  {
    id: '52',
    slug: 'review-notes',
    path: `${PROJECT}/studio/session-stripe-link/changes?diff=payments/webhooks.py`,
    ready: 'Act on the reviewer',
    prepare: async (page) => {
      await page.getByRole('button', { name: 'Hide the chats' }).click()
      await page.mouse.move(720, 20)
    },
  },
  {
    id: '53',
    slug: 'whiteboard',
    path: `${PROJECT}/studio/session-webhooks/artifacts`,
    ready: 'Get paid in ten days',
    prepare: async (page) => {
      await openArtifact(page, 'How a Stripe payment reaches Ledger')
      await page.getByRole('button', { name: 'Centre the board' }).click()
      await page.waitForTimeout(1200)
      await page.mouse.move(1100, 20)
    },
  },
  {
    id: '54',
    slug: 'artifact-comments',
    path: `${PROJECT}/studio/session-webhooks/artifacts`,
    ready: 'Get paid in ten days',
    prepare: async (page) => {
      await openArtifact(page, 'Payments: what must never happen')
      await page.getByRole('button', { name: /^(Open comments|Comments)$/ }).first().click()
      await page.waitForTimeout(600)
      await page.getByText('before Stripe confirms it', { exact: true }).first().click()
      await page.mouse.move(1100, 20)
    },
  },
  {
    id: '55',
    slug: 'artifact-agent-working',
    path: `${PROJECT}/studio/session-webhooks/artifacts`,
    ready: 'Get paid in ten days',
    prepare: (page) => openArtifact(page, 'Reminder schedule'),
  },
  {
    id: '56',
    slug: 'artifact-page',
    path: `${PROJECT}/studio/session-webhooks/artifacts`,
    ready: 'Get paid in ten days',
    prepare: async (page) => {
      await openArtifact(page, 'Pay an invoice from its link')
      await page.getByRole('button', { name: /^Screen/ }).click()
      await page.getByRole('button', { name: 'Phone', exact: true }).click()
      await page.waitForTimeout(800)
      await page.mouse.move(1100, 20)
    },
  },
  {
    id: '57',
    slug: 'new-tab',
    path: `${PROJECT}/studio/session-webhooks/artifacts`,
    ready: 'Get paid in ten days',
    prepare: async (page) => {
      await page.getByRole('button', { name: /^Close Artifacts/ }).click()
      await page.waitForTimeout(600)
      await page.locator('button[aria-label="Show the tabs"]:visible').first().click()
      await page.waitForTimeout(600)
      await giveTabRoom(page)
      await page.mouse.move(1100, 20)
    },
  },
  { id: '06', slug: 'sprint-overview', path: `${PROJECT}/sprints/s7?view=dashboard`, ready: "Who's on what" },
]

/** The moment every shot is taken at, so "9 days to go" and "4 min ago" read the same on every run: mid-morning on day
 *  six of Ledger's Sprint 7. */
const SHOT_TIME = new Date('2026-12-02T09:30:00Z')

/** How long a shot may take to show its text before the run gives up on it. */
const READY_TIMEOUT = 60_000

const only = process.argv[2]
mkdirSync(OUT, { recursive: true })
// LDG-106's feature environment is the probe's stand-in Ledger page: its address resolves to the probe's server. Its frame
// stays in the page's own process: in a process of its own it misses the 2x scale and lays out at half the frame's size.
const browser = await chromium.launch({
  channel: 'chrome',
  args: [
    '--host-resolver-rules=MAP ldg-106.preview.useledger.io [::1]:5186',
    '--disable-site-isolation-trials',
    '--disable-features=IsolateOrigins,site-per-process,IsolateSandboxedIframes',
  ],
})
for (const shot of SHOTS.filter((one) => !only || one.id === only)) {
  for (const mode of MODES) {
    const context = await browser.newContext({
      viewport: { width: 1440, height: 900 },
      deviceScaleFactor: 2,
      colorScheme: mode,
      timezoneId: 'UTC',
    })
    const page = await context.newPage()
    await page.clock.setFixedTime(SHOT_TIME)
    if (shot.storage)
      await page.addInitScript((entries) => {
        for (const [key, value] of Object.entries(entries)) localStorage.setItem(key, JSON.stringify(value))
      }, shot.storage)
    // The offer of browser notifications, as already answered.
    await page.addInitScript(() => localStorage.setItem('browser-notices:offered', 'true'))
    await page.goto(`${PROBE}?mode=${mode}&who=${shot.who ?? 'amara'}&path=${encodeURIComponent(shot.path)}`)
    await page.getByText(shot.ready).first().waitFor({ timeout: READY_TIMEOUT })
    // Its text says it has loaded; quiet network is a bonus, since a page that keeps retrying its live connection never goes quiet.
    await page.waitForLoadState('networkidle', { timeout: 15_000 }).catch(() => {})
    if (shot.prepare) await shot.prepare(page)
    if (shot.scrollTo)
      await page
        .getByText(shot.scrollTo, { exact: true })
        .first()
        .evaluate((element) => element.scrollIntoView({ block: 'start' }))
    await page.waitForTimeout(shot.settle ?? 1500)
    const unanswered = await page.evaluate(() => window.__unanswered ?? [])
    await page.screenshot({ path: join(OUT, `${shot.id}-${shot.slug}.${mode}.png`) })
    console.log(`${shot.id}-${shot.slug}.${mode}`, unanswered.length ? `unanswered: ${unanswered.join(', ')}` : 'ok')
    await context.close()
  }
}
await browser.close()
