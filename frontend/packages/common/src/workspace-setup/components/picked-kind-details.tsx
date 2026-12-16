import { Box } from '@chakra-ui/react'
import type { WorkspaceSetupFormModel } from '../hooks'
import { KindDetails } from './kind-details'

/** What the picked kind needs, opened under its row and lined up with its text. Nothing when it needs nothing. */
export function PickedKindDetails({ setup }: { setup: WorkspaceSetupFormModel }) {
  if (!setup.hasPickedDetails) return null

  return (
    <Box bg="surface.raised" px="lg" pb="lg">
      <Box ml="calc(32px + var(--chakra-space-md))">
        <KindDetails setup={setup} />
      </Box>
    </Box>
  )
}
