import { Plus } from 'lucide-react'
import { ActionMenu, Button } from '@blacksmith/ui-kit'
import type { MemberProjectAdding } from '../hooks/use-member-project-adding'
import { addToProjectItems } from '../utils/add-to-project-items'

/** A quiet button that opens the workspace's projects they are not on, to put them on one. */
export function AddToProjectMenu({ adding }: { adding: MemberProjectAdding }) {
  return (
    <ActionMenu
      placement="bottom-end"
      trigger={
        <Button variant="subtle" size="xs" leftIcon={<Plus size={13} aria-hidden />} isLoading={adding.isAdding}>
          Add to project
        </Button>
      }
      items={addToProjectItems(adding.offered, adding.addTo)}
    />
  )
}
