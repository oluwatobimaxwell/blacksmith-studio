import { Flex, LiveDot, Text } from '@blacksmith/ui-kit'
import type { StandingTone } from '@/shared/utils/standing-tone'

/** One fact in a hero's line of chips, with its dot when it has a tone. */
export interface HeadlinePart {
  key: string
  text: string
  tone?: StandingTone
}

/** Something in one line of chips, worst first: each fact with its dot when it has a tone, an outage on red. */
export function HeadlineParts({ parts }: { parts: HeadlinePart[] }) {
  return (
    <Flex as="ul" listStyleType="none" wrap="wrap" gap="xs" pt="xs">
      {parts.map((part) => {
        const isDanger = part.tone === 'danger'
        return (
          <Flex
            as="li"
            key={part.key}
            align="center"
            gap="6px"
            h="28px"
            px="sm"
            borderRadius="full"
            borderWidth="1px"
            borderColor={isDanger ? 'danger.line' : 'border.subtle'}
            bg={isDanger ? 'danger.soft' : 'surface.subtle'}
          >
            {part.tone && <LiveDot intent={part.tone} size="sm" pulse={isDanger} />}
            <Text
              as="span"
              fontSize="13px"
              fontWeight={isDanger ? 500 : 400}
              color={isDanger ? 'danger' : 'ink.subtle'}
            >
              {part.text}
            </Text>
          </Flex>
        )
      })}
    </Flex>
  )
}
