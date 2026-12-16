import { useState } from 'react'
import type { RunUsage } from '@blacksmith/api'
import { Flex, Text } from '@blacksmith/ui-kit'
import { FoldToggle } from '../layout/fold-toggle'
import { RunUsageRow } from './run-usage-row'

interface Props {
  runs: RunUsage[]
  totalTokens: number
}

/** Each run's share, folded away under the totals until asked for. */
export function RunsUsageList({ runs, totalTokens }: Props) {
  const [isOpen, setOpen] = useState(false)
  return (
    <Flex direction="column" gap="xs">
      <FoldToggle
        isOpen={isOpen}
        onToggle={() => setOpen((open) => !open)}
        alignSelf="flex-start"
        borderRadius="sm"
        label={
          <Text variant="eyebrow" color="inherit">
            By run · {runs.length}
          </Text>
        }
      />
      {isOpen && (
        <Flex direction="column" gap="2px" mx="-sm">
          {runs.map((run) => (
            <RunUsageRow key={run.run_id} run={run} totalTokens={totalTokens} />
          ))}
        </Flex>
      )}
    </Flex>
  )
}
