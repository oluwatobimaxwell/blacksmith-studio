import { Maximize2, Minimize2, X } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { IconButton, Tooltip } from '../../atoms'

export interface ModalShellControlsProps {
  onClose: () => void
  /** Leave the close button out. */
  hideCloseButton?: boolean
  isFullScreen?: boolean
  /** Offers the full-screen button, from `md` up: below it the dialog already fills the screen. */
  onToggleFullScreen?: () => void
}

/** A big modal's full-screen and close buttons, side by side, wherever the modal sets them. */
export function ModalShellControls({
  onClose,
  hideCloseButton = false,
  isFullScreen = false,
  onToggleFullScreen,
}: ModalShellControlsProps) {
  const sizeLabel = isFullScreen ? 'Exit full screen' : 'Full screen'
  return (
    <HStack spacing="xs">
      {onToggleFullScreen && (
        <Tooltip label={sizeLabel} openDelay={300}>
          <IconButton
            aria-label={sizeLabel}
            icon={isFullScreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            variant="subtle"
            size="sm"
            display={{ base: 'none', md: 'inline-flex' }}
            onClick={onToggleFullScreen}
          />
        </Tooltip>
      )}
      {!hideCloseButton && (
        <IconButton aria-label="Close" icon={<X size={16} />} variant="subtle" size="sm" onClick={onClose} />
      )}
    </HStack>
  )
}
