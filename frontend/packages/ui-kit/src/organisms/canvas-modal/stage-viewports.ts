import { Frame, Monitor, Smartphone, Tablet } from 'lucide-react'
import { createElement, type ReactElement } from 'react'
import { PHONE_WIDTH, TABLET_WIDTH, type StageViewport } from './use-stage-canvas'

export interface StageViewportOption {
  value: StageViewport
  /** What a menu row says. */
  label: string
  /** What a screen reader says for an icon-only segment. */
  ariaLabel: string
  icon: ReactElement
  /** The longer form, for a tooltip. */
  description: string
}

/** The windows a page can be opened in, named once for every control
 *  that offers them — the desktop segments and the phone menu. */
export function stageViewportOptions(designWidth: number): StageViewportOption[] {
  return [
    {
      value: 'fill',
      label: 'Fill',
      ariaLabel: 'Fill the stage',
      icon: createElement(Monitor, { size: 13 }),
      description: 'Fill the stage, like a browser tab',
    },
    {
      value: 'designed',
      label: `Designed · ${designWidth}px`,
      ariaLabel: `Designed width, ${designWidth}px`,
      icon: createElement(Frame, { size: 13 }),
      description: `Designed width · ${designWidth}px`,
    },
    {
      value: 'tablet',
      label: 'Tablet',
      ariaLabel: 'Tablet',
      icon: createElement(Tablet, { size: 13 }),
      description: `Tablet · ${TABLET_WIDTH}px`,
    },
    {
      value: 'phone',
      label: 'Phone',
      ariaLabel: 'Phone',
      icon: createElement(Smartphone, { size: 13 }),
      description: `Phone · ${PHONE_WIDTH}px`,
    },
  ]
}
