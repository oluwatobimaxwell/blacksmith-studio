import { Server } from 'lucide-react'
import { Center, Flex, SimpleGrid } from '@chakra-ui/react'
import { Badge, ModalBody, ModalCloseButton, ModalHeader, Text } from '@blacksmith/ui-kit'
import type { SandboxMachine } from '@blacksmith/api'
import { machineBytes, machineCopy, machineName, machineTime, machineWhen } from '../../utils/machine-copy'
import { PanelSection } from '@/shared/components/panel-section'
import { MachineFact } from './machine-fact'
import { MetricTile } from '../../../components/tiles/metric-tile'
import { RebuildSandbox } from './rebuild-sandbox'
import type { ChatTarget } from '@/api/hooks/chat'

interface Props {
  machine: SandboxMachine
  /** Offered to whoever may decide for the ticket: throw this sandbox away for a fresh one. */
  rebuild?: { target: ChatTarget; onDone: () => void }
}

/** One machine: what it is doing, what it is using, when it ran and what it runs, and rebuilding it. */
export function MachineDetail({ machine, rebuild }: Props) {
  const copy = machineCopy(machine)
  const time = machineTime(machine)
  const reading = copy.isWorking ? machine.reading : null
  const hasSystem = Boolean(machine.os_name || machine.kernel || machine.arch)

  return (
    <>
      <ModalHeader pb="sm">
        <Flex align="center" gap="md" pr="xl">
          <Center boxSize="40px" borderRadius="lg" bg="surface.raised" color="ink.subtle" flexShrink={0}>
            <Server size={18} aria-hidden />
          </Center>
          <Flex direction="column" gap="2px" flex={1} minW={0}>
            <Flex align="center" gap="sm">
              <Text fontSize="15px" fontWeight={600} noOfLines={1}>
                {copy.line}
              </Text>
              <Badge intent={copy.intent}>{copy.badge}</Badge>
            </Flex>
            <Text variant="mono" fontSize="11.5px" color="ink.muted" noOfLines={1} title={machine.name}>
              {[machineName(machine), time].filter(Boolean).join(' · ')}
            </Text>
          </Flex>
        </Flex>
      </ModalHeader>
      <ModalCloseButton />
      <ModalBody pb="lg">
        <Flex direction="column" gap="lg">
          {machine.message && (
            <Text fontSize="13px" color="ink.muted">
              {machine.message}
            </Text>
          )}
          {reading ? (
            <SimpleGrid columns={2} spacing="sm">
              <MetricTile
                label="CPU"
                value={`${Math.round(reading.cpu_percent)}%`}
                detail={`of ${reading.cpus} CPUs`}
                percent={reading.cpu_percent}
                warnAt={90}
              />
              <MetricTile
                label="Memory"
                warnAt={90}
                value={machineBytes(reading.memory_bytes)}
                detail={`of ${machineBytes(reading.memory_limit_bytes)}`}
                percent={reading.memory_limit_bytes ? (reading.memory_bytes / reading.memory_limit_bytes) * 100 : 0}
              />
              <MetricTile
                label="Network"
                value={machineBytes(reading.network_in_bytes)}
                detail={`in, ${machineBytes(reading.network_out_bytes)} out`}
              />
              <MetricTile label="Processes" value={String(reading.processes)} detail="running" />
            </SimpleGrid>
          ) : (
            <Flex p="md" borderRadius="lg" bg="surface.raised">
              <Text fontSize="12.5px" color="ink.muted">
                CPU and memory show while the agent is working on it.
              </Text>
            </Flex>
          )}
          <SimpleGrid columns={{ base: 1, sm: 2 }} spacing="lg">
            <PanelSection label="Timeline">
              <Flex direction="column">
                <MachineFact label="Started" value={machineWhen(machine.created_at)} />
                <MachineFact label="Ready" value={machine.ready_at ? machineWhen(machine.ready_at) : 'Not yet'} />
                <MachineFact label="Ended" value={machine.ended_at ? machineWhen(machine.ended_at) : 'Still running'} />
              </Flex>
            </PanelSection>
            <PanelSection label="System">
              {hasSystem ? (
                <Flex direction="column">
                  <MachineFact label="OS" value={machine.os_name || 'Unknown'} />
                  <MachineFact label="Kernel" value={machine.kernel || 'Unknown'} />
                  <MachineFact label="Architecture" value={machine.arch || 'Unknown'} />
                </Flex>
              ) : (
                <Text fontSize="12.5px" color="ink.muted" py="6px">
                  Not recorded for this agent computer.
                </Text>
              )}
            </PanelSection>
          </SimpleGrid>
          {rebuild && <RebuildSandbox target={rebuild.target} onDone={rebuild.onDone} />}
        </Flex>
      </ModalBody>
    </>
  )
}
