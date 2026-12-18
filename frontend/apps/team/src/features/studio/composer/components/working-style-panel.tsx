import { Box } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import { WORKING_STYLES } from '../../screen/utils/working-styles'
import type { WorkingStyle } from '../../screen/hooks/use-working-style'
import { WorkingStyleRow } from './working-style-row'

interface Props {
  working: WorkingStyle
  /** After a pick. */
  onPicked: () => void
}

/** How the agent works with you, each way with what it means, the one you work in ticked. */
export function WorkingStylePanel({ working, onPicked }: Props) {
  return (
    <Box p="xs" role="menu" aria-label="Working style">
      {WORKING_STYLES.map((style) => (
        <WorkingStyleRow
          key={style.value}
          style={style}
          isCurrent={style.value === working.style.value}
          onPick={() => {
            working.choose(style.value)
            onPicked()
          }}
        />
      ))}
      <Text fontSize="11.5px" color="ink.faint" px="sm" pt="xs" pb="2px">
        Applies from your next session.
      </Text>
    </Box>
  )
}
