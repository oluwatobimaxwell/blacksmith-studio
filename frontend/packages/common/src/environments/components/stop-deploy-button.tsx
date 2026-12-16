import { Square } from 'lucide-react'
import type { Deployment } from '@blacksmith/api'
import { Button, ConfirmModal } from '@blacksmith/ui-kit'
import { useStopDeploy } from '../hooks/use-stop-deploy'

interface Props {
  projectId: string
  environmentId: string
  deployment: Deployment
}

/** Stops a running deploy, after asking. What it already started on the server stays as it is. */
export function StopDeployButton({ projectId, environmentId, deployment }: Props) {
  const stopping = useStopDeploy(projectId, environmentId, deployment)
  return (
    <>
      <Button
        variant="subtle"
        size="xs"
        leftIcon={<Square size={11} aria-hidden />}
        onClick={stopping.confirm.onOpen}
        flexShrink={0}
      >
        Stop deploy
      </Button>
      <ConfirmModal
        isOpen={stopping.confirm.isOpen}
        onClose={stopping.confirm.onClose}
        onConfirm={stopping.stop}
        isLoading={stopping.isStopping}
        intent="danger"
        title="Stop this deploy?"
        description="It ends now, and the server stops Docker Compose where it is. Containers already running are left as they are. You can deploy again straight away."
        confirmLabel="Stop deploy"
      />
    </>
  )
}
