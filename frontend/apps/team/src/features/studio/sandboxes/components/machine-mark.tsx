import { Box } from '@chakra-ui/react'
import { Monitor } from 'lucide-react'
import type { ProjectSandbox } from '@blacksmith/api'
import { StateDot } from '@/features/studio/screen/components/details/state-dot'
import { SANDBOX_STATUS_LOOK, sandboxStatus } from '../utils'

/** A machine's mark: a screen, with a dot on its corner for what it is doing, pulsing while an agent works in it. */
export function MachineMark({ sandbox, size }: { sandbox: ProjectSandbox; size: number }) {
  const status = sandboxStatus(sandbox)
  const look = SANDBOX_STATUS_LOOK[status]
  return (
    <Box position="relative" display="inline-flex" color="ink.muted" title={look.word}>
      <Monitor size={size} aria-hidden />
      <Box position="absolute" top="-3px" right="-4px" display="inline-flex">
        <StateDot isLive={status === 'working'} color={look.color} />
      </Box>
    </Box>
  )
}
