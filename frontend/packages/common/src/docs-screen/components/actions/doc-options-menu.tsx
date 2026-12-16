import { MoreHorizontal, Pencil, Trash2, Upload } from 'lucide-react'
import { ActionMenu, IconButton, type IconButtonProps } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { useDocActions } from '../../hooks/use-doc-actions'
import { DocActionDialogs } from './doc-action-dialogs'
import { useDocWords } from '../../words'

interface Props {
  doc: ProjectDocument
  /** Navigate away once the doc is deleted. */
  onDeleted: () => void
  /** Opens a written doc to edit somewhere of the app's own, in place of the editor modal. */
  onEdit?: () => void
  /** Written docs are edited where they are read: no way to edit one is offered. */
  isEditedInPlace?: boolean
  size?: IconButtonProps['size']
}

/**
 * What anybody can do to a document, behind its overflow: edit a written one or replace an uploaded one's file, and
 * delete either once they confirm. None of it is why anybody opened it, so it stays one press away rather than on show.
 */
export function DocOptionsMenu({ doc, onDeleted, onEdit, isEditedInPlace = false, size }: Props) {
  const actions = useDocActions({ doc, onDeleted, onEdit })
  const { management } = actions
  const words = useDocWords()
  return (
    <>
      <ActionMenu
        placement="bottom-end"
        trigger={
          <IconButton
            aria-label={`${words.Document} options`}
            icon={<MoreHorizontal size={16} aria-hidden />}
            variant="subtle"
            size={size}
          />
        }
        items={[
          ...(actions.isFile
            ? [
                {
                  label: 'Replace file',
                  icon: <Upload size={13} aria-hidden />,
                  onClick: actions.replaceDialog.onOpen,
                },
                { divider: true as const },
              ]
            : isEditedInPlace
              ? []
              : [
                  { label: `Edit ${words.document}`, icon: <Pencil size={13} aria-hidden />, onClick: actions.edit },
                  { divider: true as const },
                ]),
          {
            label: management.isDeleting ? 'Deleting…' : `Delete ${words.document}`,
            icon: <Trash2 size={13} aria-hidden />,
            isDanger: true,
            isDisabled: management.isDeleting,
            onClick: management.confirmDelete.onOpen,
          },
        ]}
      />
      <DocActionDialogs actions={actions} />
    </>
  )
}
