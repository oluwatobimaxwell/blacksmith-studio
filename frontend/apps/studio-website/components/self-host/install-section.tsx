'use client'

import { Box, SimpleGrid } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { PageSection, PointItem, SectionHead, SectionLede, TerminalBlock } from '@/components/shared'
import { INSTALL_COMMAND, INSTALL_STEPS } from '@/data/self-host/self-host'

export function InstallSection() {
  return (
    <PageSection id="install">
      <SectionHead title="Install in one command." />
      <SectionLede>
        Run it on the server. The same files will be in the repository, for anyone who would rather read them first.
      </SectionLede>
      <Box mt="xl" maxW="560px">
        <Text fontSize="13px" color="ink.faint" mb="sm">
          Available at launch
        </Text>
        <TerminalBlock command={INSTALL_COMMAND} isCopyable={false} />
      </Box>
      <SimpleGrid as="ul" columns={{ base: 1, md: 3 }} spacing="xl" mt={{ base: 'xl', md: 'xxl' }}>
        {INSTALL_STEPS.map((step) => (
          <PointItem key={step.title} point={step} />
        ))}
      </SimpleGrid>
    </PageSection>
  )
}
