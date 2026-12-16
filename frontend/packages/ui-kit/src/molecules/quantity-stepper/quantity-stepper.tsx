import { HStack } from '@chakra-ui/react'
import { Minus, Plus } from 'lucide-react'
import { IconButton, NumberInput, NumberInputField, Text } from '../../atoms'

export interface QuantityStepperProps {
  /** The field's accessible name; the stepper has no visible label. */
  label: string
  /** A string while the reader retypes it, so the field can be empty. */
  value: number | string
  /** As `NumberInput` reports it: the text, and its number. */
  onChange: (valueAsString: string, valueAsNumber: number) => void
  min?: number
  max?: number
  step?: number
  isDisabled?: boolean
  /** Beside the count: "seats", "learners". */
  unit?: string
}

/** A count stepped with − and + either side of a field it can also be
 *  typed into. */
export function QuantityStepper({
  label,
  value,
  onChange,
  min = 0,
  max = Number.MAX_SAFE_INTEGER,
  step = 1,
  isDisabled,
  unit,
}: QuantityStepperProps) {
  const count = Number(value) || 0
  const stepTo = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next))
    onChange(String(clamped), clamped)
  }

  return (
    <HStack spacing="xs">
      <IconButton
        aria-label={`Decrease ${label.toLowerCase()}`}
        icon={<Minus size={16} />}
        variant="secondary"
        onClick={() => stepTo(count - step)}
        isDisabled={isDisabled || count <= min}
      />
      <NumberInput value={value} min={min} max={max} step={step} w="76px" isDisabled={isDisabled} onChange={onChange}>
        <NumberInputField
          aria-label={label}
          textAlign="center"
          fontFamily="mono"
          fontSize="18px"
          fontWeight={500}
          px="sm"
        />
      </NumberInput>
      {unit && (
        <Text variant="eyebrow" color="ink.muted" px="xs">
          {unit}
        </Text>
      )}
      <IconButton
        aria-label={`Increase ${label.toLowerCase()}`}
        icon={<Plus size={16} />}
        variant="secondary"
        onClick={() => stepTo(count + step)}
        isDisabled={isDisabled || count >= max}
      />
    </HStack>
  )
}
