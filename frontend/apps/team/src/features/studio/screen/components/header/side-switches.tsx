import type { ReactNode } from 'react'
import { Flex } from '@blacksmith/ui-kit'
import type { StudioSideState } from '../../hooks/use-studio-side'
import { DetailsSwitch } from './details-switch'
import { PaneSwitch } from './pane-switch'
import { isPaneShown } from '../../utils/studio-side'

/** At the bar's right end: the details' switch, and the tabs' while they are hidden; once shown, theirs sits at the
 *  end of their own strip. */
export function SideSwitches({ side, details }: { side: StudioSideState; details?: ReactNode }) {
  return (
    <Flex align="center" gap="2px">
      <DetailsSwitch side={side} details={details} />
      {!isPaneShown(side.side) && <PaneSwitch side={side} />}
    </Flex>
  )
}
