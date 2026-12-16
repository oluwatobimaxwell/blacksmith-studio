import type { ReactNode } from 'react'
import type { StudioStatus } from '../../utils/studio-status'
import type { StudioSideState } from '../../hooks/use-studio-side'
import { HeaderStatus } from './header-status'
import { SideSwitches } from './side-switches'
import { StudioBarFrame } from './studio-bar-frame'

interface Props {
  title: string
  /** Where the session stands, under the title. */
  status: StudioStatus
  /** Where leaving goes, said on the way back: "Back to S1-001". */
  backLabel: string
  onBack: () => void
  /** What is beside the chat, and its switches. */
  side: StudioSideState
  /** Before the way back, such as the switch for a chat's sidebar. */
  leading?: ReactNode
  /** The details, opened in a popover from their switch while the tabs are open. */
  details?: ReactNode
}

/**
 * Across the top of the studio: the way back, the chat's title with where its session stands, and the
 * switches for the details and the tabs beside the chat.
 */
export function StudioBar({ title, status, backLabel, onBack, side, leading, details }: Props) {
  return (
    <StudioBarFrame
      title={title}
      subtitle={<HeaderStatus status={status} />}
      backLabel={backLabel}
      onBack={onBack}
      leading={leading}
    >
      <SideSwitches side={side} details={details} />
    </StudioBarFrame>
  )
}
