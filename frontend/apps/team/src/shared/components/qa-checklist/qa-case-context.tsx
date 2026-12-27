import { FoldingGroup } from '@blacksmith/common/folding-group'
import { Flex, Text } from '@blacksmith/ui-kit'
import type { QaCase } from '@blacksmith/api'

/** Why the case is on the list and the files it was written from: background, folded at the foot. */
export function QaCaseContext({ qaCase }: { qaCase: QaCase }) {
  if (!qaCase.why && qaCase.grounds.length === 0) return null
  return (
    <FoldingGroup label="Why it is on the list" isOnPage defaultIsOpen={false}>
      <Flex direction="column" gap="sm">
        {qaCase.why && (
          <Text fontSize="14px" lineHeight="1.6" color="ink.muted">
            {qaCase.why}
          </Text>
        )}
        {qaCase.grounds.length > 0 && (
          <Flex direction="column" gap="2px">
            <Text fontSize="14px" color="ink.muted">
              Written from
            </Text>
            {qaCase.grounds.map((path) => (
              <Text key={path} fontSize="13px" fontFamily="mono" color="ink.muted" noOfLines={1} wordBreak="break-all">
                {path}
              </Text>
            ))}
          </Flex>
        )}
      </Flex>
    </FoldingGroup>
  )
}
