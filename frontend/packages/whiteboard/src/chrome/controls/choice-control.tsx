import type { ReactElement } from 'react'
import { ActionDockTrigger, ActionMenu } from '@blacksmith/ui-kit'

interface Choice {
  label: string
  icon?: ReactElement
  isChosen: boolean
  choose: () => void
}

interface Props {
  label: string
  icon: ReactElement
  choices: readonly Choice[]
}

/** A bar button that opens a menu of choices, the one in force marked. */
export function ChoiceControl({ label, icon, choices }: Props) {
  return (
    <ActionMenu
      trigger={<ActionDockTrigger icon={icon} aria-label={label} title={label} />}
      items={choices.map((choice) => ({
        label: choice.isChosen ? `${choice.label} ✓` : choice.label,
        icon: choice.icon,
        onClick: choice.choose,
      }))}
    />
  )
}
