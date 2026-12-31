import { useCurrentWorkspace } from '@blacksmith/common/hooks'
import { useChatCodebases } from '@/api/hooks/project-sessions'
import { useCanBuildApps } from '@/features/app-builder'
import { useShownApps } from '../../apps/hooks/use-shown-apps'
import { appTabOf } from '../../apps/utils/app-tab-of'
import { useStudioPage } from '../../screen/hooks/use-studio-page'
import { appCallAnswer } from '../utils/app-call-answer'
import { appCardStatus } from '../utils/app-card-status'
import type { TurnBlock } from '../utils/timeline-types'
import type { StudioPreviewSteps } from './use-studio-preview-steps'
import { useToolAnswer } from './use-tool-answer'

interface Args {
  chat: StudioPreviewSteps
  block: Extract<TurnBlock, { type: 'app' }>
  /** The agent is at work on the app now. */
  isLive: boolean
  isRunLive: boolean
}

/** One of a code chat's apps as its card in a turn shows it: its name, how the work on it stands, why it was not made
 *  when it was refused, opening its code in the Code tab or its own tab beside the chat, and Publish once the agent
 *  offered it: pressed by an owner or admin, said as theirs to press to anyone else. */
export function useAppStep({ chat, block, isLive, isRunLive }: Args) {
  const sessionId = chat.target.kind === 'session' ? chat.target.sessionId : ''
  const made = block.calls.filter((call) => call.tool === 'start_app').at(-1)
  const answered = useToolAnswer({
    projectId: chat.projectId,
    target: chat.target,
    runId: block.runId,
    ref: made?.ref ?? '',
    isRunLive,
  })
  const isMaking = Boolean(made) && answered.isWaiting
  const answer = made && !answered.isWaiting ? appCallAnswer(answered.text) : null
  const refusal = answer && !answer.isOk ? answer.message : ''
  const codebase = useChatCodebases(sessionId).data?.find((each) => each.key === block.key)
  const tab = appTabOf(useShownApps(chat.target.kind).apps, block.key, sessionId)
  const page = useStudioPage(chat.target)
  const appId = refusal ? '' : (codebase?.id ?? '')
  const { workspaceId = '' } = useCurrentWorkspace()
  const canPublish = useCanBuildApps(workspaceId)
  const isOffered = Boolean(appId) && block.calls.some((call) => call.tool === 'offer_publish')
  const name = codebase?.name || answer?.name || block.name || block.key
  return {
    name,
    appKey: block.key,
    logoUrl: codebase?.logo_url ?? '',
    status: appCardStatus({ isLive, isMaking, refusal, isMade: Boolean(answer?.appId) }),
    refusal,
    showCode: appId ? () => page.openAppCode(appId) : undefined,
    open: tab && !refusal ? () => page.open(tab) : undefined,
    publish: isOffered && canPublish ? { workspaceId, app: { id: appId, name } } : undefined,
    /** Publish was offered to someone who may not press it. */
    isPublishForAdmins: isOffered && !canPublish,
  }
}

export type AppStepView = ReturnType<typeof useAppStep>
