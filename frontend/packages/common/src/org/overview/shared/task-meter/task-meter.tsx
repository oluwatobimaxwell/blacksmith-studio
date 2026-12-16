import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { MeterBar } from '../../../../meter-bar'

/** Tasks done of total as a short bar with the count over it. */
export function TaskMeter({ done, total }: { done: number; total: number }) {
  const percent = total ? (done / total) * 100 : 0
  return (
    <Box w="112px">
      <Text fontFamily="mono" fontSize="11px" color="ink.muted" mb="4px">
        {total ? `${done} of ${total} tasks` : 'No tasks yet'}
      </Text>
      <MeterBar
        percent={percent}
        height="4px"
        label="Tasks done"
        tone={total && done >= total ? 'success' : 'accent'}
      />
    </Box>
  )
}
