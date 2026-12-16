import { useMemo } from 'react'
import { useDisclosure } from '@blacksmith/ui-kit'
import type { SandboxMachine } from '@blacksmith/api'
import { machinesInOrder } from '../utils/machine-copy'

/** The ticket's most recent machine, read from the live list so its detail keeps up, and whether its detail is open. */
export function useMachinesFooter(machines: SandboxMachine[]) {
  const detail = useDisclosure()
  const latest = useMemo(() => machinesInOrder(machines)[0] ?? null, [machines])

  return { latest, isOpen: detail.isOpen, open: detail.onOpen, close: detail.onClose }
}
