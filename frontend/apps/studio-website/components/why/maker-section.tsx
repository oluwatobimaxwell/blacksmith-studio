'use client'

import { Box, VStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import { MakerSignature, PageSection, SectionHead } from '@/components/shared'
import { WhyPart } from '@/data/why/why-part'
import { MAKER_NOTE } from '@/data/why/maker'

/** Why the studio exists, as a note from the person who makes it, signed. */
export function MakerSection() {
  return (
    <PageSection id={WhyPart.Maker}>
      <SectionHead title="Why I built this." />
      <Box
        mt={{ base: 'lg', md: 'xl' }}
        pl={{ base: 'lg', md: 'xl' }}
        borderLeftWidth="2px"
        borderColor="border.subtle"
        maxW="680px"
      >
        <VStack align="stretch" spacing="md">
          {MAKER_NOTE.map((paragraph) => (
            <Text key={paragraph} fontSize={{ base: '16.5px', md: '18px' }} lineHeight="1.65" color="ink.subtle">
              {paragraph}
            </Text>
          ))}
        </VStack>
        <Box mt={{ base: 'lg', md: 'xl' }}>
          <MakerSignature />
        </Box>
      </Box>
    </PageSection>
  )
}
