import type { DisciplineSettings } from '@blacksmith/api'
import { Switch, Text, Tooltip } from '@blacksmith/ui-kit'
import type { DisciplineActions } from '../hooks'

interface Props {
  discipline: DisciplineSettings
  actions: DisciplineActions
}

/** Whether a built-in discipline is offered in this workspace. The fallback discipline always is, as deleted disciplines become it. */
export function BuiltInDisciplineSwitch({ discipline, actions }: Props) {
  if (discipline.is_fallback) {
    return (
      <Tooltip label="Given to people whose discipline is deleted, so it is always offered.">
        <Text variant="muted" fontSize="xs" whiteSpace="nowrap">
          Always offered
        </Text>
      </Tooltip>
    )
  }
  return (
    <Switch
      size="sm"
      isChecked={!discipline.is_hidden}
      onChange={(event) => actions.setOffered(discipline, event.target.checked)}
      aria-label={`Offer ${discipline.label}`}
    />
  )
}
