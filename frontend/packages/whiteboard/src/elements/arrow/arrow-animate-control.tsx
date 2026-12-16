import { ActionDockToggle } from '@blacksmith/ui-kit'
import { Play } from 'lucide-react'
import type { ControlProps } from '../../registry/element-definition'

/** Making the selected arrows flow, pressed while all of them do. */
export function ArrowAnimateControl({ elements, actions }: ControlProps) {
  const animated = elements.every((element) => (element as { animated?: boolean }).animated)
  return (
    <ActionDockToggle
      icon={Play}
      label="Animate"
      tooltip="Animate"
      isPressed={animated}
      onClick={() => actions.update((element) => ({ ...element, animated: !animated }))}
    />
  )
}
