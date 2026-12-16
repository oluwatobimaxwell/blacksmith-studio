'use client'

import { Box, HStack } from '@chakra-ui/react'
import { Text } from '@ui-kit/atoms'
import type { Point } from '@/data/shared/point'

interface Props {
  point: Point
  /** A quiet word beside the title, such as Optional. */
  tag?: string
}

/** A short point in a list: a title, and a line or two under it. */
export function PointItem({ point, tag }: Props) {
  return (
    <Box as="li" listStyleType="none">
      <HStack spacing="sm" align="baseline">
        <Text fontSize="16px" fontWeight={500}>
          {point.title}
        </Text>
        {tag && (
          <Text as="span" fontSize="12.5px" color="ink.faint">
            {tag}
          </Text>
        )}
      </HStack>
      <Text mt="xs" fontSize="15px" lineHeight="1.6" color="ink.muted">
        {point.body}
      </Text>
    </Box>
  )
}
