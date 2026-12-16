import { Bell } from 'lucide-react'
import { Box, Flex } from '@chakra-ui/react'
import { Badge, Button, Surface, Text } from '@blacksmith/ui-kit'
import { useBrowserPermission } from '../../../notifications'
import { BROWSER_COPY } from '../utils'

/** Browser notifications in this browser: the button that asks, or what the browser already answered. */
export function BrowserNoticesSetting() {
  const { permission, ask } = useBrowserPermission()

  return (
    <Surface tone="subtle" borderRadius="lg" p="lg">
      <Flex align="center" justify="space-between" gap="lg" wrap="wrap">
        <Box minW={0} flex="1">
          <Flex align="center" gap="sm">
            <Box color="ink.muted" lineHeight={0}>
              <Bell size={14} aria-hidden />
            </Box>
            <Text fontSize="14px" fontWeight={600} color="ink">
              Browser notifications
            </Text>
          </Flex>
          <Text fontSize="13px" color="ink.muted" mt="xs">
            {BROWSER_COPY[permission]}
          </Text>
        </Box>
        {permission === 'default' && (
          <Button size="sm" variant="secondary" onClick={ask}>
            Turn on browser notifications
          </Button>
        )}
        {permission === 'granted' && <Badge intent="success">On</Badge>}
      </Flex>
    </Surface>
  )
}
