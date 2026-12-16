import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import { WizardHeader } from '@blacksmith/common/project-wizard'

interface Props {
  /** Leaving before the project exists; none once it does, as setup is what is left. */
  onClose?: () => void
  children: ReactNode
}

/** The whole screen for starting a project: the wizard's header, without steps, above one narrow column. */
export function SetupFrame({ onClose, children }: Props) {
  return (
    <Flex direction="column" minH="100dvh" bg="surface.canvas">
      <WizardHeader eyebrow="New project" steps={[]} currentIndex={0} progress={0} onClose={onClose} />
      <Box as="main" flex={1} w="full" maxW="480px" mx="auto" px="lg" pt={{ base: 'xl', md: 'xxxl' }} pb="xxl">
        {children}
      </Box>
    </Flex>
  )
}
