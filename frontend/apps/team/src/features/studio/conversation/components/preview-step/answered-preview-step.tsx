import type { PreviewStep } from '@blacksmith/common'
import { useToolAnswer } from '../../hooks/use-tool-answer'
import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'
import { DeployStepCard } from './deploy-step-card'
import { PreviewCheckCard } from './preview-check-card'
import { ServerHealthCard } from './server-health-card'

interface Props {
  chat: StudioPreviewSteps
  runId: string
  /** The tool call its answer is kept under. */
  callRef: string
  at: string | null
  step: PreviewStep
  isRunLive: boolean
}

/** The step's own card, with what its tool answered. */
export function AnsweredPreviewStep({ chat, runId, callRef, at, step, isRunLive }: Props) {
  const { text, isWaiting } = useToolAnswer({
    projectId: chat.projectId,
    target: chat.target,
    runId,
    ref: callRef,
    isRunLive,
  })
  switch (step.tool) {
    case 'deploy_branch':
    case 'watch_deploy':
      return <DeployStepCard chat={chat} deploymentId={step.deploymentId} at={at} answer={text} isWaiting={isWaiting} />
    case 'server_health':
      return <ServerHealthCard answer={text} isWaiting={isWaiting} />
    case 'check_preview':
      return <PreviewCheckCard answer={text} isWaiting={isWaiting} />
  }
}
