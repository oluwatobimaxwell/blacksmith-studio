import { RotateCw } from 'lucide-react'
import { Box } from '@chakra-ui/react'
import { Banner, Button, ConfirmModal } from '@blacksmith/ui-kit'
import type { EnvironmentRedeployModel } from '../hooks/use-environment-redeploy'

/** Said while what it runs is as it was before a setting or variable changed, with the way to deploy it again. */
export function EnvironmentRedeployBanner({ redeploy }: { redeploy: EnvironmentRedeployModel }) {
  if (!redeploy.isNeeded) return null
  return (
    <Box mb="lg">
      <Banner
        variant="warning"
        icon={<RotateCw size={18} aria-hidden />}
        title="Redeploy for its changes to apply"
        description="Its branch, configuration or variables changed after it was last deployed, so what runs now is as it was before."
        action={
          <Button size="sm" variant="primary" onClick={redeploy.ask} isLoading={redeploy.isRedeploying}>
            Redeploy
          </Button>
        }
      />
      <ConfirmModal
        isOpen={redeploy.isAsking}
        onClose={redeploy.cancel}
        onConfirm={redeploy.redeploy}
        isLoading={redeploy.isRedeploying}
        title={`Redeploy ${redeploy.name}?`}
        description="It deploys its branch's newest commit again, with its configuration and variables as they are now."
        confirmLabel="Redeploy"
        cancelLabel="Not now"
      />
    </Box>
  )
}
