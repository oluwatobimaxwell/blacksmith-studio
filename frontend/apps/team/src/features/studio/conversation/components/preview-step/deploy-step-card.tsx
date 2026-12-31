import { MonitorSmartphone, Rocket } from 'lucide-react'
import { ChatCard, ChatCardNotice, ChatCardRow, ChatStep, ChatStepAction, Text } from '@blacksmith/ui-kit'
import { StageStepper, deployStageLabel, deployStages } from '@blacksmith/common/environments'
import { shortSha } from '@blacksmith/common/previews'
import { useDeployStep } from '../../hooks/use-deploy-step'
import { deployAnswerTail } from '../../utils/deploy-answer-tail'
import { deployStepBadge } from '../../utils/deploy-step-badge'
import { deployStepTitle } from '../../utils/deploy-step-title'
import { DeployFailure } from './deploy-failure'
import { SiteAddress } from './site-address'
import { StepPending } from './step-pending'
import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'

interface Props {
  chat: StudioPreviewSteps
  deploymentId: string
  at: string | null
  answer: string
  isWaiting: boolean
}

/** A deploy the teammate started or watched, as a line: its branch and commit and how it stands; opened, its stages
 *  as they pass, then where it is live or where and why it failed, which opens by itself. Only the first deploy, which
 *  waits on the developer, is a card. Kept live by the project's channel. */
export function DeployStepCard({ chat, deploymentId, at, answer, isWaiting }: Props) {
  const deployment = useDeployStep({
    projectId: chat.projectId,
    branch: chat.branch,
    environments: chat.environments,
    deploymentId,
    at,
  })
  if (!deployment && isWaiting) {
    return (
      <ChatCard icon={Rocket} title="First deploy" notice={<ChatCardNotice label="Needs your input" />}>
        <ChatCardRow>
          <StepPending text="Waiting for you to confirm the first deploy." />
        </ChatCardRow>
      </ChatCard>
    )
  }
  const isFailed = deployment?.state === 'failed'
  const stages = deployment && deployment.state !== 'succeeded' ? deployStages(deployment) : null
  const url = deployment?.state === 'succeeded' ? deployment.url || deployment.addresses[0]?.url || '' : ''
  const badge = deployStepBadge(deployment)

  return (
    <ChatStep
      // Open while it runs and when it fails, folded once it is live.
      key={deployment?.state}
      icon={Rocket}
      title={deployStepTitle(deployment, deployment?.branch || chat.branch)}
      detail={deployment?.commit_sha && shortSha(deployment.commit_sha)}
      standing={badge}
      isOpenAtFirst={isFailed || badge.isWorking}
      actions={[
        url && chat.openPreviews && (
          <ChatStepAction
            key="previews"
            onClick={chat.openPreviews}
            leftIcon={<MonitorSmartphone size={12} aria-hidden />}
          >
            Open in Previews
          </ChatStepAction>
        ),
        isFailed && chat.openGoLive && (
          <ChatStepAction key="log" onClick={chat.openGoLive}>
            Whole log
          </ChatStepAction>
        ),
      ]}
    >
      {deployment?.commit_message && (
        <Text fontSize="12.5px" color="ink.muted">
          {deployment.commit_message}
        </Text>
      )}
      {!deployment && answer && (
        <Text fontSize="12.5px" color="ink.muted" lineHeight="1.6">
          {answer}
        </Text>
      )}
      {stages && <StageStepper stages={stages} direction="across" />}
      {isFailed && (
        <DeployFailure where={deployStageLabel(deployment)} error={deployment.error} tail={deployAnswerTail(answer)} />
      )}
      {url && <SiteAddress url={url} />}
    </ChatStep>
  )
}
