import { VStack } from '@chakra-ui/react'
import { Dialog, StepIndicator } from '@blacksmith/ui-kit'
import { useAppInstaller } from '../../hooks'
import { INSTALLER_STEP_INDEX, INSTALLER_STEPS } from '../../utils/installer'
import { InstallerBody } from './installer-body'
import { InstallerFooter } from './installer-footer'

interface Props {
  workspaceId: string
  onClose: () => void
}

/** Adding an app to the workspace: choose its bundle, review what it adds and asks for, then add it. Rendered only
 *  while open. */
export function AppInstaller({ workspaceId, onClose }: Props) {
  const installer = useAppInstaller(workspaceId)
  const { title, description } = installer.heading
  return (
    <Dialog
      isOpen
      onClose={onClose}
      size="lg"
      scrollBehavior="inside"
      title={title}
      description={description || undefined}
      closeOnOverlayClick={installer.step === 'choose' || installer.step === 'done'}
      footer={<InstallerFooter installer={installer} onClose={onClose} />}
    >
      <VStack align="stretch" spacing="lg" pb="sm">
        <StepIndicator steps={INSTALLER_STEPS} currentIndex={INSTALLER_STEP_INDEX[installer.step]} />
        <InstallerBody installer={installer} />
      </VStack>
    </Dialog>
  )
}
