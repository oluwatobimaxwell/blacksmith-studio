import { useAgentByRole } from '@/api/hooks/ai'

/**
 * Resolves the copy that references a teammate by name so the help page
 * never hardcodes it — the engineering manager's display name comes
 * from whoever currently fills the `em` role. Falls back to a
 * role-based phrase while the lookup is in flight.
 */
export function useHelpPage() {
  const { data: em } = useAgentByRole('em')
  return { emName: em?.name ?? 'Your engineering manager' }
}
