import type { PanelSelection } from '../../../side-panel/hooks/use-side-panel'
import type { StudioPreviewSteps } from '../../hooks/use-studio-preview-steps'
import { useAppStep } from '../../hooks/use-app-step'
import type { TurnBlock, TurnItem } from '../../utils/timeline-types'
import { AppStepView } from './app-step-view'

interface Props {
  chat: StudioPreviewSteps
  turn: TurnItem
  block: Extract<TurnBlock, { type: 'app' }>
  isLive: boolean
  selectedId: string | null
  onSelect: (selection: PanelSelection) => void
}

/** One of a code chat's apps as its card, read from the chat. */
export function AnsweredAppStep({ chat, turn, block, isLive, selectedId, onSelect }: Props) {
  const app = useAppStep({ chat, block, isLive, isRunLive: turn.isLive })
  return (
    <AppStepView app={app} turn={turn} work={block.work} isLive={isLive} selectedId={selectedId} onSelect={onSelect} />
  )
}
