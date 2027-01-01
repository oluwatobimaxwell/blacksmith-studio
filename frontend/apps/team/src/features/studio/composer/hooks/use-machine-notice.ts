import { useMemo } from 'react'
import type { SandboxMachine } from '@blacksmith/api'
import { useConnectionStatus } from '@blacksmith/common/realtime'
import { useHeldFor } from '@/shared/hooks/use-held-for'
import { machinesInOrder } from '../../run/utils/machine-copy'
import { machineNotice } from '../utils/machine-notice'

/** A blip of a few seconds is not worth a note; a connection down longer is. */
const OFFLINE_AFTER_MS = 4000

/** The note over the composer about the chat's machine, from Studio's connection and the chat's newest sandbox. */
export function useMachineNotice(machines: SandboxMachine[], teammateName: string) {
  const isOffline = useHeldFor(useConnectionStatus() !== 'open', OFFLINE_AFTER_MS)
  const latest = useMemo(() => machinesInOrder(machines)[0] ?? null, [machines])
  return machineNotice(isOffline, latest, teammateName)
}
