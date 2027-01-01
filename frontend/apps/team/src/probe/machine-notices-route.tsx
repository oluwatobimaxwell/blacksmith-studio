import { Box, VStack } from '@chakra-ui/react'
import type { SandboxMachine } from '@blacksmith/api'
import { MachineNoticeCard } from '@/features/studio/composer/components/machine-notice-card'
import { machineNotice } from '@/features/studio/composer/utils/machine-notice'

/** Every note the composer can carry about the chat's machine, one under another, for checking their design. */
export function MachineNoticesRoute() {
  return (
    <Box minH="100vh" bg="surface.canvas" py="xxl">
      <VStack spacing="md" align="stretch" maxW="720px" mx="auto">
        <MachineNoticeCard notice={machineNotice(true, null, 'Ada')} />
        <MachineNoticeCard notice={machineNotice(false, { state: 'archived', message: '' } as SandboxMachine, 'Ada')} />
        <MachineNoticeCard notice={machineNotice(false, { state: 'failed', message: '' } as SandboxMachine, 'Ada')} />
        <MachineNoticeCard notice={machineNotice(false, { state: 'lost', message: '' } as SandboxMachine, 'Ada')} />
      </VStack>
    </Box>
  )
}
