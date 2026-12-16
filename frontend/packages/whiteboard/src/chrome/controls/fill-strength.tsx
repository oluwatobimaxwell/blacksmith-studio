import { HStack, VStack } from '@chakra-ui/react'
import { Button, Text } from '@blacksmith/ui-kit'
import { useFillStrength } from '../../hooks/use-fill-strength'
import type { ControlProps } from '../../registry/element-definition'
import { SpectrumStrip } from './spectrum-strip'

/** How strong a fill is, under the fill's colours: a strip from the page to the whole colour, or back to the soft tint
 *  every fill starts at. */
export function FillStrength({ elements, actions }: ControlProps) {
  const alpha = useFillStrength(elements, actions)
  return (
    <VStack align="stretch" spacing="xs" pt="sm" mt="sm" borderTopWidth="1px" borderColor="border.subtle">
      <HStack justify="space-between">
        <Text fontSize="xs" fontWeight={500}>
          Alpha
        </Text>
        <HStack spacing="xs">
          {!alpha.isSoft && (
            <Button size="xs" variant="subtle" onClick={alpha.soften}>
              Soft
            </Button>
          )}
          <Text variant="mono" fontSize="xs" color="ink.muted" minW="32px" textAlign="right">
            {alpha.isSoft ? 'Soft' : `${alpha.shown}%`}
          </Text>
        </HStack>
      </HStack>
      <SpectrumStrip
        label="Fill alpha"
        background={`linear-gradient(to right, ${alpha.from}, ${alpha.to})`}
        at={alpha.shown / 100}
        knob={alpha.knob}
        pick={alpha.pick}
        release={alpha.keep}
      />
    </VStack>
  )
}
