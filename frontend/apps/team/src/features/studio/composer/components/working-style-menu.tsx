import { Box } from '@chakra-ui/react'
import { Popover, PopoverContent, PopoverTrigger, Tooltip, useDisclosure } from '@blacksmith/ui-kit'
import { isDefaultWorkingStyle } from '../../screen/utils/working-styles'
import { useWorkingStyle } from '../../screen/hooks/use-working-style'
import { TrayButton } from './tray-button'
import { WorkingStylePanel } from './working-style-panel'

/** The working style in the composer's tray, by name, only while it is not the usual one: it is chosen in the `+`
 *  menu, and changed here too while it shows. */
export function WorkingStyleMenu() {
  const working = useWorkingStyle()
  const menu = useDisclosure()
  if (isDefaultWorkingStyle(working.style)) return null
  const Icon = working.style.icon
  return (
    <Popover isOpen={menu.isOpen} onOpen={menu.onOpen} onClose={menu.onClose} placement="top-start" isLazy>
      <Tooltip label="Working style" placement="top" openDelay={300}>
        <Box display="inline-flex">
          <PopoverTrigger>
            <TrayButton
              aria-label={`Working style: ${working.style.label}`}
              icon={<Icon size={14} aria-hidden />}
              label={working.style.label}
            />
          </PopoverTrigger>
        </Box>
      </Tooltip>
      <PopoverContent inPortal w="300px" borderRadius="xl" boxShadow="lg">
        <WorkingStylePanel working={working} onPicked={menu.onClose} />
      </PopoverContent>
    </Popover>
  )
}
