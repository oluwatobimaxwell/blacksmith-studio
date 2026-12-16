import { ActionDockToggle } from '@blacksmith/ui-kit'
import { Lock } from 'lucide-react'
import type { ControlProps } from '../../registry/element-definition'

/** Locking what is selected in place, pressed while all of it is locked. */
export function LockControl({ elements, actions }: ControlProps) {
  const locked = elements.every((element) => element.locked)
  return (
    <ActionDockToggle
      icon={Lock}
      label={locked ? 'Unlock' : 'Lock'}
      tooltip={locked ? 'Unlock' : 'Lock'}
      isPressed={locked}
      onClick={actions.toggleLock}
    />
  )
}
