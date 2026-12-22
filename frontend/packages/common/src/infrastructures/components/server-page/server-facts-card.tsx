import { SimpleGrid } from '@chakra-ui/react'
import type { Machine } from '@blacksmith/api'
import { CopyButton, Flex, Text } from '@blacksmith/ui-kit'
import { FoldingGroup } from '../../../folding-group'
import { machineDetails } from '../../../machines/utils/machine-copy'

/** All that is known of the server under a folding heading, a small cell each: its name above, its value below; its
 *  public address can be copied. */
export function ServerFactsCard({ machine }: { machine: Machine }) {
  return (
    <FoldingGroup label="Machine" isOnPage>
      <SimpleGrid minChildWidth="150px" spacingX="lg" spacingY="md" pt="sm">
        {machineDetails(machine).map((fact) => (
          <Flex key={fact.label} direction="column" gap="2px" minW={0}>
            <Text fontSize="13px" color="ink.faint">
              {fact.label}
            </Text>
            <Flex align="center" gap="4px" minW={0}>
              <Text
                fontSize="14px"
                color="ink"
                noOfLines={2}
                wordBreak="break-word"
                title={fact.value}
                sx={{ fontVariantNumeric: 'tabular-nums' }}
              >
                {fact.value}
              </Text>
              {fact.isCopyable && (
                <CopyButton value={fact.value} label={`Copy the ${fact.label.toLowerCase()}`} isQuiet />
              )}
            </Flex>
          </Flex>
        ))}
      </SimpleGrid>
    </FoldingGroup>
  )
}
