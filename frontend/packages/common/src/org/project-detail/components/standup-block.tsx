import type { ReactNode } from 'react'
import { Box } from '@chakra-ui/react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface StandupBlockProps {
  tone: 'success' | 'warning' | 'accent'
  icon: ReactNode
  label: string
  body: string
}

const TONE_COLOR: Record<StandupBlockProps['tone'], string> = {
  success: 'success',
  warning: 'warning',
  accent: 'accent',
}

/** One part of an update, under its coloured label. */
export function StandupBlock({ tone, icon, label, body }: StandupBlockProps) {
  const color = TONE_COLOR[tone]
  return (
    <Flex align="stretch" gap="md" position="relative">
      <Box flexShrink={0} w="3px" borderRadius="full" bg={color} alignSelf="stretch" />
      <Flex direction="column" gap="sm" flex={1} minW={0}>
        <Flex align="center" gap="xs" color={color}>
          {icon}
          <Text as="span" variant="eyebrow" color={color} fontSize="10.5px">
            {label}
          </Text>
        </Flex>
        <Text whiteSpace="pre-wrap" fontSize="14px" lineHeight="1.7" color="ink">
          {body}
        </Text>
      </Flex>
    </Flex>
  )
}
