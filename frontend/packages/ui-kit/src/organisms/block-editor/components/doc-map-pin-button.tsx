import { Pin, PinOff } from 'lucide-react'
import { IconButton } from '../../../atoms/icon-button'
import { Tooltip } from '../../../atoms/tooltip'
import type { DocMapState } from '../use-doc-map'

/** Keeps the doc's contents open beside it, or puts them back into the map at its edge. */
export function DocMapPinButton({ map }: { map: DocMapState }) {
  const label = map.isPinned ? 'Unpin contents' : 'Keep contents open'
  return (
    <Tooltip label={label} openDelay={300}>
      <IconButton
        aria-label={label}
        size="xs"
        variant="ghost"
        color="ink.faint"
        _hover={{ color: 'ink' }}
        icon={map.isPinned ? <PinOff size={13} aria-hidden /> : <Pin size={13} aria-hidden />}
        onClick={() => map.setPinned(!map.isPinned)}
      />
    </Tooltip>
  )
}
