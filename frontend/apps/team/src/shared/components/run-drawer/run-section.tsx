import { Flex } from '@chakra-ui/react'
import { RecordList } from '@blacksmith/ui-kit'
import type { ActiveRun } from '@/api/hooks/tasks'
import { RunRow } from './run-row'
import { SectionHeading } from './section-heading'

interface Props {
  title: string
  runs: ActiveRun[]
  onNavigate: () => void
}

/** One group of runs under its heading. Nothing at all when the group is empty. */
export function RunSection({ title, runs, onNavigate }: Props) {
  if (runs.length === 0) return null

  return (
    <Flex direction="column" gap="sm">
      <SectionHeading title={title} count={runs.length} />
      <RecordList
        items={runs}
        getItemKey={(run) => run.runId}
        renderItem={(run) => <RunRow run={run} onNavigate={onNavigate} />}
      />
    </Flex>
  )
}
