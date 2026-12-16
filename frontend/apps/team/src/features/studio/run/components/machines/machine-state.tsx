import { Flex, Text } from '@blacksmith/ui-kit'
import { StateDot } from '../../../screen/components/details/state-dot'
import { MACHINE_INTENT_COLOR, type MachineCopy } from '../../utils/machine-copy'

/** How a machine stands, quietly: a dot, pulsing while it works, and a word. */
export function MachineState({ copy }: { copy: MachineCopy }) {
  return (
    <Flex align="center" gap="6px">
      <StateDot isLive={copy.isWorking} color={MACHINE_INTENT_COLOR[copy.intent]} />
      <Text as="span" fontSize="12px" color="ink.muted">
        {copy.badge}
      </Text>
    </Flex>
  )
}
