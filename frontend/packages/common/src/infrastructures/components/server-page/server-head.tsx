import { PlaceLink } from '../../../place'
import { ArrowLeft, Crown, MoreHorizontal, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { HStack, VStack } from '@chakra-ui/react'
import { ActionMenu, Button, Flex, IconButton, Text } from '@blacksmith/ui-kit'
import { StatusPill } from '../../../previews/status-pill/status-pill'
import { machineStatus } from '../../../machines/utils/machine-status'
import { machineFactsLine, machineState } from '../../../machines/utils/machine-copy'
import type { EnvironmentServerModel } from '../../hooks/use-environment-server'
import { ServerEnvironmentChips } from './server-environment-chips'

/** A server page's head, on the page with no panel round it: the way back to the environment's servers, its name with
 *  how it stands and the part it plays, what it is in a grey line, the environments it runs, and at the end updating
 *  its runner when it is behind and the rest of what can be done to it. */
export function ServerHead({ server }: { server: EnvironmentServerModel }) {
  const { machine, edits } = server
  if (!machine) return null
  const state = machineState(machine)
  const items = [
    { icon: <Pencil size={14} aria-hidden />, label: 'Rename', onClick: () => edits.startRename(machine) },
    ...(server.makeMain
      ? [{ icon: <Crown size={14} aria-hidden />, label: 'Make it the main server', onClick: server.makeMain }]
      : []),
    {
      icon: <Trash2 size={14} aria-hidden />,
      label: 'Remove',
      onClick: () => edits.startRemove(machine),
      isDanger: true,
    },
  ]
  return (
    <VStack as="section" aria-label={machine.name} align="stretch" spacing="sm">
      <Flex
        as={PlaceLink}
        to={server.serversHref}
        align="center"
        gap="xs"
        alignSelf="flex-start"
        color="ink.muted"
        _hover={{ color: 'ink' }}
      >
        <ArrowLeft size={13} aria-hidden />
        <Text as="span" fontSize="13px" color="inherit">
          {server.environmentName ? `${server.environmentName} servers` : 'Servers'}
        </Text>
      </Flex>
      <Flex align="flex-start" justify="space-between" gap="md">
        <VStack align="stretch" spacing="2px" minW={0}>
          <Flex align="center" gap="sm" wrap="wrap" minW={0}>
            <Text as="h2" fontSize="17px" fontWeight={500} color="ink" noOfLines={1}>
              {machine.name}
            </Text>
            <StatusPill status={machineStatus(machine)} isPlain />
            {server.role && (
              <Text as="span" fontSize="13px" color="ink.faint">
                {server.role}
              </Text>
            )}
          </Flex>
          <Text fontSize="13px" color="ink.muted" noOfLines={1}>
            {machineFactsLine(machine) || state.label}
          </Text>
          <ServerEnvironmentChips environments={server.environments} />
        </VStack>
        <HStack spacing="sm" align="center" flexShrink={0}>
          {machine.is_outdated && machine.updates_itself && (
            <Button
              size="sm"
              variant="secondary"
              leftIcon={<RefreshCw size={14} aria-hidden />}
              isLoading={edits.isUpdating}
              onClick={() => edits.update(machine)}
            >
              Update runner
            </Button>
          )}
          <ActionMenu
            placement="bottom-end"
            trigger={
              <IconButton
                aria-label={`More for ${machine.name}`}
                icon={<MoreHorizontal size={16} aria-hidden />}
                size="sm"
                variant="ghost"
              />
            }
            items={items}
          />
        </HStack>
      </Flex>
    </VStack>
  )
}
