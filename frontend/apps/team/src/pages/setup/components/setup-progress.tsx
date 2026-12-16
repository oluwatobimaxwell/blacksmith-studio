import { Alert, Flex, PageHeader } from '@blacksmith/ui-kit'
import { SetupStep, WizardActions } from '@blacksmith/common/setup-wizard'
import type { TeamSetup } from '../hooks'

/** The project made, what is still being readied for it, and the way into it, ready or not. */
export function SetupProgress({ setup }: { setup: TeamSetup }) {
  return (
    <Flex direction="column" gap="xl">
      <PageHeader title={setup.progress.title} description={setup.progress.description} />
      <SetupStep provisioning={setup.provisioning} />
      {setup.openError && (
        <Alert intent="danger" title="Couldn't open the project">
          {setup.openError}
        </Alert>
      )}
      <Flex justify="flex-end">
        <WizardActions canGoBack={false} onBack={() => {}} action={setup.openAction} />
      </Flex>
    </Flex>
  )
}
