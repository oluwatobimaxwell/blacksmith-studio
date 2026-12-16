import { useCallback, useMemo, useState } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import { useReaderCurrency } from '@blacksmith/common/money-display'
import { orderProviders, type OfferedProvider } from '../utils/providers'

interface UseCheckoutProviderArgs {
  providers: OfferedProvider[] | undefined
  /** Credits already chosen. Providers set their own floors, so this
   *  decides which of them can take the purchase at all. A plan has
   *  no floor and leaves it out. */
  credits?: number
  /** Hand off to checkout with the slug the buyer settled on, or
   *  `undefined` when there was nothing to settle and the server's
   *  default should stand. */
  onCheckout: (provider?: string) => void
}

/**
 * Which of the ways to pay this buyer is taking, and whether to ask.
 *
 * The server says who is on offer; where the buyer is says who goes
 * first. Both are needed and neither side has both: credentials are
 * environment, and the timezone is a browser fact that never reaches
 * the server on this request.
 *
 * The preference is an order, not a decision — `selected` is simply
 * the first option until someone picks another, so there is no
 * default to reset and no effect to run when the list arrives.
 *
 * Where the buyer is comes from their timezone and the currency
 * registry; until it loads, every option keeps the server's order.
 *
 * The dialog lives here too. `start()` is the whole gating rule in
 * one place — ask when there is a choice, otherwise go — so changing
 * it later (remember the last pick, skip the step for a returning
 * buyer) is an edit to this hook rather than to conditionals buried
 * in a full-screen modal.
 */
export function useCheckoutProvider({ providers, credits, onCheckout }: UseCheckoutProviderArgs) {
  // Where the buyer is cannot change while the modal is open, and
  // `credits` moves on every keystroke — so the timezone read stays
  // out of the memo that tracks it.
  const currency = useReaderCurrency()

  const options = useMemo(() => orderProviders(providers ?? [], currency, credits), [providers, currency, credits])

  const [chosen, setChosen] = useState<string | null>(null)
  const chooser = useDisclosure()

  // A slug that is no longer offered — or that the amount has since
  // moved out of reach — falls back to the preferred eligible one
  // rather than leaving a selection that checkout would refuse.
  const picked = options.find((o) => o.slug === chosen)
  const selected = (picked?.isEligible ? picked : null) ?? options.find((o) => o.isEligible) ?? null

  // One way to pay is not a choice, and a dialog offering it is a
  // speed bump between the buyer and something already decided.
  const hasChoice = options.length > 1

  const start = useCallback(() => {
    if (hasChoice) chooser.onOpen()
    else onCheckout(selected?.slug)
  }, [hasChoice, chooser, onCheckout, selected])

  const confirm = useCallback(() => onCheckout(selected?.slug), [onCheckout, selected])

  return {
    options,
    selected,
    select: setChosen,
    hasChoice,
    /** Opens the dialog. */
    ask: chooser.onOpen,
    /** Pressed on the main button: opens the dialog, or leaves. */
    start,
    /** Pressed inside the dialog. */
    confirm,
    isChoosing: chooser.isOpen,
    close: chooser.onClose,
  }
}
