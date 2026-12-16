import { Box } from '@chakra-ui/react'
import { Popover, PopoverBody, PopoverContent, PopoverTrigger, Text, Tooltip, useDisclosure } from '@blacksmith/ui-kit'
import { WORKING_STYLES } from '../../screen/utils/working-styles'
import { useWorkingStyle } from '../../screen/hooks/use-working-style'
import { TrayButton } from './tray-button'
import { WorkingStyleRow } from './working-style-row'

/** A tool in the composer: how the agent works with you, by its icon, named on hover, changed in one pick. */
export function WorkingStyleMenu() {
  const working = useWorkingStyle()
  const menu = useDisclosure()
  const Icon = working.style.icon
  return (
    <Popover isOpen={menu.isOpen} onOpen={menu.onOpen} onClose={menu.onClose} placement="top-start" isLazy>
      <Tooltip label={working.style.label} placement="top" openDelay={300}>
        <Box display="inline-flex">
          <PopoverTrigger>
            <TrayButton aria-label={`Working style: ${working.style.label}`} icon={<Icon size={15} aria-hidden />} />
          </PopoverTrigger>
        </Box>
      </Tooltip>
      <PopoverContent w="300px" borderRadius="xl" boxShadow="lg">
        <PopoverBody p="xs" role="menu" aria-label="Working style">
          {WORKING_STYLES.map((style) => (
            <WorkingStyleRow
              key={style.value}
              style={style}
              isCurrent={style.value === working.style.value}
              onPick={() => {
                working.choose(style.value)
                menu.onClose()
              }}
            />
          ))}
          <Text fontSize="11.5px" color="ink.faint" px="sm" pt="xs" pb="2px">
            Applies from your next session.
          </Text>
        </PopoverBody>
      </PopoverContent>
    </Popover>
  )
}
