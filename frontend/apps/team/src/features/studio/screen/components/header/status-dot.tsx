import type { StudioStatus } from '../../utils/studio-status'
import { StateDot } from '../details/state-dot'
import { TONE_COLOR } from '../../utils/studio-tone-color'

/** How the session stands, as a dot: a pulse while something happens, amber while a turn waits for a machine, green
 *  when ready, grey otherwise. */
export function StatusDot({ tone }: { tone: StudioStatus['tone'] }) {
  return <StateDot isLive={tone === 'working'} color={TONE_COLOR[tone]} />
}
