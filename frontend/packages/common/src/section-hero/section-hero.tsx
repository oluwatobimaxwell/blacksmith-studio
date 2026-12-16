import type { ReactNode } from 'react'
import { Flex, Heading, Surface, Text } from '@blacksmith/ui-kit'

interface Props {
  /** The section's name, small above the title. */
  eyebrow: string
  /** How the section stands, as its title. */
  title: string
  /** What lies behind the title, in a line. */
  line: string
  /** Beside the title, such as the page the section belongs to. */
  action?: ReactNode
  /** Under the title: the section's own picture of how it stands. */
  children: ReactNode
}

/** The block that heads a section in place of its page's title: its name, how it stands and why, a way out, and
 *  its picture under them. */
export function SectionHero({ eyebrow, title, line, action, children }: Props) {
  return (
    <Surface as="section" aria-label={eyebrow} p={{ base: 'lg', md: 'xl' }} borderRadius="xl">
      <Flex align="flex-start" justify="space-between" gap="md" mb="lg">
        <Flex direction="column" gap="xs" minW={0}>
          <Text as="span" variant="eyebrow" color="ink.faint">
            {eyebrow}
          </Text>
          <Heading as="h1" fontSize={{ base: '24px', md: '30px' }} letterSpacing="-0.03em">
            {title}
          </Heading>
          <Text fontSize="14px" color="ink.muted">
            {line}
          </Text>
        </Flex>
        {action}
      </Flex>
      {children}
    </Surface>
  )
}
