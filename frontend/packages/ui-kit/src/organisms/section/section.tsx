import { Box, HStack, type BoxProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Heading } from '../../atoms/heading'
import { Text } from '../../atoms/text'

export interface SectionProps extends Omit<BoxProps, 'title' | 'children'> {
  title?: ReactNode
  description?: ReactNode
  actions?: ReactNode
  children?: ReactNode
}

export function Section({ title, description, actions, children, ...rest }: SectionProps) {
  const hasHeader = title || description || actions

  return (
    <Box as="section" {...rest}>
      {hasHeader && (
        <HStack justify="space-between" align="flex-start" gap="md" mb="20px">
          <Box flex={1} minW={0}>
            {title && <Heading size="md">{title}</Heading>}
            {description && (
              <Text variant="muted" mt="xs">
                {description}
              </Text>
            )}
          </Box>
          {actions && <Box flexShrink={0}>{actions}</Box>}
        </HStack>
      )}
      {children}
    </Box>
  )
}
