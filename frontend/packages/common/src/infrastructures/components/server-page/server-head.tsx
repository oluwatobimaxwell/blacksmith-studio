import { PlaceLink } from '../../../place'
import { ArrowLeft, Crown, MoreHorizontal, Pencil, RefreshCw, Trash2 } from 'lucide-react'
import { HStack } from '@chakra-ui/react'
import { ActionMenu, Badge, Button, Flex, IconButton, Surface, Text } from '@blacksmith/ui-kit'
import { StatusGlowLayer } from '../../../environments/components/status-glow-layer'
import { machineGlow } from '../../../machines/utils/machine-glow'
import { machineFactsLine, machineState } from '../../../machines/utils/machine-copy'
import type { EnvironmentServerModel } from '../../hooks/use-environment-server'
import { ServerEnvironmentChips } from './server-environment-chips'

/** A server page's head, lit by how the server stands: the way back to the environment's servers, its name with how
 *  it stands and the part it plays, what it is, and on the right updating its runner when it is behind and the rest
 *  of what can be done to it. */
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
    <Surface
      tone="paper"
      size="md"
      borderWidth="1px"
      borderColor="border.subtle"
      borderRadius="xl"
      position="relative"
      overflow="hidden"
    >
      <StatusGlowLayer dot={machineGlow(machine)} />
      <Flex position="relative" direction="column" gap="md">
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
          <Text as="span" fontSize="12.5px" color="inherit">
            {server.environmentName ? `${server.environmentName} servers` : 'Servers'}
          </Text>
        </Flex>
        <Flex align="flex-start" justify="space-between" gap="md" wrap="wrap">
          <Flex direction="column" gap="xs" minW={0}>
            <HStack spacing="sm" wrap="wrap">
              <Text
                as="h1"
                fontSize={{ base: '20px', md: '24px' }}
                fontWeight={600}
                letterSpacing="-0.02em"
                color="ink"
                noOfLines={1}
              >
                {machine.name}
              </Text>
              <Badge intent={state.intent}>{machine.state === 'waiting' ? 'Waiting' : state.label.split(',')[0]}</Badge>
              {server.role && <Badge intent="neutral">{server.role}</Badge>}
            </HStack>
            <Text fontSize="13px" color="ink.muted" noOfLines={1}>
              {machineFactsLine(machine) || state.label}
            </Text>
            <ServerEnvironmentChips environments={server.environments} />
          </Flex>
          <HStack spacing="sm" align="center">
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
      </Flex>
    </Surface>
  )
}
