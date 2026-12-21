import { memo } from 'react'
import type { PanelSelection } from '../../../side-panel/hooks/use-side-panel'
import type { TurnBlock, TurnItem } from '../../utils/timeline-types'
import { usePreviewSteps } from '../preview-step/preview-steps-context'
import { AnsweredAppStep } from './answered-app-step'

interface Props {
  turn: TurnItem
  block: Extract<TurnBlock, { type: 'app' }>
  /** The agent is at work on the app now. */
  isLive: boolean
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/** Work on one of the chat's Studio apps, drawn as the app's card; nothing outside a code chat. */
export const AppStepCard = memo(function AppStepCard(props: Props) {
  const chat = usePreviewSteps()
  return chat ? <AnsweredAppStep chat={chat} {...props} /> : null
})
