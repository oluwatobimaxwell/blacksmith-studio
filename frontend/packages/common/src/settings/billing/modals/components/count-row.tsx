import { useState } from 'react'
import { Box, Flex } from '@chakra-ui/react'
import { NumberField, Pill, PillGroup, Text } from '@blacksmith/ui-kit'

interface CountRowProps {
  label: string
  /** The common answers, offered as one click each. */
  options: readonly number[]
  value: number
  /** How an option reads on its pill — "5", "3 months". */
  formatOption: (n: number) => string
  /** Accessible name for the free input, which has no visible label
   *  of its own; the row's heading is the visible one. */
  fieldLabel: string
  isDisabled?: boolean
  onChange: (n: number) => void
}

/**
 * A number answered in one click, or typed if none of them fit.
 *
 * The pills and a stepper used to sit side by side, permanently. Two
 * controls for one value, on every row, and the answer to "how many
 * people" arrived looking like a form to fill in rather than a
 * question to answer. A row is now a row: pills, and the last one
 * opens a field.
 *
 * Still one value behind both. The pills write the same state the
 * field shows, so a typed number that happens to match an option
 * lights that option up — there is no mode to be in and no way for the
 * two to disagree.
 */
export function CountRow({ label, options, value, formatOption, fieldLabel, isDisabled, onChange }: CountRowProps) {
  const isPreset = options.includes(value)
  // Purely which controls are on screen. The value itself lives above
  // this component, so nothing here can be the reason a total is wrong.
  const [isTyping, setIsTyping] = useState(false)

  const choose = (n: number) => {
    setIsTyping(false)
    onChange(n)
  }

  return (
    <Box>
      <Text fontSize="14px" fontWeight={600} color="ink" mb="sm">
        {label}
      </Text>
      <Flex gap="xs" wrap="wrap" align="center">
        <PillGroup
          options={options.map((n) => ({
            value: n,
            label: formatOption(n),
            isDisabled,
          }))}
          value={value}
          onChange={choose}
          size="md"
          ariaLabel={label}
        />
        {/* Active on the value rather than on the disclosure, so
            exactly one pill in the row is lit at any moment — typing a
            number that is on a pill lights the pill, not this.

            Named per row, because "Other" alone is the same word twice
            on the screen and a screen reader hears no difference. The
            visible word starts the name, so speaking "Other" still
            hits it. */}
        <Pill
          aria-label={`Other ${fieldLabel.toLowerCase()}`}
          isActive={!isPreset}
          isDisabled={isDisabled}
          size="md"
          onClick={() => setIsTyping(true)}
        >
          Other
        </Pill>
      </Flex>

      {(isTyping || !isPreset) && (
        <Box w="112px" mt="sm">
          <NumberField
            aria-label={fieldLabel}
            value={value}
            onChange={(_, n) => onChange(Number.isFinite(n) ? n : 1)}
            min={1}
            isDisabled={isDisabled}
          />
        </Box>
      )}
    </Box>
  )
}
