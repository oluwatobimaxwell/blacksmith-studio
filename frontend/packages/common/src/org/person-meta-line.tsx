import { Flex, Text } from '@blacksmith/ui-kit'

export interface PersonMetaLineProps {
  /** Their email, when their name is already on the line above. */
  subLine: string | null
  /** "Joined" or "Invited". */
  metaLabel: string
  metaValue: string
}

/** The second line of a person's row: whatever is known about them,
 *  separated by dots, and nothing at all when neither half is. */
export function PersonMetaLine({ subLine, metaLabel, metaValue }: PersonMetaLineProps) {
  const parts: string[] = []
  if (subLine) parts.push(subLine)
  if (metaValue) parts.push(`${metaLabel} ${metaValue}`)

  if (parts.length === 0) return null

  return (
    <Flex align="center" gap="xs" wrap="wrap" minW={0}>
      {parts.map((part, i) => (
        <Flex as="span" align="center" gap="xs" key={`${i}-${part}`}>
          {i > 0 && (
            <Text as="span" fontSize="11.5px" color="ink.faint" aria-hidden>
              ·
            </Text>
          )}
          <Text as="span" fontSize="11.5px" color="ink.faint" noOfLines={1}>
            {part}
          </Text>
        </Flex>
      ))}
    </Flex>
  )
}
