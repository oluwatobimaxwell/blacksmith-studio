import { Terminal } from 'lucide-react'
import { VStack } from '@chakra-ui/react'
import type { Machine } from '@blacksmith/api'
import { Button, DescriptionList, Flex, Text } from '@blacksmith/ui-kit'
import { machineDetails, machineMeters, machineReadiness, machineState } from '../utils/machine-copy'
import { Checklist } from '../../checklist'
import { DrawerSection } from './drawer-section'
import { MachineUpdate } from './machine-update'
import { MachineMeters } from './machine-meters'

interface Props {
  machine: Machine
  onShowCommand: (machine: Machine) => void
  onUpdate: (machine: Machine) => void
  isUpdating: boolean
}

/** A machine at a glance: how busy, whether previews can run on it and what to do if not, and all it is. One still
 *  waiting to join shows how to link it instead. */
export function MachineOverview({ machine, onShowCommand, onUpdate, isUpdating }: Props) {
  const state = machineState(machine)
  const readiness = machineReadiness(machine)
  const meters = machineMeters(machine)
  return (
    <VStack align="stretch" spacing="xl" pb="md">
      {machine.state === 'waiting' ? (
        <DrawerSection title="Link it">
          <Text fontSize="13px" color="ink.muted">
            Run the link command on the server, as root or a user who can use Docker. It shows here as online a few
            seconds later.
          </Text>
          <Flex>
            <Button
              size="sm"
              variant="primary"
              leftIcon={<Terminal size={14} aria-hidden />}
              onClick={() => onShowCommand(machine)}
            >
              Show the link command
            </Button>
          </Flex>
        </DrawerSection>
      ) : (
        <>
          {machine.state === 'offline' && (
            <Text fontSize="13px" color="ink.muted">
              {state.label}. It comes back by itself once the server is on and can reach the internet.
            </Text>
          )}
          {meters.length > 0 && (
            <DrawerSection title="Usage">
              <MachineMeters meters={meters} />
            </DrawerSection>
          )}
          <DrawerSection title={readiness.isReady ? 'Ready for previews' : 'Before previews can run here'}>
            <Checklist checks={readiness.checks} />
          </DrawerSection>
          {machine.is_outdated && <MachineUpdate machine={machine} onUpdate={onUpdate} isUpdating={isUpdating} />}
          <DrawerSection title="Machine">
            <DescriptionList items={machineDetails(machine)} labelWidth="150px" />
          </DrawerSection>
        </>
      )}
    </VStack>
  )
}
