import { Box } from '@chakra-ui/react'
import { NumberField, Text } from '@blacksmith/ui-kit'

interface CustomAmountProps {
  credits: number
  minCredits: number
  isDisabled?: boolean
  onChange: (credits: number) => void
}

/**
 * One field, for the buyer who already knows their number.
 *
 * The path this replaces asked for a team size, a runway and a
 * per-person rate to arrive at the same figure. That is the right
 * machinery for provisioning a department and the wrong machinery for
 * "I want thirty thousand", which is what someone opening this
 * actually means.
 */
export function CustomAmount({ credits, minCredits, isDisabled, onChange }: CustomAmountProps) {
  const isBelowFloor = credits > 0 && credits < minCredits

  return (
    <Box maxW="360px">
      {/* The field stays narrow: a credit count is four or five digits,
          and a full-width field reads as the main event, which the
          amounts above it are. */}
      <Box maxW="200px">
        <NumberField
          label="Credits to buy"
          value={credits}
          onChange={(_, n) => onChange(Number.isFinite(n) ? n : 0)}
          min={0}
          step={500}
          isDisabled={isDisabled}
        />
      </Box>
      <Text fontSize="12.5px" color="ink.muted" mt="xs">
        {isBelowFloor
          ? `The smallest purchase is ${minCredits.toLocaleString()} credits: the payment provider will not take a charge under that.`
          : `${minCredits.toLocaleString()} credits or more. There is no upper limit.`}
      </Text>
    </Box>
  )
}
