import { Archive } from 'lucide-react'
import { Button, ConfirmModal, SettingsCard, Text } from '@blacksmith/ui-kit'
import { useArchiveProject } from '../hooks/use-archive-project'

interface ArchiveRowProps {
  projectId: string
  projectName: string
}

/** Wrapping the project up: read-only from then on, its history kept. */
export function ArchiveRow({ projectId, projectName }: ArchiveRowProps) {
  const archive = useArchiveProject(projectId)
  return (
    <>
      <SettingsCard
        tone="danger"
        title="Archive project"
        description="Marks the project as wrapped up. Its history stays to look back on, but no new sprints, tasks or conversations start."
        footer={
          <>
            <Text fontSize="12.5px" color="ink.muted">
              Archiving cannot be undone from the app.
            </Text>
            <Button variant="secondary" size="sm" leftIcon={<Archive size={13} />} onClick={archive.open}>
              Archive project
            </Button>
          </>
        }
      />
      <ConfirmModal
        isOpen={archive.isOpen}
        onClose={archive.close}
        onConfirm={archive.archive}
        intent="danger"
        title={`Archive ${projectName}?`}
        description="The project becomes read-only, and new sprints, tasks and conversations stop. Archiving cannot be undone from the app."
        confirmLabel="Archive project"
        isLoading={archive.isArchiving}
      />
    </>
  )
}
