import { Box } from '@chakra-ui/react'
import { UnderlineTabs } from '@blacksmith/ui-kit'
import type { DeploymentView } from '../hooks/use-deployment-view'
import { DEPLOYMENT_VIEWS } from '../utils/deployment-views'

interface Props {
  value: DeploymentView
  onChange: (view: DeploymentView) => void
}

/** Between the deploy as it runs, what its services print, and how it was built, along the foot of its head. */
export function DeploymentViewTabs({ value, onChange }: Props) {
  return (
    <Box h="40px" w="full">
      <UnderlineTabs<DeploymentView>
        tabs={DEPLOYMENT_VIEWS.map(({ value: view, label, icon: Icon }) => ({
          value: view,
          label,
          icon: <Icon size={14} aria-hidden />,
        }))}
        value={value}
        onChange={onChange}
        ariaLabel="Runtime, logs or build log"
      />
    </Box>
  )
}
