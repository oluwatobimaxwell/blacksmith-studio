'use client'

import { Box } from '@chakra-ui/react'
import { Button, Heading, Text } from '@ui-kit/atoms'
import { ArrowRight } from 'lucide-react'
import { PageSection } from '@/components/shared'
import { GET_STARTED_LINK } from '@/lib/nav'
import { HomeSection } from '@/lib/paths'
import { OUTLINE_SKIP } from '@/lib/page-outline'
import { WelcomeCard } from './welcome-card'

/** The last part: the ask, the way into the cloud, and the signup for the self-hosted download. */
export function ClosingSection() {
  return (
    <PageSection id={HomeSection.EarlyAccess} textAlign="center" {...{ [OUTLINE_SKIP]: true }}>
      <Heading
        as="h2"
        fontSize={{ base: '38px', md: '52px' }}
        fontWeight={500}
        letterSpacing="-0.045em"
        lineHeight="1.1"
      >
        Your team is ready.
      </Heading>
      <Text mt="sm" fontSize="17px" color="ink.muted">
        Start in the cloud today, or get the self-hosted download when it launches.
      </Text>
      <Button
        as="a"
        href={GET_STARTED_LINK.href}
        variant="primary"
        mt="xl"
        h="44px"
        px="xl"
        borderRadius="full"
        rightIcon={<ArrowRight size={16} aria-hidden />}
      >
        {GET_STARTED_LINK.label}
      </Button>
      <Box mt="xxl">
        <WelcomeCard />
      </Box>
    </PageSection>
  )
}
