import { createElement } from 'react'
import type { PanelSelection } from '../../side-panel/utils/panel-selection'
import { STEP_TITLES } from '../../side-panel/utils/step-titles'

/** A step picked in the chat, as the tab it opens in: the one shown while it is open, named for its kind; closing it
 *  puts it away. */
export function stepTabOf(step: PanelSelection, onClose: () => void) {
  const { label, Icon } = STEP_TITLES[step.type]
  return {
    value: 'step' as const,
    key: 'step',
    copy: null,
    label,
    icon: createElement(Icon, { size: 15, 'aria-hidden': true }),
    onOpen: undefined,
    onClose,
    badge: undefined,
    isActive: true,
  }
}
