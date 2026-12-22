import { HStack } from '@chakra-ui/react'
import { Pencil, Trash2, Upload } from 'lucide-react'
import { Button } from '@blacksmith/ui-kit'
import type { ProjectDocument } from '@blacksmith/api'
import { DocActionDialogs, DocDetailsPanel } from '@blacksmith/common/docs-screen'
import { useArtifactDetailsPane } from '../hooks/use-artifact-details-pane'
import { ArtifactDetailsForm } from './artifact-details-form'

interface Props {
  doc: ProjectDocument
  /** Where to go once it no longer exists. */
  onDeleted: () => void
}

/** An artifact's Details panel: what it is, with its title and summary edited in place of its heading, its file
 *  replaced, or it deleted. */
export function ArtifactDetailsPane({ doc, onDeleted }: Props) {
  const pane = useArtifactDetailsPane(doc, onDeleted)
  const { actions } = pane
  return (
    <>
      <DocDetailsPanel
        doc={doc}
        heading={pane.editing && <ArtifactDetailsForm edit={pane.editing} onDone={pane.stopEditing} />}
        actions={
          !pane.editing && (
            <HStack spacing="xs" wrap="wrap">
              {pane.startEditing && (
                <Button
                  size="xs"
                  variant="secondary"
                  leftIcon={<Pencil size={13} aria-hidden />}
                  onClick={pane.startEditing}
                >
                  Edit details
                </Button>
              )}
              {actions.isFile && (
                <Button
                  size="xs"
                  variant="secondary"
                  leftIcon={<Upload size={13} aria-hidden />}
                  onClick={actions.replaceDialog.onOpen}
                >
                  Replace file
                </Button>
              )}
              <Button
                size="xs"
                variant="subtle"
                color="danger"
                leftIcon={<Trash2 size={13} aria-hidden />}
                isLoading={actions.management.isDeleting}
                onClick={actions.management.confirmDelete.onOpen}
              >
                Delete
              </Button>
            </HStack>
          )
        }
      />
      <DocActionDialogs actions={actions} />
    </>
  )
}
