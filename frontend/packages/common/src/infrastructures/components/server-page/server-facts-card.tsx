import { Server } from 'lucide-react'
import { SimpleGrid } from '@chakra-ui/react'
import type { Machine } from '@blacksmith/api'
import { CopyButton, Flex, SettingsCard, Text } from '@blacksmith/ui-kit'
import { machineDetails } from '../../../machines/utils/machine-copy'

/** All that is known of the server, a small cell each: its name above, its value below; its public address can be
 *  copied. */
export function ServerFactsCard({ machine }: { machine: Machine }) {
  return (
    <SettingsCard icon={<Server size={16} aria-hidden />} title="Machine">
      <SimpleGrid minChildWidth="150px" spacingX="lg" spacingY="md">
        {machineDetails(machine).map((fact) => (
          <Flex key={fact.label} direction="column" gap="2px" minW={0}>
            <Text fontSize="11.5px" color="ink.faint">
              {fact.label}
            </Text>
            <Flex align="center" gap="4px" minW={0}>
              <Text
                fontSize="13.5px"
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
    </SettingsCard>
  )
}
