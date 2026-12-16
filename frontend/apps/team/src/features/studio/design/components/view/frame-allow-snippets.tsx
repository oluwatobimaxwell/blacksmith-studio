import { useState } from 'react'
import { VStack } from '@chakra-ui/react'
import { Flex, Select, Text } from '@blacksmith/ui-kit'
import type { FrameAllowSnippet } from '../../utils/frame-ancestors'
import { CopyableCode } from '@blacksmith/common/copyable-code'

/** The header that lets the studio frame the site, as the site's own server sets it: picked from a list, to copy. */
export function FrameAllowSnippets({ snippets }: { snippets: FrameAllowSnippet[] }) {
  const [picked, setPicked] = useState(snippets[0]?.value ?? '')
  const snippet = snippets.find((each) => each.value === picked) ?? snippets[0]
  if (!snippet) return null
  return (
    <VStack align="stretch" spacing="xs">
      <Flex align="center" gap="sm">
        <Select
          aria-label="The site's server"
          value={snippet.value}
          onChange={(event) => setPicked(event.target.value)}
          size="xs"
          w="auto"
          borderRadius="md"
        >
          {snippets.map((each) => (
            <option key={each.value} value={each.value}>
              {each.label}
            </option>
          ))}
        </Select>
        <Text fontSize="12px" color="ink.faint" noOfLines={1}>
          {snippet.where}
        </Text>
      </Flex>
      <CopyableCode code={snippet.code} label="Copy the code" />
    </VStack>
  )
}
