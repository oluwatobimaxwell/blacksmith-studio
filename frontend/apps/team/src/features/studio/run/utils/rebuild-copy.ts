import type { SandboxRebuildOutcomeEnum } from '@blacksmith/api'

/** What the page says once a rebuild is under way, by how it went. */
export const REBUILD_DONE: Record<SandboxRebuildOutcomeEnum, { title: string; description: string }> = {
  ending: {
    title: 'Rebuilding the agent computer',
    description: 'The session is pushing what it changed and ending. A fresh agent computer starts once it has.',
  },
  starting: {
    title: 'Starting a fresh agent computer',
    description: 'It shows at the foot of the panel in a moment. Your next message runs on it.',
  },
}
