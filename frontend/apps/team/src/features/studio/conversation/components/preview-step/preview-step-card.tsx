import { memo } from 'react'
import type { PreviewStep } from '@blacksmith/common'
import { AnsweredPreviewStep } from './answered-preview-step'
import { usePreviewSteps } from './preview-steps-context'

interface Props {
  runId: string
  /** The tool call its answer is kept under. */
  callRef: string
  at: string | null
  step: PreviewStep
  isRunLive: boolean
}

/** A step of getting the work showing in Previews, drawn as the card made for it; nothing outside a studio chat. */
export const PreviewStepCard = memo(function PreviewStepCard(props: Props) {
  const chat = usePreviewSteps()
  return chat ? <AnsweredPreviewStep chat={chat} {...props} /> : null
})
