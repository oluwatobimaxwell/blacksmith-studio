import { useStudioField } from '@/stores'
import { asArtifactsTab } from '../utils/artifacts-tab'

/** Which artifacts a chat's Artifacts tab lists, kept with the chat's view. */
export function useArtifactsTab(chatId: string) {
  const [tab, setTab] = useStudioField(chatId, 'artifacts')
  return { tab: asArtifactsTab(tab), setTab }
}
