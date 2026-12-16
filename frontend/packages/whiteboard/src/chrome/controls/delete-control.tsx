import { ActionDockToggle } from '@blacksmith/ui-kit'
import { Trash2 } from 'lucide-react'
import type { ControlProps } from '../../registry/element-definition'

/** Taking away what is selected, unless it is locked. */
export function DeleteControl({ actions }: ControlProps) {
  return <ActionDockToggle icon={Trash2} label="Delete" tooltip="Delete" isPressed={false} onClick={actions.remove} />
}
