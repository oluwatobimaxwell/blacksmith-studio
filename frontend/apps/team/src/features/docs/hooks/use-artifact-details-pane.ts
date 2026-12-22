import { useContext, useState } from 'react'
import type { ProjectDocument } from '@blacksmith/api'
import { useDocActions } from '@blacksmith/common/docs-screen'
import { ArtifactDetailsContext } from '../context/artifact-details'

/** The Details panel's actions: editing the title and summary its editor offers, replacing an uploaded file, and
 *  deleting the artifact once confirmed. */
export function useArtifactDetailsPane(doc: ProjectDocument, onDeleted: () => void) {
  const edit = useContext(ArtifactDetailsContext)?.edit ?? null
  const [isEditing, setEditing] = useState(false)
  const actions = useDocActions({ doc, onDeleted })
  return {
    actions,
    /** What is being edited, while it is. */
    editing: isEditing ? edit : null,
    startEditing: edit ? () => setEditing(true) : undefined,
    stopEditing: () => setEditing(false),
  }
}
