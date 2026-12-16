import { MonitorSmartphone, Rocket } from 'lucide-react'
import { ChatCard, ChatCardAction, ChatCardNotice, ChatCardRow, ChatCardStatus, Flex, Text } from '@blacksmith/ui-kit'
import { StageStepper, deployStageLabel, deployStages } from '@blacksmith/common/environments'
import { BranchLabel } from '@blacksmith/common/deploy-row'
import { shortSha } from '@blacksmith/common/previews'
import { useDeployStep } from '../../hooks/use-deploy-step'
import { deployAnswerTail } from '../../utils/deploy-answer-tail'
import { deployStepBadge } from '../../utils/deploy-step-badge'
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

/** A deploy the teammate started or watched: its branch and commit, its stages as they pass, then where it is live
 *  (the stages put away) or where and why it failed. Kept live by the project's channel. */
export function DeployStepCard({ chat, deploymentId, at, answer, isWaiting }: Props) {
  const deployment = useDeployStep({
    projectId: chat.projectId,
    branch: chat.branch,
    environments: chat.environments,
    deploymentId,
    at,
  })
  const badge = deployStepBadge(deployment)
  const isAsking = !deployment && isWaiting
  const isFailed = deployment?.state === 'failed'
  const stages = deployment && deployment.state !== 'succeeded' ? deployStages(deployment) : null
  const url = deployment?.state === 'succeeded' ? deployment.url || deployment.addresses[0]?.url || '' : ''
  const branch = deployment?.branch || chat.branch

  return (
    <ChatCard
      icon={Rocket}
      title={
        <Flex align="center" gap="sm" minW={0}>
          <BranchLabel branch={branch || 'this branch'} />
          {deployment?.commit_sha && (
            <Text as="span" fontFamily="mono" fontSize="12px" color="ink.faint" flexShrink={0}>
              {shortSha(deployment.commit_sha)}
            </Text>
          )}
        </Flex>
      }
      status={!isAsking && <ChatCardStatus {...badge} />}
      description={deployment?.commit_message}
      notice={isAsking && <ChatCardNotice label="Needs your input" />}
      isWide={isFailed}
      footer={
        isFailed && chat.openGoLive && <ChatCardAction onClick={chat.openGoLive}>See the whole log</ChatCardAction>
      }
    >
      {isAsking && (
        <ChatCardRow>
          <StepPending text="Waiting for you to confirm the first deploy." />
        </ChatCardRow>
      )}
      {!deployment && !isWaiting && answer && (
        <ChatCardRow>
          <Text fontSize="13px" color="ink.muted" lineHeight="1.6">
            {answer}
          </Text>
        </ChatCardRow>
      )}
      {stages && (
        <ChatCardRow>
          <StageStepper stages={stages} direction="across" />
        </ChatCardRow>
      )}
      {isFailed && (
        <ChatCardRow>
          <DeployFailure
            where={deployStageLabel(deployment)}
            error={deployment.error}
            tail={deployAnswerTail(answer)}
          />
        </ChatCardRow>
      )}
      {url && (
        <ChatCardRow direction="row" align="center" justify="space-between" gap="md">
          <SiteAddress url={url} />
          {chat.openPreviews && (
            <ChatCardAction
              onClick={chat.openPreviews}
              leftIcon={<MonitorSmartphone size={12} aria-hidden />}
              flexShrink={0}
            >
              Open in Previews
            </ChatCardAction>
          )}
        </ChatCardRow>
      )}
    </ChatCard>
  )
}
