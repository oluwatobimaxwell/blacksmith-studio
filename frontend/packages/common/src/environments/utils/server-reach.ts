import type { MachineChoice } from '@blacksmith/api'

/** Whether we reached the server on ports 80 and 443 when it last connected: what its addresses need to load. */
export function isOpenToWeb(server: Pick<MachineChoice, 'reach'> | null | undefined): boolean {
  const reach = (server?.reach ?? {}) as { http?: boolean; https?: boolean }
  return !!reach.http && !!reach.https
}
