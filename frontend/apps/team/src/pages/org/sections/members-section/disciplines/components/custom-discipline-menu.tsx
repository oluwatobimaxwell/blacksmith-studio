import { MoreHorizontal, Pencil, Trash2 } from 'lucide-react'
import type { DisciplineSettings } from '@blacksmith/api'
import { ActionMenu, IconButton } from '@blacksmith/ui-kit'
import type { DisciplineActions, DisciplineForm } from '../hooks'

interface Props {
  discipline: DisciplineSettings
  form: DisciplineForm
  actions: DisciplineActions
}

/** Changing or deleting one of the workspace's own disciplines. */
export function CustomDisciplineMenu({ discipline, form, actions }: Props) {
  return (
    <ActionMenu
      trigger={
        <IconButton
          variant="subtle"
          size="sm"
          icon={<MoreHorizontal size={16} />}
          aria-label={`More for ${discipline.label}`}
        />
      }
      items={[
        { label: 'Edit', icon: <Pencil size={14} aria-hidden />, onClick: () => form.openEdit(discipline) },
        {
          label: 'Delete',
          icon: <Trash2 size={14} aria-hidden />,
          isDanger: true,
          onClick: () => actions.askDelete(discipline),
        },
      ]}
    />
  )
}
