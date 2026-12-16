import { Flex } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'

interface EntranceTopicsProps {
  /** "What you'll cover", "What happens next". */
  title: string
  topics: [string, string][]
}

/** Short points under a quiet label, each anchored by a bold lead-in. */
export function EntranceTopics({ title, topics }: EntranceTopicsProps) {
  return (
    <Flex direction="column" gap="md" w="full">
      <Text as="span" variant="eyebrow" fontSize="10px" color="ink.faint">
        {title}
      </Text>
      {topics.map(([lead, line]) => (
        <Text key={lead} fontSize="14px" lineHeight="1.65" color="ink.muted">
          <Text as="span" color="ink" fontWeight={600}>
            {lead}.
          </Text>{' '}
          {line}
        </Text>
      ))}
    </Flex>
  )
}
