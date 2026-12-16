import { useStudioField } from '@/stores'
import { asSecurityTab } from '../utils/security-tabs'

/** Which threats a chat's Security tab lists, kept with the chat's view. */
export function useSecurityTab(chatId: string) {
  const [tab, setTab] = useStudioField(chatId, 'security')
  return { tab: asSecurityTab(tab), setTab }
}
