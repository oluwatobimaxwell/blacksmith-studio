import { FileCode } from 'lucide-react'
import { Divider, Flex, Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'

/** Why the case is on the list and the files it was written from: background, kept quiet at the foot. */
export function QaCaseContext({ qaCase }: { qaCase: QaCase }) {
  if (!qaCase.why && qaCase.grounds.length === 0) return null
  return (
    <Flex direction="column" gap="sm">
      <Divider />
      {qaCase.why && (
        <Flex direction="column" gap="2px">
          <Text variant="eyebrow" color="ink.faint">
            Why it is on the list
          </Text>
          <Text fontSize="12.5px" lineHeight="1.55" color="ink.muted">
            {qaCase.why}
          </Text>
        </Flex>
      )}
      {qaCase.grounds.length > 0 && (
        <Flex direction="column" gap="2px">
          <Text variant="eyebrow" color="ink.faint">
            Written from
          </Text>
          {qaCase.grounds.map((path) => (
            <Flex key={path} align="center" gap="xs" color="ink.faint" minW={0}>
              <FileCode size={12} aria-hidden />
              <Text fontSize="12px" fontFamily="mono" color="ink.muted" noOfLines={1} wordBreak="break-all">
                {path}
              </Text>
            </Flex>
          ))}
        </Flex>
      )}
    </Flex>
  )
}
