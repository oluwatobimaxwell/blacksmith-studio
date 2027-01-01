import { createRoot } from 'react-dom/client'
import '@blacksmith/ui-kit/fonts.css'
import '@/styles/globals.css'
import { setupWorker } from 'msw/browser'
import { setTokens } from '@blacksmith/api'
import { client } from '@blacksmith/api/generated/client.gen'
import { buildCodebaseAccess } from '@/__tests__/mocks/fixtures'
import { patchMockState } from '@/__tests__/mocks/state'
import { installOneAgent } from '@/api/one-agent/install-one-agent'
import { LEDGER } from './ledger/ids'
import { LEDGER_PROJECT, LEDGER_SPRINT } from './ledger/project'
import { LEDGER_TICKETS } from './ledger/tickets'
import { ledgerHandlers } from './handlers'
import { activeScene, type Scene } from './scenes'
import { ProbeApp } from './probe-app'
import { probeParams } from './probe-params'

/** Every request the handlers do not answer, listed so the next handler to write is known. */
const unanswered = new Set<string>()

async function start() {
  // The tests' handlers answer from this state, so they answer with Ledger.
  patchMockState({
    project: LEDGER_PROJECT,
    sprints: [LEDGER_SPRINT],
    tasks: LEDGER_TICKETS,
    codebaseAccess: buildCodebaseAccess({ captured_at: '2026-12-02T08:00:00Z', commit_sha: 'b71d0e4' }),
  })
  const worker = setupWorker(...ledgerHandlers)
  await worker.start({
    quiet: true,
    onUnhandledRequest(request) {
      const url = new URL(request.url)
      if (!url.pathname.startsWith('/api/')) return
      unanswered.add(`${request.method} ${url.pathname}`)
      ;(window as unknown as { __unanswered: string[] }).__unanswered = [...unanswered]
    },
  })
  // The handlers, the tests' among them, answer at Ledger's address, whichever backend the app is set up to call.
  client.setConfig({ baseUrl: LEDGER.apiUrl })
  // As the app does: every agent the handlers name reads as the one agent.
  installOneAgent()
  // Any token will do: the handlers answer every request, and the app asks who is signed in only once it has one.
  setTokens({ access: 'probe', refresh: 'probe' })
  // The recorder starts a scene that plays with nobody acting, once it is recording.
  ;(window as unknown as { __scene: Scene | null }).__scene = activeScene()
  const { path, mode, viewer, isSignedOut } = probeParams()
  createRoot(document.getElementById('root')!).render(
    <ProbeApp path={path} mode={mode} viewer={viewer} isSignedOut={isSignedOut} />,
  )
}

void start()
