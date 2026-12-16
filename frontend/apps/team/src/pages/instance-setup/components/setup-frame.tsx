import type { ReactNode } from 'react'
import { Box, Grid } from '@chakra-ui/react'
import { Flex } from '@blacksmith/ui-kit'
import { WizardHeader } from '@blacksmith/common/project-wizard'

interface Props {
  rail: ReactNode
  /** How much of setup is done, 0 to 1, drawn as a line under the header. */
  progress: number
  children: ReactNode
}

/** The whole screen: the wordmark above with setup's progress under it, the steps down the side, the step beside them. */
export function SetupFrame({ rail, progress, children }: Props) {
  return (
    <Flex direction="column" minH="100dvh" bg="surface.canvas">
      <Box position="sticky" top={0} zIndex={2} bg="surface.canvas">
        <WizardHeader eyebrow="Studio setup" steps={[]} currentIndex={0} progress={0} />
        <Box
          h="2px"
          bg="border.subtle"
          role="progressbar"
          aria-label="Setup progress"
          aria-valuenow={Math.round(progress * 100)}
        >
          <Box h="full" w={`${progress * 100}%`} bg="brand" transition="width 0.4s ease" />
        </Box>
      </Box>
      <Grid
        as="main"
        templateColumns={{ base: 'minmax(0, 1fr)', md: '220px minmax(0, 640px)' }}
        gap={{ base: 'xl', lg: '64px' }}
        justifyContent="center"
        px={{ base: 'md', md: 'xl' }}
        pt={{ base: 'lg', md: 'xxl' }}
        pb="96px"
      >
        <Box display={{ base: 'none', md: 'block' }}>
          <Box position="sticky" top="110px">
            {rail}
          </Box>
        </Box>
        <Box minW={0}>{children}</Box>
      </Grid>
    </Flex>
  )
}
