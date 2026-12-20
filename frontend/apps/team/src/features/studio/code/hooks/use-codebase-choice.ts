import { useMemo, useState } from 'react'
import { useChatCodebases } from '@/api/hooks/project-sessions'
import { useChatAppEdits } from '../../run/hooks/use-chat-app-edits'
import type { StudioBranch } from '../../utils/studio-branch'
import { codebaseChoices, REPOSITORY } from '../utils/codebase-choices'

/** The one codebase the explorer shows, of those the server lists for the chat: the one picked, or, as a file is opened
 *  from elsewhere, the one it is of. Picking an app the chat does not work on yet adds it, and it shows once added. An
 *  app the chat no longer works on falls back to the repository. */
export function useCodebaseChoice(work: StudioBranch, activeApp: string) {
  const sessionId = work.target.kind === 'session' ? work.target.sessionId : ''
  const { data: codebases } = useChatCodebases(sessionId)
  const edits = useChatAppEdits(sessionId)
  const [picked, setPicked] = useState(activeApp)
  const [followed, setFollowed] = useState(activeApp)
  if (activeApp !== followed) {
    setFollowed(activeApp)
    setPicked(activeApp)
  }
  const items = useMemo(() => codebaseChoices(codebases ?? [], work.branch), [codebases, work.branch])
  const onChat = picked === REPOSITORY || work.apps.some((app) => app.id === picked)
  const current = (onChat && items.find((item) => item.id === picked)) || items[0]
  const choose = (id: string) => {
    const row = codebases?.find((codebase) => (codebase.id ?? REPOSITORY) === id)
    if (row && !row.on_chat) edits.add(id)
    setPicked(id)
  }
  return { items, current, shown: current?.id ?? REPOSITORY, choose, hasChoices: items.length > 1 }
}
