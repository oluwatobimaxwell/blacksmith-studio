import type { ProjectDocument } from '@blacksmith/api'
import { useCurrentUserId } from '@blacksmith/common/org'
import { useUpdateProjectDoc, type UpdateDocInput } from '@blacksmith/common/queries/project-docs'
import { useToast } from '@blacksmith/ui-kit'
import { useProjectMembers } from '@/api/hooks/project-members'
import { memberMenuItems } from '@/shared/utils'

type BylineChange = Pick<UpdateDocInput, 'datedOn' | 'bylineUser'>

/** A doc's byline under its title: its date and who it is by, each changed in place and saved at once. Anyone on
 *  the project can be picked; who made the doc stays on record. */
export function useDocByline(doc: ProjectDocument) {
  const toast = useToast()
  const update = useUpdateProjectDoc()
  const members = useProjectMembers(doc.project)
  const currentUserId = useCurrentUserId()
  const by = doc.byline
  const save = (change: BylineChange) =>
    update.mutate(
      { docId: doc.id, ...change },
      { onError: () => toast({ intent: 'danger', title: "Couldn't change the byline" }) },
    )
  const people = memberMenuItems({
    members: members.data ?? [],
    value: by?.kind === 'user' ? Number(by.id) : null,
    currentUserId,
    onSelect: (userId) => save({ bylineUser: userId }),
    isDisabled: update.isPending,
  })
  return { date: doc.date, by, setDate: (date: string | null) => save({ datedOn: date }), people }
}

export type DocBylineState = ReturnType<typeof useDocByline>
