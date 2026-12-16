import type { ProjectSession } from '@blacksmith/api'
import { studioStatus, type StudioStatus } from '@/features/studio/screen/utils/studio-status'
import { THE_AGENT } from '@/shared/utils/the-agent'

const NAMES = { teammate: THE_AGENT.name, qa: THE_AGENT.name }

/** Where a chat's session stands, by the same rule and in the same words as the studio's header on it. */
export function chatStatus(session: Pick<ProjectSession, 'latest_run'>): StudioStatus {
  return studioStatus({ task: null, run: session.latest_run, names: NAMES })
}
