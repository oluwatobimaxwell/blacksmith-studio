import type { ReactNode } from 'react'
import { Flex, Surface, Text } from '@blacksmith/ui-kit'

interface Props {
  title?: string
  description?: string
  children: ReactNode
}

/** A card of related fields, with what they are above them. */
export function FieldGroupCard({ title, description, children }: Props) {
  return (
    <Surface tone="paper" size="xs" px="lg" py="lg" borderRadius="xl">
      {title && (
        <Flex direction="column" gap="xs" mb="md">
          <Text fontWeight="semibold">{title}</Text>
          {description && (
            <Text fontSize="sm" variant="muted">
              {description}
            </Text>
          )}
        </Flex>
      )}
      <Flex direction="column" gap="md">
        {children}
      </Flex>
    </Surface>
  )
}
