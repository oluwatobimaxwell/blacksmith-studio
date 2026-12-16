import { SimpleGrid } from '@chakra-ui/react'
import { Flex, Progress, Text } from '@blacksmith/ui-kit'
import { meterColor, type MachineMeter } from '../utils/machine-copy'

/** How busy a machine is. Compact in the list, a share each; with what each share means in its details. */
export function MachineMeters({ meters, isCompact = false }: { meters: MachineMeter[]; isCompact?: boolean }) {
  if (meters.length === 0) return null
  return (
    <SimpleGrid columns={isCompact ? 3 : 1} spacing={isCompact ? 'md' : 'md'} maxW={isCompact ? '420px' : undefined}>
      {meters.map((meter) => (
        <Flex key={meter.label} direction="column" gap="4px" minW={0}>
          <Flex justify="space-between" gap="xs">
            <Text fontSize={isCompact ? '11px' : '12.5px'} color="ink.muted">
              {meter.label}
            </Text>
            <Text
              fontSize={isCompact ? '11px' : '12.5px'}
              color="ink.faint"
              sx={{ fontVariantNumeric: 'tabular-nums' }}
            >
              {isCompact ? `${meter.percent}%` : meter.detail}
            </Text>
          </Flex>
          <Progress
            value={meter.percent}
            size="xs"
            borderRadius="full"
            aria-label={`${meter.label}: ${meter.detail}`}
            sx={{ '& > div': { bg: meterColor(meter.percent) } }}
          />
        </Flex>
      ))}
    </SimpleGrid>
  )
}
