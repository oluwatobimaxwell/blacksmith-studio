import type { ReactNode } from 'react'
import { Flex, Text } from '@blacksmith/ui-kit'

interface Props {
  /** Its mark, a tile the size of the title's two lines. */
  icon: ReactNode
  title: string
  /** What it is, as small badges under the title. */
  tags?: ReactNode
  /** Its line of what it is about. */
  summary?: string
}

/** The top of a doc's details: its mark beside its title and what it is, and its summary under them. */
export function DetailsHero({ icon, title, tags, summary }: Props) {
  return (
    <Flex direction="column" gap="md">
      <Flex align="flex-start" gap="md">
        {icon}
        <Flex direction="column" gap="6px" minW={0} pt="2px">
          <Text fontSize="15px" fontWeight={600} color="ink" lineHeight="1.35" wordBreak="break-word">
            {title}
          </Text>
          {tags && (
            <Flex gap="xs" wrap="wrap">
              {tags}
            </Flex>
          )}
        </Flex>
      </Flex>
      {summary && (
        <Text fontSize="13px" color="ink.muted" lineHeight="1.55">
          {summary}
        </Text>
      )}
    </Flex>
  )
}
