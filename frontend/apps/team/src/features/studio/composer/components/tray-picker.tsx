import type { ReactElement, ReactNode, RefObject } from 'react'
import { Box } from '@chakra-ui/react'
import { Popover, PopoverContent, PopoverTrigger, Tooltip } from '@blacksmith/ui-kit'
import { TrayButton } from './tray-button'

interface Props {
  /** The button's name, to a screen reader. */
  label: string
  /** What the button says on hover. */
  tooltip: string
  icon: ReactElement
  /** Beside the icon, such as how many there are. */
  badge?: ReactNode
  isOpen: boolean
  onOpen: () => void
  onClose: () => void
  isDisabled?: boolean
  /** The search box the cursor goes to as it opens, where it has one. */
  searchRef?: RefObject<HTMLInputElement | null>
  /** The picker, mounted only while open, so its keys answer only then. */
  children: ReactNode
}

/** A picker opened from a button in the composer's tray, above it: the quick actions, the codebase's files, the
 *  tickets, the review notes. */
export function TrayPicker({
  label,
  tooltip,
  icon,
  badge,
  isOpen,
  onOpen,
  onClose,
  isDisabled = false,
  searchRef,
  children,
}: Props) {
  return (
    <Popover
      isOpen={isOpen}
      onOpen={onOpen}
      onClose={onClose}
      placement="top-start"
      isLazy
      lazyBehavior="unmount"
      initialFocusRef={searchRef}
    >
      <Tooltip label={tooltip} placement="top" openDelay={300}>
        <Box display="inline-flex">
          <PopoverTrigger>
            <TrayButton aria-label={label} icon={icon} label={badge} isDisabled={isDisabled} />
          </PopoverTrigger>
        </Box>
      </Tooltip>
      <PopoverContent w="380px" p={0} overflow="hidden" borderRadius="xl" boxShadow="lg" _focus={{ outline: 'none' }}>
        {children}
      </PopoverContent>
    </Popover>
  )
}
