import { Box, VStack, type StackProps } from '@chakra-ui/react'
import { type ReactNode } from 'react'
import { Heading } from '../../atoms/heading'
import { Text } from '../../atoms/text'
import { EmptyStateIcon } from './empty-state-icon'

export interface EmptyStateProps extends Omit<StackProps, 'children' | 'title'> {
  icon?: ReactNode
  title?: ReactNode
  description?: ReactNode
  action?: ReactNode
  /** `sm` for an empty state inside a card among others: a smaller tile, title and padding. */
  size?: 'md' | 'sm'
}

export function EmptyState({ icon, title, description, action, size = 'md', ...rest }: EmptyStateProps) {
  const isSmall = size === 'sm'
  return (
    <VStack spacing="sm" py={isSmall ? 'lg' : 'xxl'} px="lg" textAlign="center" maxW="420px" mx="auto" {...rest}>
      {icon && (
        <EmptyStateIcon size={isSmall ? 'sm' : 'lg'} mb={isSmall ? 'xs' : 'sm'}>
          {icon}
        </EmptyStateIcon>
      )}
      {title && (
        <Heading size={isSmall ? 'sm' : 'md'} color="ink.subtle">
          {title}
        </Heading>
      )}
      {description && (
        <Text variant="muted" fontSize={isSmall ? '13px' : undefined}>
          {description}
        </Text>
      )}
      {action && <Box pt="sm">{action}</Box>}
    </VStack>
  )
}
