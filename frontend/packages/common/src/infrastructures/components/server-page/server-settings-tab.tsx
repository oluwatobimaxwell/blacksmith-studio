import { Pencil, Trash2 } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import { Button, Flex, SettingsCard, Text } from '@blacksmith/ui-kit'
import type { EnvironmentServerModel } from '../../hooks/use-environment-server'

/** A server's settings: its name, and removing it, which takes our software off the server. */
export function ServerSettingsTab({ server }: { server: EnvironmentServerModel }) {
  const { machine, edits } = server
  if (!machine) return null
  return (
    <VStack align="stretch" spacing="lg">
      <SettingsCard
        icon={<Pencil size={16} aria-hidden />}
        title="Name"
        description="What it is called across the workspace's servers."
      >
        <Flex align="center" justify="space-between" gap="md">
          <Text fontSize="14px" color="ink">
            {machine.name}
          </Text>
          <Button size="sm" variant="secondary" onClick={() => edits.startRename(machine)}>
            Rename
          </Button>
        </Flex>
      </SettingsCard>
      <SettingsCard
        icon={<Trash2 size={16} aria-hidden />}
        title="Remove the server"
        description="It leaves the workspace and our software is taken off it. A main server among several hands over to another manager first."
      >
        <Flex>
          <Button
            size="sm"
            variant="danger"
            leftIcon={<Trash2 size={14} aria-hidden />}
            onClick={() => edits.startRemove(machine)}
          >
            Remove {machine.name}
          </Button>
        </Flex>
      </SettingsCard>
    </VStack>
  )
}
