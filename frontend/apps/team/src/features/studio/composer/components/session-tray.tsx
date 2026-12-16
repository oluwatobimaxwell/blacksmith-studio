import { Power } from 'lucide-react'
import { Button, IconButton, Tooltip } from '@blacksmith/ui-kit'
import type { ChatTarget } from '@/api/hooks/chat'
import type { RunControls } from '../../run/hooks/use-run-controls'
import type { StudioPerson } from '../../run/utils/run-clock/studio-cast'
import { UsageModal } from '../../screen/components/usage/usage-modal'
import { useSessionUsageTray } from '../hooks/use-session-usage-tray'
import { EndSessionConfirm } from './end-session-confirm'

interface Props {
  projectId: string
  controls: RunControls
  teammate: StudioPerson
  target: ChatTarget
  /** The reader may write in this chat, so may end its session. */
  canEnd: boolean
}

/** The composer's word on the session, beside send and kept quiet: what it has used, as faint text that opens the
 *  details, and, while one is open, ending it, asked first. */
export function SessionTray({ projectId, controls, teammate, target, canEnd }: Props) {
  const tray = useSessionUsageTray(projectId, target)
  return (
    <>
      {tray.tokens && (
        <Tooltip label="Used this session" openDelay={300}>
          <Button
            variant="ghost"
            size="xs"
            px="6px"
            color="ink.faint"
            fontSize="11.5px"
            fontWeight={500}
            sx={{ fontVariantNumeric: 'tabular-nums' }}
            aria-label={`${tray.tokens} tokens used this session`}
            onClick={tray.details.onOpen}
          >
            {tray.tokens}
          </Button>
        </Tooltip>
      )}
      {canEnd && controls.isLive && (
        <Tooltip label="End session" openDelay={300}>
          <IconButton
            aria-label="End session"
            icon={<Power size={14} aria-hidden />}
            variant="ghost"
            size="sm"
            borderRadius="lg"
            color="ink.faint"
            _hover={{ color: 'danger', bg: 'surface.subtle' }}
            isLoading={controls.isEnding}
            onClick={controls.confirmEnd.onOpen}
          />
        </Tooltip>
      )}
      <UsageModal
        isOpen={tray.details.isOpen}
        onClose={tray.details.onClose}
        usage={tray.usage}
        isLive={controls.isLive}
      />
      <EndSessionConfirm controls={controls} teammateName={teammate.name} />
    </>
  )
}
