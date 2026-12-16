import { GitBranch, Globe, Rocket, Trash2 } from 'lucide-react'
import { Alert, Button, ConfirmModal, CopyButton, Flex, Link, LiveDot, Surface, Text } from '@blacksmith/ui-kit'
import { StagesStrip } from '../../components/stages-strip'
import { StatusGlowLayer } from '../../components/status-glow-layer'
import type { BranchEnvironmentModel } from '../hooks/use-branch-environment'
import { BranchDeployConfirm } from './branch-deploy-confirm'

/** A branch's feature environment at the head of its page, lit faintly in the colour of how it stands: the branch and
 *  how it stands, where it answers, deploying it or taking it down for those who may once they confirm, why either was
 *  refused, and how far its newest deploy got, stage by stage. */
export function BranchEnvironmentCard({ model }: { model: BranchEnvironmentModel }) {
  const { deploying, takingDown } = model
  return (
    <Surface
      tone="paper"
      size="md"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="xl"
      position="relative"
      overflow="hidden"
    >
      <StatusGlowLayer dot={model.status.dot} />
      <Flex position="relative" direction="column" gap="md">
        <Flex align="flex-start" justify="space-between" gap="md" wrap="wrap">
          <Flex direction="column" gap="xs" minW={0}>
            <Text as="span" variant="eyebrow" color="ink.faint">
              Feature environment
            </Text>
            <Flex align="center" gap="sm" minW={0} color="ink">
              <GitBranch size={16} aria-hidden />
              <Text fontFamily="mono" fontSize="15px" fontWeight={600} color="ink" noOfLines={1} title={model.branch}>
                {model.branch || 'This work, once it has a branch'}
              </Text>
            </Flex>
          </Flex>
          <Flex align="center" gap="6px" pt="xs">
            {model.status.dot && <LiveDot intent={model.status.dot} size="md" />}
            <Text fontSize="13px" fontWeight={500} color={model.status.dot === 'danger' ? 'danger' : 'ink.muted'}>
              {model.status.label}
            </Text>
          </Flex>
        </Flex>
        {model.outcome && (
          <Text fontSize="13.5px" color={model.outcome.isFailure ? 'danger' : 'ink.muted'} noOfLines={3}>
            {model.outcome.text}
          </Text>
        )}
        {model.url ? (
          <Flex align="center" gap="sm" minW={0}>
            <Globe size={15} aria-hidden />
            <Link href={model.url} isExternal fontSize="13px" noOfLines={1}>
              {model.url}
            </Link>
            <CopyButton value={model.url} label="Copy its link" isQuiet />
          </Flex>
        ) : (
          <Flex align="center" gap="sm" color="ink.faint">
            <Globe size={15} aria-hidden />
            <Text fontSize="13px" color="inherit">
              {model.isUp
                ? 'It serves nothing on the web: no web service is named in its Settings.'
                : 'Its link shows here once it is deployed.'}
            </Text>
          </Flex>
        )}
        {model.refusal && <Alert intent="warning">{model.refusal}</Alert>}
        {model.canDeploy ? (
          <Flex gap="sm" wrap="wrap">
            <Button
              variant="primary"
              size="sm"
              leftIcon={<Rocket size={14} aria-hidden />}
              isLoading={model.isDeploying}
              loadingText="Deploying"
              onClick={deploying.ask}
            >
              {model.isUp ? 'Redeploy' : 'Deploy this branch'}
            </Button>
            {model.isUp && (
              <Button
                variant="subtle"
                size="sm"
                leftIcon={<Trash2 size={14} aria-hidden />}
                isLoading={takingDown.isPending}
                onClick={takingDown.ask}
              >
                Take down
              </Button>
            )}
          </Flex>
        ) : (
          <Text fontSize="12.5px" color="ink.faint">
            The owner of this branch's work, or someone who manages the project, deploys it.
          </Text>
        )}
      </Flex>
      {model.build.stages && <StagesStrip label="Newest deploy" stages={model.build.stages} />}
      <BranchDeployConfirm model={model} />
      <ConfirmModal
        isOpen={takingDown.isAsking}
        onClose={takingDown.cancel}
        onConfirm={takingDown.confirm}
        isLoading={takingDown.isPending}
        title={`Take ${model.branch} down?`}
        description="Its containers and its data are removed from the servers. Deploying the branch again later starts it with new data."
        confirmLabel="Take down"
        cancelLabel="Keep it"
        intent="danger"
      />
    </Surface>
  )
}
