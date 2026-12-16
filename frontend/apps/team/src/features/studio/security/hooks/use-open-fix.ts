import { useStudioField } from '@/stores'

/** The threat open whole in a chat's Security tab, by key, kept with the chat's view; '' for the list. */
export function useOpenFix(chatId: string) {
  const [openKey, open] = useStudioField(chatId, 'threat')
  return { openKey, open, close: () => open('') }
}
