import { useDisclosure } from '@blacksmith/ui-kit'

/** Something done once asked and confirmed: asking opens the confirmation, confirming runs it and closes it when the
 *  server has answered. */
export function useConfirmedAction(run: (done: () => void) => void, isPending: boolean) {
  const confirm = useDisclosure()
  return {
    isAsking: confirm.isOpen,
    ask: confirm.onOpen,
    cancel: confirm.onClose,
    isPending,
    confirm: () => run(confirm.onClose),
  }
}
