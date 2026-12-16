import type { ReactNode } from 'react'
import { Hammer } from 'lucide-react'
import { Badge } from '../../atoms/badge'
import { Flex } from '../../atoms/flex'
import { Heading } from '../../atoms/heading'
import { Text } from '../../atoms/text'

export interface ComingSoonProps {
  /** What this surface will become. Defaults to a generic "Coming soon". */
  title?: ReactNode
  /** One-line read on what the surface will do once it lands. */
  description?: ReactNode
  /** Override the default hammer icon. Pass `null` to hide it. */
  icon?: ReactNode | null
}

/**
 * Placeholder shown on routes that exist in the nav but haven't
 * been built yet. Use sparingly — every `<ComingSoon />` is a
 * promise to a user, so the title + description should be honest
 * about what's coming.
 */
export function ComingSoon({ title = 'Coming soon', description, icon }: ComingSoonProps) {
  const resolvedIcon = icon === null ? null : (icon ?? <Hammer size={28} strokeWidth={1.6} />)

  return (
    <Flex direction="column" align="center" justify="center" gap="md" py="xxxl" px="lg" textAlign="center" minH="320px">
      <Badge intent="neutral" size="sm">
        In progress
      </Badge>
      {resolvedIcon && (
        <Flex
          align="center"
          justify="center"
          w="56px"
          h="56px"
          borderRadius="full"
          bg="surface.canvas"
          color="ink.muted"
        >
          {resolvedIcon}
        </Flex>
      )}
      <Flex direction="column" gap="xs" align="center" maxW="420px">
        <Heading size="lg">{title}</Heading>
        {description && <Text variant="muted">{description}</Text>}
      </Flex>
    </Flex>
  )
}
