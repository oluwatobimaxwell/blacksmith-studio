import { useMemo } from 'react'
import type { StudioSubject } from '../../screen/utils/studio-subject'
import { artifactsWork } from '../utils/artifacts-work'
import { useChatArtifactList } from './use-chat-artifact-list'
import { useOpenArtifactsTab } from './use-open-artifacts-tab'

/** The artifacts the chat worked on, as its details show them, each opened in its Artifacts tab: those its teammate
 *  wrote or changed, and those handed to it. Kept current as the Artifacts tab's own list is. */
export function useArtifactsWork(target: StudioSubject) {
  const { written, handed } = useChatArtifactList(target)
  const open = useOpenArtifactsTab(target)
  return useMemo(() => artifactsWork(written, handed, open), [written, handed, open])
}
