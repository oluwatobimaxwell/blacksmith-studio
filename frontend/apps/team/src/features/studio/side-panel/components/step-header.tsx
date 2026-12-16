import { Text } from '@blacksmith/ui-kit'
import { BackBar } from '../../components/back-bar'
import type { PanelSelection } from '../utils/panel-selection'
import { STEP_TITLES } from '../utils/step-titles'

interface Props {
  selection: PanelSelection
  /** Back to where this step was opened from: another step, or the changes. */
  onBack: () => void
  /** Where back goes, said to a screen reader. */
  backLabel: string
}

/** The header of a step that has taken the panel over: back to wherever it was opened from, then what kind of step it is. */
export function StepHeader({ selection, onBack, backLabel }: Props) {
  const { label, Icon } = STEP_TITLES[selection.type]
  return (
    <BackBar onBack={onBack} backLabel={backLabel} icon={<Icon size={14} aria-hidden />}>
      <Text fontSize="13px" fontWeight={600} color="ink">
        {label}
      </Text>
    </BackBar>
  )
}
