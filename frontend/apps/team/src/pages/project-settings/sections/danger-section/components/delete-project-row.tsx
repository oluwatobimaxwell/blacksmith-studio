import { Trash2 } from 'lucide-react'
import { Button, SettingsCard, Text } from '@blacksmith/ui-kit'
import { DeleteConfirmModal, useDeleteProjectAction } from '@/shared/components/delete-project'

interface DeleteProjectRowProps {
  projectId: string
  projectName: string
}

/** Removing the project and all its history for good, once its name is typed to confirm. */
export function DeleteProjectRow({ projectId, projectName }: DeleteProjectRowProps) {
  const action = useDeleteProjectAction({ projectId, projectName })
  return (
    <>
      <SettingsCard
        tone="danger"
        title="Delete project"
        description="Removes this project with its sprints, tasks, conversations and history. The GitHub repo and App installation stay on your account."
        footer={
          <>
            <Text fontSize="12.5px" color="ink.muted">
              This cannot be undone.
            </Text>
            <Button variant="danger" size="sm" leftIcon={<Trash2 size={13} />} onClick={action.open}>
              Delete project
            </Button>
          </>
        }
      />
      <DeleteConfirmModal
        isOpen={action.isOpen}
        isDeleting={action.isDeleting}
        projectName={projectName}
        onClose={action.close}
        onConfirm={action.delete}
      />
    </>
  )
}
