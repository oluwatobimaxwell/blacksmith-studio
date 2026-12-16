import type { ReactNode } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { Text, gradients } from '@blacksmith/ui-kit'

interface Props {
  /** The small mono line above the question. Names the moment rather
   *  than repeating the question. */
  eyebrow: string
  title: string
  hint?: string
  /** A back button, where the modal is a sequence rather than one
   *  question. */
  leading?: ReactNode
}

/**
 * The band a choice modal asks its question on.
 *
 * Dark, with a glow off the top corner, so the question reads as a
 * moment rather than as a form label — and so two surfaces reached in
 * one motion do not look like two products.
 */
export function SpotlightHeader({ eyebrow, title, hint, leading }: Props) {
  return (
    <Box position="relative" bg="surface.spotlight" px="xl" pt="xl" pb="lg">
      <Box
        position="absolute"
        top="-120px"
        right="-90px"
        w="340px"
        h="340px"
        background={gradients.cardGlowDarkStrong}
        pointerEvents="none"
      />
      <Flex direction="column" gap="sm" position="relative">
        <Flex align="center" gap="sm">
          {leading}
          <Text
            as="span"
            fontFamily="mono"
            fontSize="10px"
            fontWeight={600}
            letterSpacing="0.18em"
            textTransform="uppercase"
            color="slate.400"
          >
            {eyebrow}
          </Text>
        </Flex>
        <Text as="h2" fontSize="21px" fontWeight={600} lineHeight="1.25" letterSpacing="-0.02em" color="slate.50">
          {title}
        </Text>
        {hint && (
          <Text fontSize="13px" color="slate.400" lineHeight="1.55">
            {hint}
          </Text>
        )}
      </Flex>
    </Box>
  )
}
