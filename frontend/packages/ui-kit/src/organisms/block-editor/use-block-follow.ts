import { useEffect, useRef } from 'react'
import type { Block } from '@blocknote/core'
import { blockContent, firstChangedBlock } from './utils/first-changed-block'

interface FollowedEditor {
  document: Block[]
}

/** Follows someone else's writing, such as the agent's, while `isFollowing`: each time `version` changes (the saved
 *  doc the editor shows), `reveal` is given the first block it changed. Nothing is compared while not following. */
export function useBlockFollow(
  editor: FollowedEditor,
  version: unknown,
  isFollowing: boolean,
  reveal: (id: string) => void,
) {
  const before = useRef<string[] | null>(null)
  const show = useRef(reveal)
  show.current = reveal
  useEffect(() => {
    if (!isFollowing) {
      before.current = null
      return
    }
    const now = editor.document
    if (before.current) {
      const changed = firstChangedBlock(before.current, now)
      if (changed) show.current(changed)
    }
    before.current = now.map(blockContent)
  }, [editor, version, isFollowing])
}
