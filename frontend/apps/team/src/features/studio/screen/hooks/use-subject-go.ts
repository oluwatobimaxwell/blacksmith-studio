import { useStableCallback } from '@/shared/hooks'
import { usePlainChatGo, useStudioGo, type StudioView } from '@/stores'
import { subjectId, type StudioSubject } from '../utils/studio-subject'

/** Going to a chat's studio, a code chat's or a plain chat's, shown as `move` says. */
export function useSubjectGo() {
  const goCode = useStudioGo()
  const goPlain = usePlainChatGo()
  return useStableCallback((subject: StudioSubject, move?: (view: StudioView) => Partial<StudioView>) =>
    (subject.kind === 'chat' ? goPlain : goCode)(subjectId(subject), move),
  )
}
