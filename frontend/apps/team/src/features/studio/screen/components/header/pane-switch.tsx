import { PanelRight } from 'lucide-react'
import { BarIconButton } from '@/shared/components/studio-frame'
import type { StudioSideState } from '../../hooks/use-studio-side'
import { isPaneShown } from '../../utils/studio-side'

/** Shows or hides the tabs: in the bar while they are hidden, at the end of their strip while they are shown. */
export function PaneSwitch({ side }: { side: StudioSideState }) {
  const hasPane = isPaneShown(side.side)
  return (
    <BarIconButton
      label={hasPane ? 'Hide the tabs' : 'Show the tabs'}
      icon={<PanelRight size={17} />}
      isActive={hasPane}
      onClick={side.togglePane}
    />
  )
}
