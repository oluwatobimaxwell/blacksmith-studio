import type { ReactNode } from 'react'
import { SettingsCard, Switch } from '@blacksmith/ui-kit'

interface Props {
  id: string
  title: string
  description: string
  isChecked: boolean
  onChange: (isChecked: boolean) => void
  /** What else it asks, shown while it is on. */
  children?: ReactNode
}

/** One way of working, as a card with its switch in the corner, and what it asks once it is on. */
export function WorkSwitchCard({ id, title, description, isChecked, onChange, children }: Props) {
  return (
    <SettingsCard
      title={title}
      description={description}
      action={
        <Switch id={id} aria-label={title} isChecked={isChecked} onChange={(event) => onChange(event.target.checked)} />
      }
    >
      {isChecked ? children : undefined}
    </SettingsCard>
  )
}
