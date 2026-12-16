'use client'

import { Box } from '@chakra-ui/react'
import { StudioMark, Text } from '@ui-kit/atoms'
import { WaitlistForm } from '@/components/waitlist'
import { FIRST_STEPS } from '@/data/home/suggestions'
import { FirstStepRow } from './first-step-row'

/** The signup for the self-hosted download, in a card, with what a team does first under it. */
export function WelcomeCard() {
  return (
    <Box
      id="waitlist"
      maxW="600px"
      mx="auto"
      bg="surface.paper"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="22px"
      px={{ base: 'lg', md: 'xxl' }}
      pt="40px"
      pb="xl"
      textAlign="left"
      scrollMarginTop="xl"
    >
      <Box display="flex" justifyContent="center">
        <StudioMark size="md" />
      </Box>
      <Text mt="md" textAlign="center" fontSize={{ base: '24px', md: '28px' }} fontWeight={500} letterSpacing="-0.02em">
        Self-host it, free
      </Text>
      <Text mt="10px" mb="28px" textAlign="center" fontSize="14px" color="ink.muted">
        We&apos;ll email you when the download is ready.
      </Text>
      <WaitlistForm />
      <Box mt="40px">
        {FIRST_STEPS.map((step) => (
          <FirstStepRow key={step.label} label={step.label} href={step.href} />
        ))}
      </Box>
    </Box>
  )
}
