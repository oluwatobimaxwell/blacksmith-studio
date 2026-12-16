import { useState } from 'react'
import { ChevronDown, ChevronUp } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, Flex, Surface, Text } from '@blacksmith/ui-kit'
import type { CodebaseProbeResult } from '@/api/hooks/projects'
import { ProbeEntryRow } from './probe-entry-row'

// The tool caps the list at 200 already; fifty is plenty for a look, and keeps the list short.
const PREVIEW_CAP = 50

/** What the agent saw at the repository's root, folded until asked for. */
export function ProbePreview({ entries }: { entries: CodebaseProbeResult['entries'] }) {
  const [isOpen, setIsOpen] = useState(false)
  if (entries.length === 0) return null
  const visible = entries.slice(0, PREVIEW_CAP)
  const remaining = entries.length - visible.length

  return (
    <VStack align="stretch" spacing="sm">
      <Button
        variant="ghost"
        size="sm"
        alignSelf="flex-start"
        leftIcon={isOpen ? <ChevronUp size={13} /> : <ChevronDown size={13} />}
        onClick={() => setIsOpen((was) => !was)}
      >
        {isOpen ? 'Hide preview' : 'Show preview'}
      </Button>
      {isOpen && (
        <Surface maxH="240px" overflowY="auto" borderRadius="md" p={0}>
          {visible.map((entry, index) => (
            <ProbeEntryRow key={entry.name} entry={entry} isLast={index === visible.length - 1 && remaining === 0} />
          ))}
          {remaining > 0 && (
            <Flex px="md" py="sm" borderTop="1px solid" borderColor="border.subtle">
              <Text fontSize="12px" color="ink.faint">
                + {remaining} more not shown
              </Text>
            </Flex>
          )}
        </Surface>
      )}
    </VStack>
  )
}
