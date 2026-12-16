'use client'

import { Box, HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import type { Point } from '@/data/shared/point'

/** One step of the setup page, with its number. */
export function SetupStepItem({ step, position }: { step: Point; position: number }) {
  return (
    <HStack as="li" align="flex-start" spacing="md" listStyleType="none">
      <Text variant="mono" w="22px" flexShrink={0} pt="2px" fontSize="13px" color="ink.faint">
        {String(position).padStart(2, '0')}
      </Text>
      <Box>
        <Text fontSize="15.5px" fontWeight={500}>
          {step.title}
        </Text>
        <Text mt="2px" fontSize="14.5px" lineHeight="1.55" color="ink.muted">
          {step.body}
        </Text>
      </Box>
    </HStack>
  )
}
