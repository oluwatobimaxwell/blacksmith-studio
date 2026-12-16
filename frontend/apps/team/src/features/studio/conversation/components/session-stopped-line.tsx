import { Unplug } from 'lucide-react'
import type { StopReasonEnum } from '@blacksmith/api'
import { sessionStopCopy } from '../utils/session-stop-copy'
import { RunNote } from './run-note'

interface Props {
  reason: StopReasonEnum
  teammateName: string
}

/** A session ended for it, not by its own work: what happened, that the work is safe, and what the next message
 *  does. */
export function SessionStoppedLine({ reason, teammateName }: Props) {
  return <RunNote icon={Unplug} tone="warning" label="Session ended" text={sessionStopCopy(reason, teammateName)} />
}
