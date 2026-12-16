import type { UserBrief } from '@blacksmith/api'
import { QaWhen } from '@/shared/components/qa-checklist'

interface Props {
  author: Pick<UserBrief, 'name'> | null | undefined
  createdAt: string
  /** Who moved it last, in words, when someone did. */
  mover?: string | null
}

/** Who wrote a note and when, with who moved it last, in words. */
export function NoteByline({ author, createdAt, mover }: Props) {
  return (
    <>
      {author?.name || 'Someone'} · <QaWhen at={createdAt} />
      {mover && ` · ${mover}`}
    </>
  )
}
