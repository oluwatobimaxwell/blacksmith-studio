import { Box, HStack } from '@chakra-ui/react'
import { Tooltip } from '@blacksmith/ui-kit'
import { SKETCH_COLORS } from '../../utils/sketch'

interface Props {
  value: string
  onChange: (color: string) => void
}

/** The colour the next mark is drawn in, as a row of swatches. */
export function SketchColors({ value, onChange }: Props) {
  return (
    <HStack spacing="6px" role="radiogroup" aria-label="Colour">
      {SKETCH_COLORS.map((color) => (
        <Tooltip key={color.value} label={color.label} openDelay={300}>
          <Box
            as="button"
            role="radio"
            aria-checked={value === color.value}
            aria-label={color.label}
            w="20px"
            h="20px"
            borderRadius="full"
            bg={color.value}
            borderWidth="2px"
            borderColor={value === color.value ? 'ink' : 'border.subtle'}
            boxShadow={value === color.value ? '0 0 0 2px var(--chakra-colors-surface-paper) inset' : undefined}
            onClick={() => onChange(color.value)}
          />
        </Tooltip>
      ))}
    </HStack>
  )
}
