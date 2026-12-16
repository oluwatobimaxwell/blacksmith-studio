import {
  Button,
  Flex,
  Modal,
  ModalBody,
  ModalCloseButton,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalOverlay,
  Text,
} from '@blacksmith/ui-kit'
import type { ProviderOption } from '../utils/providers'
import { ProviderOptionRow } from './components/provider-option-row'

interface ProviderChoiceModalProps {
  isOpen: boolean
  isCheckingOut: boolean
  options: ProviderOption[]
  selected: ProviderOption | null
  /** What is being bought, which is the same either way. */
  purchase: string
  totalCents: number
  /** Writes the purchase in a given provider's currency, or '' when
   *  we have no rate to write it with. */
  formatIn: (currency: string, cents: number) => string
  onSelect: (slug: string) => void
  onClose: () => void
  onConfirm: () => void
}

/**
 * Confirming who takes the money.
 *
 * What is bought is settled by the time this opens; the only question
 * left is which of two charges the buyer's card will accept. That is
 * not a preference we can infer — a Lagos card is debited in naira
 * and meets a dollar charge with a failure or a fee, and a card
 * abroad meets a naira charge the same way — so it is asked rather
 * than decided, with the likely answer already selected from the
 * reader's timezone.
 *
 * A step between "Continue to checkout" and the redirect, which is a
 * step this flow otherwise spent every version removing. It earns its
 * place because the next thing that happens is a hand-off to somebody
 * else's domain: knowing whether Stripe or Flutterwave is about to
 * appear is the difference between a redirect and a surprise, and a
 * surprise on a payment page is an abandoned purchase.
 *
 * It does not open when there is only one way to pay — see
 * `useCheckoutProvider`.
 */
export function ProviderChoiceModal({
  isOpen,
  isCheckingOut,
  options,
  selected,
  purchase,
  totalCents,
  formatIn,
  onSelect,
  onClose,
  onConfirm,
}: ProviderChoiceModalProps) {
  return (
    <Modal isOpen={isOpen} onClose={onClose} isCentered size="md">
      <ModalOverlay />
      <ModalContent>
        <ModalHeader>How would you like to pay?</ModalHeader>
        <ModalCloseButton />
        <ModalBody>
          <Text variant="muted" color="ink.muted">
            {purchase}, either way. The difference is the currency your card is charged in.
          </Text>

          <Flex direction="column" gap="sm" mt="lg">
            {options.map((option) => (
              <ProviderOptionRow
                key={option.slug}
                option={option}
                amount={formatIn(option.charge_currency, totalCents)}
                isSelected={selected?.slug === option.slug}
                isDisabled={isCheckingOut}
                onSelect={() => onSelect(option.slug)}
              />
            ))}
          </Flex>
        </ModalBody>
        <ModalFooter gap="sm">
          <Button variant="subtle" onClick={onClose} isDisabled={isCheckingOut}>
            Back
          </Button>
          {/* Named, because pressing it leaves for that vendor's own
              page. "Confirm" would make the destination the surprise
              this modal exists to remove. */}
          <Button
            variant="primary"
            onClick={onConfirm}
            isLoading={isCheckingOut}
            loadingText="Opening checkout…"
            isDisabled={!selected}
          >
            Continue to {selected?.name ?? 'checkout'}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  )
}
