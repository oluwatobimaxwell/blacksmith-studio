import { useEffect, useRef, useState } from 'react'
import type { BranchFileSaveRequest } from '@blacksmith/api'
import { useSaveChatFile, type ChatTarget } from '@/api/hooks/chat'
import { useLiveFileSave } from '@/api/ws-v2'
import { useCurrentProject } from '@/shared/hooks'
import { SAVE_ANSWER_MS } from '../utils/file-save-copy'
import type { FileWrite } from '../utils/file-write'

/**
 * Writing one file into the chat's or ticket's running machine and waiting for how it went: the endpoint queues the
 * write, and the machine's answer comes on the project's channel, matched by its save id. `write` settles with that
 * answer; with `unanswered` once none came in `SAVE_ANSWER_MS`, so a lost one never leaves it writing; and with
 * `not_sent` when the endpoint refused it. One write at a time.
 */
export function useMachineFileWrite(target: ChatTarget) {
  const { project } = useCurrentProject()
  const mutation = useSaveChatFile(target)
  const [saveId, setSaveId] = useState<string | null>(null)
  const settle = useRef<((write: FileWrite) => void) | null>(null)
  const answer = useLiveFileSave(project?.id ?? '', target, saveId)

  const finish = (write: FileWrite) => {
    setSaveId(null)
    settle.current?.(write)
    settle.current = null
  }

  useEffect(() => {
    if (answer && saveId) finish({ outcome: answer.outcome, sha: answer.sha, theirsSha: answer.theirs_sha })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answer])

  useEffect(() => {
    if (!saveId) return
    const timer = setTimeout(() => finish({ outcome: 'unanswered' }), SAVE_ANSWER_MS)
    return () => clearTimeout(timer)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saveId])

  const write = (body: BranchFileSaveRequest) =>
    new Promise<FileWrite>((resolve) => {
      settle.current = resolve
      mutation.mutate(body, {
        onSuccess: ({ save_id }) => setSaveId(save_id),
        onError: (error) => finish({ outcome: 'not_sent', message: error.message }),
      })
    })

  return { write, isWriting: mutation.isPending || saveId !== null }
}
