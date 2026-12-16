import { Box, Image } from '@chakra-ui/react'
import { Text } from '@blacksmith/ui-kit'
import type { ProviderOption } from '../../utils/providers'
import { SelectableTile } from './selectable-tile'

interface ProviderOptionRowProps {
  option: ProviderOption
  /** The purchase in this provider's own money — empty when we have
   *  no rate to state it with. */
  amount: string
  isSelected: boolean
  isDisabled?: boolean
  onSelect: () => void
}

/**
 * One way to pay, as a choice.
 *
 * The amount leads on the right in the provider's own currency,
 * because that is the entire question being asked here — the credits
 * are already decided and identical either way.
 *
 * One that cannot take the purchase is shown refusing it rather than
 * hidden. A small naira top-up is beneath Stripe's floor, and a row
 * that vanishes leaves the buyer wondering where their usual way to
 * pay went; a row that says what it takes is an answer.
 *
 * `data-slug` is the row's identity for tests, which would otherwise
 * have to recognise a provider by reading its name out of the copy.
 */
export function ProviderOptionRow({ option, amount, isSelected, isDisabled, onSelect }: ProviderOptionRowProps) {
  return (
    <SelectableTile
      data-slug={option.slug}
      isSelected={isSelected}
      isDisabled={isDisabled || !option.isEligible}
      onSelect={onSelect}
      alignItems="center"
      justifyContent="space-between"
      gap="md"
      w="full"
    >
      <Image
        src={option.logoUrl}
        alt={option.name}
        aria-hidden
        ignoreFallback
        boxSize="32px"
        objectFit="contain"
        borderRadius="sm"
        flexShrink={0}
      />

      <Box minW={0} flex="1">
        <Text as="span" fontWeight={600}>
          {option.name}
        </Text>
        <Text variant="muted" color="ink.muted" mt="xs">
          {option.note}
        </Text>
      </Box>
      {amount && (
        <Text as="span" fontWeight={600} flexShrink={0}>
          {amount}
        </Text>
      )}
    </SelectableTile>
  )
}
