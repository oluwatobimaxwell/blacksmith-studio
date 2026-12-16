import type { StudioStatus } from '../../utils/studio-status'
import { StateDot } from '../details/state-dot'

/** How the session stands, as a dot: a pulse while something happens, green when ready, grey otherwise. */
export function StatusDot({ tone }: { tone: StudioStatus['tone'] }) {
  return <StateDot isLive={tone === 'working'} color={tone === 'ready' ? 'success' : 'ink.faint'} />
}
